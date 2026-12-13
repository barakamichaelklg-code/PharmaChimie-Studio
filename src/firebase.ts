import { initializeApp } from 'firebase/app';
import {
  type Auth,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  User,
} from 'firebase/auth';
import { doc, type Firestore, getDocFromServer, getFirestore } from 'firebase/firestore';
import {
  type FirebaseAppConfig,
  resolveFirebaseConfig,
} from './utils/firebaseConfig';

const localConfigModules = import.meta.glob<{ default: Partial<FirebaseAppConfig> }>(
  '../firebase-applet-config.json',
  { eager: true }
);
const localFirebaseConfig =
  localConfigModules['../firebase-applet-config.json']?.default ?? null;

let firebaseInitError: string | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

try {
  const firebaseConfig = resolveFirebaseConfig({
    env: import.meta.env as Record<string, unknown>,
    localConfig: localFirebaseConfig,
  });
  const app = initializeApp(firebaseConfig);
  dbInstance = firebaseConfig.firestoreDatabaseId
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);
  authInstance = getAuth(app);
} catch (err) {
  firebaseInitError =
    err instanceof Error ? err.message : 'Configuration Firebase manquante ou invalide.';
}

export { firebaseInitError };
export const db = dbInstance as Firestore;
export const auth = authInstance as Auth;

export const SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/spreadsheets.readonly',
];

// Basic Google Auth provider for secure app login (identity + verified email only)
const basicProvider = new GoogleAuthProvider();
basicProvider.setCustomParameters({ prompt: 'select_account' });

// Elevated Google Workspace provider for Drive & Google Sheets incremental consent
const workspaceProvider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  workspaceProvider.addScope(scope);
}
workspaceProvider.setCustomParameters({
  prompt: 'consent select_account',
  include_granted_scopes: 'true',
});

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatFirebaseAuthError(error: unknown): {
  message: string;
  isUserCancellation: boolean;
} {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/user-cancelled':
      return {
        message:
          'Autorisation refusée ou annulée dans la fenêtre Google. Veuillez accepter la connexion pour accéder à votre espace.',
        isUserCancellation: true,
      };
    case 'auth/popup-closed-by-user':
      return {
        message:
          'La fenêtre de connexion Google a été fermée avant la confirmation.',
        isUserCancellation: true,
      };
    case 'auth/cancelled-popup-request':
      return {
        message: 'Une autre fenêtre de connexion Google est déjà en cours.',
        isUserCancellation: true,
      };
    case 'auth/popup-blocked':
      return {
        message:
          'La fenêtre pop-up Google a été bloquée par le navigateur. Autorisez les pop-ups pour ce site puis réessayez.',
        isUserCancellation: false,
      };
    case 'auth/unauthorized-domain':
      return {
        message:
          'Ce domaine n’est pas autorisé dans la configuration Firebase Authentication.',
        isUserCancellation: false,
      };
    case 'auth/network-request-failed':
      return {
        message: 'Erreur réseau lors de la communication avec Google Authentication.',
        isUserCancellation: false,
      };
    default: {
      const raw = error instanceof Error ? error.message : String(error);
      return {
        message: raw || 'Échec de l’authentification Google.',
        isUserCancellation: false,
      };
    }
  }
}

async function testConnection() {
  if (!dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export const initAuth = (
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthSuccess) {
          onAuthSuccess(user, null);
        }
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

/**
 * Primary Firebase Google Sign-In for app access & Firestore.
 * Uses basic identity scopes so restricted Drive/Sheets consent screens never block login.
 */
export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string | null;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, basicProvider);
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    const formatted = formatFirebaseAuthError(error);
    if (!formatted.isUserCancellation) {
      console.warn('Google sign-in warning:', formatted.message);
    }
    throw new Error(formatted.message);
  } finally {
    isSigningIn = false;
  }
};

/**
 * Incremental Google Workspace authorization for Google Drive & Google Sheets APIs.
 */
export const authorizeGoogleWorkspace = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = auth.currentUser
      ? await reauthenticateWithPopup(auth.currentUser, workspaceProvider)
      : await signInWithPopup(auth, workspaceProvider);

    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Le jeton Google Drive/Sheets n’a pas été délivré. Veuillez cocher les permissions Google Drive et Sheets.'
      );
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    const formatted = formatFirebaseAuthError(error);
    if (!formatted.isUserCancellation) {
      console.warn('Google Workspace auth warning:', formatted.message);
    }
    throw new Error(formatted.message);
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const clearAccessToken = () => {
  cachedAccessToken = null;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

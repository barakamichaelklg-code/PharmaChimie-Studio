export interface FirebaseAppConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
  oAuthClientId?: string;
  recaptchaSiteKey?: string;
}

const PLACEHOLDER_VALUES = new Set([
  'MY_FIREBASE_API_KEY',
  'YOUR_API_KEY',
  'REPLACE_ME',
]);

function pickString(
  envVal: unknown,
  localVal: unknown
): string {
  if (typeof envVal === 'string') {
    const trimmed = envVal.trim();
    if (trimmed.length > 0 && !PLACEHOLDER_VALUES.has(trimmed)) {
      return trimmed;
    }
  }
  if (typeof localVal === 'string') {
    const trimmed = localVal.trim();
    if (trimmed.length > 0 && !PLACEHOLDER_VALUES.has(trimmed)) {
      return trimmed;
    }
  }
  return '';
}

export function resolveFirebaseConfig(options: {
  env?: Record<string, unknown>;
  localConfig?: Partial<FirebaseAppConfig> | null;
}): FirebaseAppConfig {
  const env = options.env ?? {};
  const local = options.localConfig ?? {};

  const projectId = pickString(env.VITE_FIREBASE_PROJECT_ID, local.projectId);
  const appId = pickString(env.VITE_FIREBASE_APP_ID, local.appId);
  const apiKey = pickString(env.VITE_FIREBASE_API_KEY, local.apiKey);
  const authDomain = pickString(env.VITE_FIREBASE_AUTH_DOMAIN, local.authDomain);
  const firestoreDatabaseId = pickString(
    env.VITE_FIREBASE_FIRESTORE_DATABASE_ID,
    local.firestoreDatabaseId
  );
  const storageBucket = pickString(env.VITE_FIREBASE_STORAGE_BUCKET, local.storageBucket);
  const messagingSenderId = pickString(
    env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    local.messagingSenderId
  );
  const measurementId = pickString(env.VITE_FIREBASE_MEASUREMENT_ID, local.measurementId);
  const oAuthClientId = pickString(env.VITE_FIREBASE_OAUTH_CLIENT_ID, local.oAuthClientId);
  const recaptchaSiteKey = pickString(
    env.VITE_FIREBASE_RECAPTCHA_SITE_KEY,
    local.recaptchaSiteKey
  );

  if (!apiKey || !authDomain || !projectId || !appId) {
    throw new Error(
      'Configuration Firebase manquante. Définissez les variables VITE_FIREBASE_* ou créez un fichier local firebase-applet-config.json (non suivi par Git).'
    );
  }

  return {
    projectId,
    appId,
    apiKey,
    authDomain,
    ...(firestoreDatabaseId ? { firestoreDatabaseId } : {}),
    ...(storageBucket ? { storageBucket } : {}),
    ...(messagingSenderId ? { messagingSenderId } : {}),
    ...(measurementId ? { measurementId } : {}),
    ...(oAuthClientId ? { oAuthClientId } : {}),
    ...(recaptchaSiteKey ? { recaptchaSiteKey } : {}),
  };
}

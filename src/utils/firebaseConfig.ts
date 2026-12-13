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

const FIELD_VALIDATORS: Partial<Record<keyof FirebaseAppConfig, RegExp>> = {
  apiKey: /^AIza[0-9A-Za-z_-]{20,}$/,
  projectId: /^[a-z][a-z0-9-]{2,62}$/,
  authDomain: /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  appId: /^[0-9]+:[0-9]+:(web|ios|android):[a-zA-Z0-9]+$/,
  firestoreDatabaseId: /^(\(default\)|[a-z][a-z0-9-]{2,127})$/,
  storageBucket: /^[a-zA-Z0-9._-]+$/,
  messagingSenderId: /^[0-9]+$/,
  oAuthClientId: /^[0-9]+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/,
  measurementId: /^G-[A-Z0-9]+$/,
};

function pickValidatedString(
  field: keyof FirebaseAppConfig,
  primaryVal: unknown,
  fallbackVal: unknown
): string {
  const validator = FIELD_VALIDATORS[field];
  for (const candidate of [primaryVal, fallbackVal]) {
    if (typeof candidate !== 'string') continue;
    const trimmed = candidate.trim();
    if (!trimmed || PLACEHOLDER_VALUES.has(trimmed)) continue;
    if (validator && !validator.test(trimmed)) continue;
    return trimmed;
  }
  return '';
}

export function resolveFirebaseConfig(options: {
  env?: Record<string, unknown>;
  localConfig?: Partial<FirebaseAppConfig> | null;
}): FirebaseAppConfig {
  const env = options.env ?? {};
  const local = options.localConfig ?? {};

  // Prefer provisioned local firebase-applet-config.json when present; fall back to
  // validated VITE_FIREBASE_* environment variables when building without the local file.
  const projectId = pickValidatedString('projectId', local.projectId, env.VITE_FIREBASE_PROJECT_ID);
  const appId = pickValidatedString('appId', local.appId, env.VITE_FIREBASE_APP_ID);
  const apiKey = pickValidatedString('apiKey', local.apiKey, env.VITE_FIREBASE_API_KEY);
  const authDomain = pickValidatedString('authDomain', local.authDomain, env.VITE_FIREBASE_AUTH_DOMAIN);
  const firestoreDatabaseId = pickValidatedString(
    'firestoreDatabaseId',
    local.firestoreDatabaseId,
    env.VITE_FIREBASE_FIRESTORE_DATABASE_ID
  );
  const storageBucket = pickValidatedString(
    'storageBucket',
    local.storageBucket,
    env.VITE_FIREBASE_STORAGE_BUCKET
  );
  const messagingSenderId = pickValidatedString(
    'messagingSenderId',
    local.messagingSenderId,
    env.VITE_FIREBASE_MESSAGING_SENDER_ID
  );
  const measurementId = pickValidatedString(
    'measurementId',
    local.measurementId,
    env.VITE_FIREBASE_MEASUREMENT_ID
  );
  const oAuthClientId = pickValidatedString(
    'oAuthClientId',
    local.oAuthClientId,
    env.VITE_FIREBASE_OAUTH_CLIENT_ID
  );
  const recaptchaSiteKey = pickValidatedString(
    'recaptchaSiteKey',
    local.recaptchaSiteKey,
    env.VITE_FIREBASE_RECAPTCHA_SITE_KEY
  );

  if (!apiKey || !authDomain || !projectId || !appId) {
    throw new Error(
      'Configuration Firebase manquante ou invalide. Vérifiez firebase-applet-config.json ou vos variables VITE_FIREBASE_*.'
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

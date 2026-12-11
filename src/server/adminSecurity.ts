import crypto from 'node:crypto';

export type AdminConfigMode = 'env' | 'claimed' | 'unclaimed';

export interface EnabledModulesMap {
  titration: boolean;
  purity: boolean;
  solutions: boolean;
  instrumental: boolean;
  pk: boolean;
  kinetics: boolean;
  formulation: boolean;
  galenic: boolean;
  biochemistry: boolean;
}

export interface AppControlConfig {
  enabledModules: EnabledModulesMap;
  allowCustomDrugs: boolean;
  allowExports: boolean;
  maintenanceBanner: string;
  defaultTemperatureC: number;
  updatedAt: string;
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  action: 'CLAIM' | 'LOGIN' | 'CONFIG_UPDATE' | 'LOGOUT' | 'AUTH_FAILED';
  detail: string;
}

export interface AdminTokenPayload {
  role: 'admin';
  jti: string;
  iat: number;
  exp: number;
}

export interface AdminAuthResult {
  ok: boolean;
  status: number;
  error?: string;
  token?: string;
  expiresAt?: number;
  mode: AdminConfigMode;
}

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 60 * 1000;
const MAX_IP_ENTRIES = 2000;
const MAX_REVOKED_TOKENS = 2000;

export const DEFAULT_APP_CONFIG: AppControlConfig = {
  enabledModules: {
    titration: true,
    purity: true,
    solutions: true,
    instrumental: true,
    pk: true,
    kinetics: true,
    formulation: true,
    galenic: true,
    biochemistry: true,
  },
  allowCustomDrugs: true,
  allowExports: true,
  maintenanceBanner: '',
  defaultTemperatureC: 25,
  updatedAt: new Date().toISOString(),
};

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const hashA = sha256Digest(a);
  const hashB = sha256Digest(b);
  return crypto.timingSafeEqual(hashA, hashB);
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64url');
}

function base64UrlDecode(input: string): Buffer {
  return Buffer.from(input, 'base64url');
}

export function sanitizeAppConfigUpdate(
  current: AppControlConfig,
  raw: unknown
): { ok: true; config: AppControlConfig } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Charge utile de configuration invalide.' };
  }

  const input = raw as Record<string, unknown>;
  const nextModules: EnabledModulesMap = { ...current.enabledModules };

  if (input.enabledModules !== undefined) {
    if (!input.enabledModules || typeof input.enabledModules !== 'object' || Array.isArray(input.enabledModules)) {
      return { ok: false, error: 'Format enabledModules invalide.' };
    }
    const modObj = input.enabledModules as Record<string, unknown>;
    const keys: (keyof EnabledModulesMap)[] = [
      'titration',
      'purity',
      'solutions',
      'instrumental',
      'pk',
      'kinetics',
      'formulation',
      'galenic',
      'biochemistry',
    ];
    for (const k of keys) {
      if (modObj[k] !== undefined) {
        if (typeof modObj[k] !== 'boolean') {
          return { ok: false, error: `Valeur booléenne attendue pour le module ${k}.` };
        }
        nextModules[k] = modObj[k] as boolean;
      }
    }
  }

  let allowCustomDrugs = current.allowCustomDrugs;
  if (input.allowCustomDrugs !== undefined) {
    if (typeof input.allowCustomDrugs !== 'boolean') {
      return { ok: false, error: 'allowCustomDrugs doit être un booléen.' };
    }
    allowCustomDrugs = input.allowCustomDrugs;
  }

  let allowExports = current.allowExports;
  if (input.allowExports !== undefined) {
    if (typeof input.allowExports !== 'boolean') {
      return { ok: false, error: 'allowExports doit être un booléen.' };
    }
    allowExports = input.allowExports;
  }

  let maintenanceBanner = current.maintenanceBanner;
  if (input.maintenanceBanner !== undefined) {
    if (typeof input.maintenanceBanner !== 'string') {
      return { ok: false, error: 'La bannière doit être une chaîne de texte.' };
    }
    maintenanceBanner = input.maintenanceBanner.replace(/\s+/g, ' ').trim().slice(0, 180);
  }

  let defaultTemperatureC = current.defaultTemperatureC;
  if (input.defaultTemperatureC !== undefined) {
    const temp = Number(input.defaultTemperatureC);
    if (!Number.isFinite(temp) || temp < 15 || temp > 45) {
      return { ok: false, error: 'Température par défaut hors plage autorisée (15 à 45 °C).' };
    }
    defaultTemperatureC = Math.round(temp * 10) / 10;
  }

  return {
    ok: true,
    config: {
      enabledModules: nextModules,
      allowCustomDrugs,
      allowExports,
      maintenanceBanner,
      defaultTemperatureC,
      updatedAt: new Date().toISOString(),
    },
  };
}

export interface AdminSecurityController {
  getMode: () => AdminConfigMode;
  claimCode: (code: unknown, nowMs?: number) => AdminAuthResult;
  loginWithCode: (code: unknown, nowMs?: number, clientIp?: string) => AdminAuthResult;
  verifyToken: (authHeader: string | undefined, nowMs?: number) => {
    valid: boolean;
    payload?: AdminTokenPayload;
  };
  revokeToken: (authHeader: string | undefined, nowMs?: number) => boolean;
  getConfig: () => AppControlConfig;
  updateConfig: (raw: unknown, actor?: string) => {
    ok: boolean;
    status: number;
    error?: string;
    config?: AppControlConfig;
  };
  recordAudit: (action: AdminAuditEntry['action'], detail: string) => void;
  getAuditLog: () => AdminAuditEntry[];
}

export function createAdminSecurityController(options?: {
  getEnvCode?: () => string | undefined;
  sessionSecret?: string;
}): AdminSecurityController {
  const getEnvCode = options?.getEnvCode ?? (() => process.env.ADMIN_ACCESS_CODE);
  const signingSecret: Buffer =
    options?.sessionSecret && options.sessionSecret.length >= 16
      ? sha256Digest(options.sessionSecret)
      : process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
        ? sha256Digest(process.env.ADMIN_SESSION_SECRET)
        : crypto.randomBytes(32);

  let claimedSalt: string | null = null;
  let claimedHash: Buffer | null = null;
  const ipAttempts = new Map<string, { failedAttempts: number; lockoutUntilMs: number }>();
  const revokedJtis = new Map<string, number>();

  let currentConfig: AppControlConfig = {
    ...DEFAULT_APP_CONFIG,
    enabledModules: { ...DEFAULT_APP_CONFIG.enabledModules },
  };
  const auditLog: AdminAuditEntry[] = [];

  const normalizeIp = (rawIp?: string): string => {
    const clean = String(rawIp ?? 'global').trim().slice(0, 128);
    return clean || 'global';
  };

  const pruneIpAttempts = (nowMs: number) => {
    if (ipAttempts.size <= MAX_IP_ENTRIES) return;
    for (const [key, entry] of ipAttempts) {
      if (entry.lockoutUntilMs <= nowMs && entry.failedAttempts === 0) {
        ipAttempts.delete(key);
      }
    }
    if (ipAttempts.size > MAX_IP_ENTRIES) {
      const oldestKey = ipAttempts.keys().next().value;
      if (oldestKey !== undefined) ipAttempts.delete(oldestKey);
    }
  };

  const pruneRevokedJtis = (nowMs: number) => {
    if (revokedJtis.size <= MAX_REVOKED_TOKENS) return;
    for (const [jti, exp] of revokedJtis) {
      if (nowMs >= exp) revokedJtis.delete(jti);
    }
    if (revokedJtis.size > MAX_REVOKED_TOKENS) {
      const oldestJti = revokedJtis.keys().next().value;
      if (oldestJti !== undefined) revokedJtis.delete(oldestJti);
    }
  };

  const recordAudit = (action: AdminAuditEntry['action'], detail: string) => {
    auditLog.unshift({
      id: `audit-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      timestamp: new Date().toISOString(),
      action,
      detail: detail.slice(0, 240),
    });
    if (auditLog.length > 100) {
      auditLog.length = 100;
    }
  };

  const getMode = (): AdminConfigMode => {
    const envCode = getEnvCode()?.trim();
    if (envCode && envCode.length > 0) return 'env';
    if (claimedHash !== null) return 'claimed';
    return 'unclaimed';
  };

  const issueToken = (nowMs: number): { token: string; expiresAt: number } => {
    const payload: AdminTokenPayload = {
      role: 'admin',
      jti: crypto.randomUUID(),
      iat: nowMs,
      exp: nowMs + TOKEN_TTL_MS,
    };
    const encodedPayload = base64UrlEncode(JSON.stringify(payload));
    const sig = crypto.createHmac('sha256', signingSecret).update(encodedPayload).digest();
    return {
      token: `${encodedPayload}.${base64UrlEncode(sig)}`,
      expiresAt: payload.exp,
    };
  };

  const verifyToken = (
    authHeader: string | undefined,
    nowMs: number = Date.now()
  ): { valid: boolean; payload?: AdminTokenPayload } => {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { valid: false };
    }
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 2) return { valid: false };

    const [encodedPayload, encodedSig] = parts;
    if (!encodedPayload || !encodedSig) return { valid: false };

    const expectedSig = crypto
      .createHmac('sha256', signingSecret)
      .update(encodedPayload)
      .digest();
    let providedSig: Buffer;
    try {
      providedSig = base64UrlDecode(encodedSig);
    } catch {
      return { valid: false };
    }

    if (providedSig.length !== expectedSig.length) return { valid: false };
    if (!crypto.timingSafeEqual(providedSig, expectedSig)) return { valid: false };

    try {
      const parsed = JSON.parse(base64UrlDecode(encodedPayload).toString('utf8')) as AdminTokenPayload;
      if (
        parsed.role !== 'admin' ||
        typeof parsed.jti !== 'string' ||
        parsed.jti.length === 0 ||
        typeof parsed.exp !== 'number' ||
        typeof parsed.iat !== 'number' ||
        nowMs >= parsed.exp
      ) {
        return { valid: false };
      }
      const revokedExp = revokedJtis.get(parsed.jti);
      if (revokedExp !== undefined) {
        return { valid: false };
      }
      return { valid: true, payload: parsed };
    } catch {
      return { valid: false };
    }
  };

  const revokeToken = (authHeader: string | undefined, nowMs: number = Date.now()): boolean => {
    const verified = verifyToken(authHeader, nowMs);
    if (!verified.valid || !verified.payload) return false;
    pruneRevokedJtis(nowMs);
    revokedJtis.set(verified.payload.jti, verified.payload.exp);
    return true;
  };

  const claimCode = (rawCode: unknown, nowMs: number = Date.now()): AdminAuthResult => {
    const mode = getMode();
    if (mode === 'env') {
      return {
        ok: false,
        status: 409,
        mode,
        error: 'Un code Administrateur est déjà configuré côté serveur.',
      };
    }
    if (mode === 'claimed') {
      return {
        ok: false,
        status: 409,
        mode,
        error: 'Le code Administrateur initial a déjà été enregistré.',
      };
    }
    if (typeof rawCode !== 'string') {
      return {
        ok: false,
        status: 400,
        mode,
        error: 'Code Administrateur requis.',
      };
    }
    const clean = rawCode.trim();
    if (clean.length < 6 || clean.length > 64) {
      return {
        ok: false,
        status: 400,
        mode,
        error: 'Le code Administrateur doit contenir entre 6 et 64 caractères.',
      };
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(clean, salt, 64);
    claimedSalt = salt;
    claimedHash = derived;
    ipAttempts.clear();

    const { token, expiresAt } = issueToken(nowMs);
    recordAudit('CLAIM', 'Initialisation sécurisée du code Administrateur.');
    return {
      ok: true,
      status: 201,
      mode: 'claimed',
      token,
      expiresAt,
    };
  };

  const loginWithCode = (
    rawCode: unknown,
    nowMs: number = Date.now(),
    clientIp?: string
  ): AdminAuthResult => {
    const mode = getMode();
    const ipKey = normalizeIp(clientIp);
    const ipRecord = ipAttempts.get(ipKey) ?? { failedAttempts: 0, lockoutUntilMs: 0 };

    if (nowMs < ipRecord.lockoutUntilMs) {
      const waitSec = Math.ceil((ipRecord.lockoutUntilMs - nowMs) / 1000);
      return {
        ok: false,
        status: 429,
        mode,
        error: `Trop de tentatives. Réessayez dans ${waitSec} s.`,
      };
    }

    if (mode === 'unclaimed') {
      return {
        ok: false,
        status: 409,
        mode,
        error: 'Aucun code Administrateur défini. Initialisez d’abord votre code.',
      };
    }

    if (typeof rawCode !== 'string' || rawCode.trim().length === 0) {
      return {
        ok: false,
        status: 400,
        mode,
        error: 'Veuillez saisir le code Administrateur.',
      };
    }

    const candidate = rawCode.trim();
    if (candidate.length > 128) {
      return {
        ok: false,
        status: 400,
        mode,
        error: 'Le code Administrateur dépasse la longueur maximale autorisée.',
      };
    }

    let matched = false;

    const envCode = getEnvCode()?.trim();
    if (envCode && envCode.length > 0) {
      matched = constantTimeStringMatch(candidate, envCode);
    } else if (claimedSalt && claimedHash) {
      const candidateDerived = crypto.scryptSync(candidate, claimedSalt, 64);
      matched =
        candidateDerived.length === claimedHash.length &&
        crypto.timingSafeEqual(candidateDerived, claimedHash);
    }

    if (!matched) {
      const nextFailed = ipRecord.failedAttempts + 1;
      if (nextFailed >= MAX_FAILED_ATTEMPTS) {
        ipAttempts.set(ipKey, { failedAttempts: 0, lockoutUntilMs: nowMs + LOCKOUT_MS });
      } else {
        ipAttempts.set(ipKey, { failedAttempts: nextFailed, lockoutUntilMs: 0 });
      }
      pruneIpAttempts(nowMs);
      recordAudit('AUTH_FAILED', 'Tentative de connexion Admin refusée (code invalide).');
      return {
        ok: false,
        status: 401,
        mode,
        error: 'Code Administrateur incorrect.',
      };
    }

    ipAttempts.delete(ipKey);
    const { token, expiresAt } = issueToken(nowMs);
    recordAudit('LOGIN', 'Session Administrateur ouverte.');
    return {
      ok: true,
      status: 200,
      mode,
      token,
      expiresAt,
    };
  };

  const getConfig = (): AppControlConfig => ({
    ...currentConfig,
    enabledModules: { ...currentConfig.enabledModules },
  });

  const updateConfig = (
    raw: unknown,
    actor: string = 'Administrateur'
  ): { ok: boolean; status: number; error?: string; config?: AppControlConfig } => {
    const parsed = sanitizeAppConfigUpdate(currentConfig, raw);
    if (!parsed.ok) {
      return { ok: false, status: 400, error: parsed.error };
    }
    currentConfig = parsed.config;
    const activeCount = Object.values(currentConfig.enabledModules).filter(Boolean).length;
    const totalCount = Object.keys(currentConfig.enabledModules).length;
    recordAudit(
      'CONFIG_UPDATE',
      `${actor} · Modules actifs: ${activeCount}/${totalCount} · Exports: ${
        currentConfig.allowExports ? 'OUI' : 'NON'
      } · T° déf: ${currentConfig.defaultTemperatureC}°C`
    );
    return { ok: true, status: 200, config: getConfig() };
  };

  const getAuditLog = (): AdminAuditEntry[] => [...auditLog];

  return {
    getMode,
    claimCode,
    loginWithCode,
    verifyToken,
    revokeToken,
    getConfig,
    updateConfig,
    recordAudit,
    getAuditLog,
  };
}

import type { AdminAuditEntry, AdminConfigMode, AppControlConfig } from '../server/adminSecurity';

export type { AdminAuditEntry, AdminConfigMode, AppControlConfig };

export interface AdminSessionInfo {
  token: string;
  expiresAt: number;
  mode: AdminConfigMode;
}

export async function fetchAdminStatus(): Promise<{ mode: AdminConfigMode }> {
  const res = await fetch('/api/admin/status');
  if (!res.ok) {
    throw new Error('Impossible de vérifier le statut Administrateur.');
  }
  return (await res.json()) as { mode: AdminConfigMode };
}

export async function claimAdminPasscode(code: string): Promise<AdminSessionInfo> {
  const res = await fetch('/api/admin/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  const data = (await res.json()) as {
    token?: string;
    expiresAt?: number;
    mode?: AdminConfigMode;
    error?: string;
  };
  if (!res.ok || !data.token || !data.expiresAt) {
    throw new Error(data.error || 'Échec de l’initialisation du code Administrateur.');
  }
  return {
    token: data.token,
    expiresAt: data.expiresAt,
    mode: data.mode ?? 'claimed',
  };
}

export async function loginAdminPasscode(code: string): Promise<AdminSessionInfo> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  const data = (await res.json()) as {
    token?: string;
    expiresAt?: number;
    mode?: AdminConfigMode;
    error?: string;
  };
  if (!res.ok || !data.token || !data.expiresAt) {
    throw new Error(data.error || 'Code Administrateur incorrect.');
  }
  return {
    token: data.token,
    expiresAt: data.expiresAt,
    mode: data.mode ?? 'claimed',
  };
}

export async function logoutAdminSession(token: string): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }).catch(() => {
    // Ignore network failures during lock
  });
}

export async function fetchPublicAppConfig(): Promise<AppControlConfig> {
  const res = await fetch('/api/app-config');
  if (!res.ok) {
    throw new Error('Impossible de charger la configuration du laboratoire.');
  }
  const data = (await res.json()) as { config: AppControlConfig };
  return data.config;
}

export async function updateAdminAppConfig(
  token: string,
  payload: Partial<AppControlConfig>
): Promise<{ config: AppControlConfig; audit: AdminAuditEntry[] }> {
  const res = await fetch('/api/admin/config', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    config?: AppControlConfig;
    audit?: AdminAuditEntry[];
    error?: string;
  };
  if (!res.ok || !data.config) {
    throw new Error(data.error || 'Impossible de mettre à jour les paramètres Administrateur.');
  }
  return {
    config: data.config,
    audit: data.audit ?? [],
  };
}

export async function fetchAdminAuditLog(token: string): Promise<AdminAuditEntry[]> {
  const res = await fetch('/api/admin/audit', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = (await res.json()) as { audit?: AdminAuditEntry[]; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Session Administrateur expirée.');
  }
  return data.audit ?? [];
}

import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_APP_CONFIG } from '../server/adminSecurity';
import {
  type AdminAuditEntry,
  type AdminConfigMode,
  type AdminSessionInfo,
  type AppControlConfig,
  claimAdminPasscode,
  fetchAdminAuditLog,
  fetchAdminStatus,
  fetchPublicAppConfig,
  loginAdminPasscode,
  logoutAdminSession,
  updateAdminAppConfig,
} from '../services/adminApi';

interface UseAdminControlOptions {
  onTemperatureChanged?: (nextTempC: number) => void;
  onAdminSessionActivated?: (openPanelImmediately: boolean) => void;
}

export function useAdminControl(options?: UseAdminControlOptions) {
  // Server-verified Admin Session kept strictly in React memory (never persisted to localStorage)
  const [adminSession, setAdminSession] = useState<AdminSessionInfo | null>(null);
  const [appConfig, setAppConfig] = useState<AppControlConfig>(DEFAULT_APP_CONFIG);
  const [adminAuditLog, setAdminAuditLog] = useState<AdminAuditEntry[]>([]);
  const [isSavingAdminConfig, setIsSavingAdminConfig] = useState(false);

  // In-app Admin Elevation Modal state
  const [adminUnlockOpen, setAdminUnlockOpen] = useState(false);
  const [unlockMode, setUnlockMode] = useState<AdminConfigMode>('claimed');
  const [unlockCode, setUnlockCode] = useState('');
  const [unlockSubmitting, setUnlockSubmitting] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  const isAdminActive = Boolean(
    adminSession && Date.now() < adminSession.expiresAt
  );

  const refreshAppConfig = useCallback(async () => {
    try {
      const cfg = await fetchPublicAppConfig();
      setAppConfig(cfg);
    } catch {
      // Keep defaults if backend is briefly unreachable
    }
  }, []);

  useEffect(() => {
    void refreshAppConfig();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshAppConfig();
      }
    }, 60_000);
    const onFocus = () => {
      void refreshAppConfig();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, [refreshAppConfig]);

  const handleAdminLoginSuccess = useCallback(
    (session: AdminSessionInfo, openPanelImmediately = false) => {
      setAdminSession(session);
      options?.onAdminSessionActivated?.(openPanelImmediately);
      void refreshAppConfig();
      void fetchAdminAuditLog(session.token)
        .then((logs) => setAdminAuditLog(logs))
        .catch(() => {});
    },
    [options, refreshAppConfig]
  );

  const openAdminUnlock = useCallback(() => {
    setUnlockError(null);
    setUnlockCode('');
    setAdminUnlockOpen(true);
    fetchAdminStatus()
      .then((res) => setUnlockMode(res.mode))
      .catch(() => {});
  }, []);

  const submitAdminUnlock = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = unlockCode.trim();
      if (!trimmed) {
        setUnlockError('Veuillez saisir votre code Administrateur.');
        return;
      }
      setUnlockSubmitting(true);
      setUnlockError(null);
      try {
        const session =
          unlockMode === 'unclaimed'
            ? await claimAdminPasscode(trimmed)
            : await loginAdminPasscode(trimmed);
        setUnlockCode('');
        setAdminUnlockOpen(false);
        handleAdminLoginSuccess(session, true);
      } catch (err) {
        setUnlockError(err instanceof Error ? err.message : 'Code Administrateur invalide.');
      } finally {
        setUnlockSubmitting(false);
      }
    },
    [handleAdminLoginSuccess, unlockCode, unlockMode]
  );

  const updateConfig = useCallback(
    async (patch: Partial<AppControlConfig>) => {
      if (!adminSession) return;
      setIsSavingAdminConfig(true);
      try {
        const res = await updateAdminAppConfig(adminSession.token, patch);
        setAppConfig(res.config);
        setAdminAuditLog(res.audit);
        if (patch.defaultTemperatureC !== undefined) {
          options?.onTemperatureChanged?.(res.config.defaultTemperatureC);
        }
      } finally {
        setIsSavingAdminConfig(false);
      }
    },
    [adminSession, options]
  );

  const refreshAudit = useCallback(async () => {
    if (!adminSession) return;
    const logs = await fetchAdminAuditLog(adminSession.token);
    setAdminAuditLog(logs);
  }, [adminSession]);

  const clearAdminSession = useCallback(async () => {
    if (adminSession) {
      await logoutAdminSession(adminSession.token);
    }
    setAdminSession(null);
    setAdminAuditLog([]);
  }, [adminSession]);

  return {
    adminSession,
    isAdminActive,
    appConfig,
    adminAuditLog,
    isSavingAdminConfig,
    adminUnlockOpen,
    unlockMode,
    unlockCode,
    unlockSubmitting,
    unlockError,
    setAdminUnlockOpen,
    setUnlockCode,
    refreshAppConfig,
    handleAdminLoginSuccess,
    openAdminUnlock,
    submitAdminUnlock,
    updateConfig,
    refreshAudit,
    clearAdminSession,
  };
}

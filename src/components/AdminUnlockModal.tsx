import { useState } from 'react';
import { Eye, EyeOff, KeyRound, X } from 'lucide-react';
import type { AdminConfigMode } from '../services/adminApi';

interface AdminUnlockModalProps {
  open: boolean;
  unlockMode: AdminConfigMode;
  unlockCode: string;
  unlockSubmitting: boolean;
  unlockError: string | null;
  onChangeCode: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function AdminUnlockModal({
  open,
  unlockMode,
  unlockCode,
  unlockSubmitting,
  unlockError,
  onChangeCode,
  onSubmit,
  onClose,
}: AdminUnlockModalProps) {
  const [showUnlockCode, setShowUnlockCode] = useState(false);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-unlock-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="max-w-md w-full bg-[#111C18] border border-[#235C48] rounded-2xl p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#132A22] border border-[#235C48] text-[#2DD4BF] flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" aria-hidden={true} />
            </span>
            <div>
              <h3 id="admin-unlock-title" className="text-sm font-display font-bold text-[#F1F7F4]">
                {unlockMode === 'unclaimed'
                  ? 'Initialiser l’accès Administrateur'
                  : 'Déverrouiller la Console Admin'}
              </h3>
              <p className="text-[11px] text-[#8FA89F]">
                Entrez votre code Administrateur pour contrôler l’application.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 text-[#8FA89F] hover:text-[#F1F7F4] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden={true} />
          </button>
        </div>

        {unlockError && (
          <div
            role="alert"
            className="text-[11px] text-rose-300 bg-rose-950/50 border border-rose-500/40 rounded-xl px-3 py-2"
          >
            {unlockError}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          <div className="relative">
            <input
              type={showUnlockCode ? 'text' : 'password'}
              value={unlockCode}
              onChange={(e) => onChangeCode(e.target.value)}
              placeholder="Code Administrateur"
              autoComplete="current-password"
              autoFocus
              className="w-full h-11 pl-3.5 pr-10 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#234035] rounded-xl placeholder:text-[#6E877E] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
            />
            <button
              type="button"
              onClick={() => setShowUnlockCode((s) => !s)}
              aria-label={showUnlockCode ? 'Masquer' : 'Afficher'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#8FA89F] hover:text-[#F1F7F4] cursor-pointer"
            >
              {showUnlockCode ? (
                <EyeOff className="w-4 h-4" aria-hidden={true} />
              ) : (
                <Eye className="w-4 h-4" aria-hidden={true} />
              )}
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-[#C5D6CF] bg-[#0A120F] border border-[#1D2F28] rounded-xl hover:bg-[#162620] cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={unlockSubmitting}
              className="px-4 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] hover:bg-[#1CC994] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {unlockSubmitting ? 'Vérification...' : 'Activer Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

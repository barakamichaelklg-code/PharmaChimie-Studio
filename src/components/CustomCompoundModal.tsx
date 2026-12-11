import { type ReactNode, useEffect } from 'react';
import { Plus, X } from 'lucide-react';

interface CustomCompoundModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  error?: string | null;
  submitLabel?: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  children: ReactNode;
}

export function CustomCompoundModal({
  open,
  title,
  subtitle,
  error,
  submitLabel = 'Enregistrer & simuler',
  onClose,
  onSubmit,
  children,
}: CustomCompoundModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg bg-[#111C18] border border-[#235C48] rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1D2F28] flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-display font-bold text-[#F1F7F4]">{title}</h3>
            {subtitle && <p className="text-xs text-[#8FA89F] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre"
            className="p-1.5 text-[#8FA89F] hover:text-[#F1F7F4] hover:bg-[#172822] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden={true} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
          {children}

          {error && (
            <div
              role="alert"
              className="px-3 py-2 text-xs font-medium text-rose-300 bg-rose-950/50 border border-rose-500/40 rounded-xl"
            >
              {error}
            </div>
          )}

          <div className="pt-2 border-t border-[#1D2F28] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-[#C5D6CF] bg-[#0A120F] border border-[#1D2F28] hover:border-[#2C4A3E] rounded-xl cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              data-testid="custom-compound-submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] hover:bg-[#1CC994] rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden={true} />
              <span>{submitLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

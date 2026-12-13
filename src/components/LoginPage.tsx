import { useEffect, useState } from 'react';
import {
  ChevronRight,
  Eye,
  EyeOff,
  FlaskConical,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import loginOrbImg from '../assets/images/login_orb_3d_1796126113907.jpg';
import {
  claimAdminPasscode,
  fetchAdminStatus,
  loginAdminPasscode,
  type AdminConfigMode,
  type AdminSessionInfo,
} from '../services/adminApi';

interface LoginPageProps {
  onGoogleLogin: () => Promise<void>;
  onAdminLoginSuccess: (session: AdminSessionInfo) => void;
  isLoggingIn: boolean;
  errorMessage: string | null;
}

export function LoginPage({
  onGoogleLogin,
  onAdminLoginSuccess,
  isLoggingIn,
  errorMessage,
}: LoginPageProps) {
  const [authTab, setAuthTab] = useState<'user' | 'admin'>('user');
  const [adminMode, setAdminMode] = useState<AdminConfigMode>('claimed');
  const [adminBackendAvailable, setAdminBackendAvailable] = useState(true);
  const [statusLoading, setStatusLoading] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [adminSubmitting, setAdminSubmitting] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setStatusLoading(true);
    fetchAdminStatus()
      .then((res) => {
        if (active) {
          setAdminMode(res.mode);
          setAdminBackendAvailable(res.backendAvailable);
        }
      })
      .catch(() => {
        if (active) setAdminBackendAvailable(false);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = adminCode.trim();
    if (!trimmed) {
      setAdminError('Veuillez saisir votre code Administrateur.');
      return;
    }

    setAdminSubmitting(true);
    setAdminError(null);
    try {
      const session =
        adminMode === 'unclaimed'
          ? await claimAdminPasscode(trimmed)
          : await loginAdminPasscode(trimmed);
      setAdminCode('');
      onAdminLoginSuccess(session);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur d’authentification Administrateur.';
      setAdminError(msg);
      // Re-sync mode in case status changed
      fetchAdminStatus()
        .then((res) => setAdminMode(res.mode))
        .catch(() => {});
    } finally {
      setAdminSubmitting(false);
    }
  };

  const activeError = authTab === 'admin' ? adminError : errorMessage;

  return (
    <div className="min-h-screen bg-[#060908] text-[#F1F7F4] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[980px] rounded-3xl overflow-hidden border border-[#1E332B] bg-[#0A100E] shadow-[0_32px_90px_rgba(0,0,0,0.82)] grid grid-cols-1 md:grid-cols-2">
        {/* Left Visual Half: 3D Molecular Sphere & Hand Artwork */}
        <div className="relative min-h-[210px] sm:min-h-[280px] md:min-h-[580px] bg-[#070B09] overflow-hidden">
          <img
            src={loginOrbImg}
            alt="Sphère moléculaire 3D lumineuse au-dessus d'une main"
            className="w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-[#090F0D]/80"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#070B09]/85 to-transparent"
          />

          {/* Top-Left Brand Lockup */}
          <div className="absolute top-6 left-6 flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#16B384] text-[#041B14] flex items-center justify-center shadow-sm">
              <FlaskConical className="w-4 h-4" aria-hidden={true} />
            </span>
            <span className="text-sm font-display font-semibold tracking-tight text-white">
              PharmaChimie
            </span>
          </div>
        </div>

        {/* Right Auth Panel: Chercheur (Google) + Administrateur (Code Sécurisé) */}
        <div className="p-6 sm:p-10 lg:p-11 flex flex-col justify-center bg-[#090F0D]">
          <div className="w-full max-w-[360px] mx-auto space-y-5">
            <div className="text-center space-y-2">
              <p className="text-[11px] font-medium text-[#2DD4BF] tracking-wide uppercase">
                Laboratoire analytique sécurisé
              </p>
              <h1 className="text-2xl sm:text-[26px] font-display font-bold tracking-tight text-[#F1F7F4]">
                {authTab === 'admin' ? 'Portail Administrateur' : 'Connexion à PharmaChimie'}
              </h1>
              <p className="text-xs text-[#8FA89F] leading-relaxed">
                {authTab === 'admin'
                  ? 'Contrôlez les modules de simulation, les règles de dosage et la supervision du laboratoire.'
                  : 'Authentifiez-vous avec votre compte Google pour accéder aux simulations pharmaceutiques, au cahier Firestore et à Google Sheets.'}
              </p>
            </div>

            {/* Mode Switcher: Standard User vs Admin */}
            <div
              role="tablist"
              aria-label="Mode de connexion"
              className="grid grid-cols-2 p-1 rounded-xl bg-[#0D1714] border border-[#1E312A]"
            >
              <button
                type="button"
                role="tab"
                data-testid="tab-user-login"
                aria-selected={authTab === 'user'}
                onClick={() => {
                  setAuthTab('user');
                  setAdminError(null);
                }}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  authTab === 'user'
                    ? 'bg-[#16B384] text-[#031912] shadow-xs'
                    : 'text-[#8FA89F] hover:text-[#F1F7F4]'
                }`}
              >
                Accès Chercheur
              </button>
              <button
                type="button"
                role="tab"
                data-testid="tab-admin-login"
                aria-selected={authTab === 'admin'}
                onClick={() => {
                  setAuthTab('admin');
                  setAdminError(null);
                }}
                className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  authTab === 'admin'
                    ? 'bg-[#16B384] text-[#031912] shadow-xs'
                    : 'text-[#8FA89F] hover:text-[#F1F7F4]'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Connexion Admin</span>
              </button>
            </div>

            {activeError && (
              <div
                role="alert"
                data-testid="login-error-banner"
                className="text-[11px] text-rose-300 bg-rose-950/50 border border-rose-500/40 rounded-xl px-3.5 py-2.5"
              >
                {activeError}
              </div>
            )}

            {authTab === 'user' ? (
              <>
                <div className="rounded-xl bg-[#111C18] border border-[#1F322B] p-3.5 flex items-start gap-2.5 text-left">
                  <ShieldCheck className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden={true} />
                  <div className="text-[11px] text-[#B8CCC4] leading-relaxed">
                    <strong className="text-[#F1F7F4] font-semibold">Accès protégé :</strong> aucune session anonyme ou hors-ligne n’est autorisée. Vos essais sont isolés par identifiant utilisateur.
                  </div>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    data-testid="login-google-btn"
                    onClick={() => void onGoogleLogin()}
                    disabled={isLoggingIn}
                    className="w-full h-11 px-4 rounded-xl bg-[#16B384] hover:bg-[#1CC994] text-[#031912] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span className="w-5 h-5 rounded-md bg-white flex items-center justify-center shrink-0">
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.74-2.49 1.18-4.22 1.18-3.23 0-5.97-2.18-6.95-5.12H1.04v3.14C3.07 21.23 7.21 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.05 14.05c-.25-.74-.39-1.53-.39-2.35s.14-1.61.39-2.35V6.21H1.04C.38 7.53 0 9.01 0 10.7s.38 3.17 1.04 4.49l4.01-3.14Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.07 2.77 1.04 6.21l4.01 3.14C6.03 6.93 8.77 4.75 12 4.75Z"
                        />
                      </svg>
                    </span>
                    <span>
                      {isLoggingIn ? 'Vérification Google...' : 'Continuer avec Google'}
                    </span>
                    <ChevronRight className="w-4 h-4 shrink-0" aria-hidden={true} />
                  </button>

                  <p className="text-[11px] text-center text-[#8FA89F]">
                    Galénique · Chimie Analytique · Biochimie · Cahier Firestore
                  </p>
                </div>
              </>
            ) : (
              <form onSubmit={(e) => void handleAdminSubmit(e)} className="space-y-4">
                <div className="rounded-xl bg-[#111C18] border border-[#1F322B] p-3.5 flex items-start gap-2.5 text-left">
                  <Lock className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden={true} />
                  <div className="text-[11px] text-[#B8CCC4] leading-relaxed">
                    {!adminBackendAvailable ? (
                      <>
                        <strong className="text-[#F1F7F4] font-semibold">Hébergement statique (GitHub Pages) :</strong>{' '}
                        la console Admin serveur nécessite le serveur Node.js. Connectez-vous via « Accès Chercheur » avec Google pour utiliser toutes les simulations et Firestore.
                      </>
                    ) : adminMode === 'unclaimed' ? (
                      <>
                        <strong className="text-[#F1F7F4] font-semibold">Première activation Admin :</strong>{' '}
                        saisissez votre code Administrateur pour le chiffrer côté serveur et ouvrir la console de contrôle.
                      </>
                    ) : (
                      <>
                        <strong className="text-[#F1F7F4] font-semibold">Vérification serveur :</strong>{' '}
                        entrez votre code Administrateur pour gérer les modules, les paramètres et les essais.
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-passcode-input"
                    className="block text-xs font-medium text-[#C5D6CF]"
                  >
                    {adminMode === 'unclaimed'
                      ? 'Définir votre code Administrateur'
                      : 'Code Administrateur'}
                  </label>
                  <div className="relative">
                    <input
                      id="admin-passcode-input"
                      data-testid="admin-code-input"
                      type={showCode ? 'text' : 'password'}
                      value={adminCode}
                      onChange={(e) => setAdminCode(e.target.value)}
                      autoComplete={adminMode === 'unclaimed' ? 'new-password' : 'current-password'}
                      placeholder={
                        statusLoading
                          ? 'Vérification du serveur...'
                          : 'Entrez votre code secret Admin'
                      }
                      className="w-full h-11 pl-3.5 pr-10 text-xs sm:text-sm font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#234035] rounded-xl placeholder:text-[#6E877E] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCode((s) => !s)}
                      aria-label={showCode ? 'Masquer le code' : 'Afficher le code'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#8FA89F] hover:text-[#F1F7F4] cursor-pointer"
                    >
                      {showCode ? (
                        <EyeOff className="w-4 h-4" aria-hidden={true} />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden={true} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  data-testid="admin-login-submit-btn"
                  disabled={adminSubmitting || statusLoading}
                  className="w-full h-11 px-4 rounded-xl bg-[#16B384] hover:bg-[#1CC994] text-[#031912] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span>
                    {adminSubmitting
                      ? 'Vérification en cours...'
                      : adminMode === 'unclaimed'
                        ? 'Activer & Entrer en Admin'
                        : 'Se connecter comme Admin'}
                  </span>
                  <ChevronRight className="w-4 h-4" aria-hidden={true} />
                </button>
              </form>
            )}

            <div className="text-center pt-1">
              <p className="text-[10px] text-[#6E877E] leading-relaxed">
                Modèles physico-chimiques Ph. Eur. · ICH · BCS · Protection Firebase Auth & Contrôle Serveur
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

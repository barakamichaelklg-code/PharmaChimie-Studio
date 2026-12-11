import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  Atom,
  CheckCircle2,
  Dna,
  FlaskConical,
  Layers,
  Lock,
  Pill,
  Radio,
  RefreshCw,
  Shield,
  ShieldAlert,
  TestTube2,
  Timer,
  Trash2,
} from 'lucide-react';
import type {
  AdminAuditEntry,
  AppControlConfig,
} from '../services/adminApi';
import type { AdminExperimentRecord } from '../services/experimentsStore';

interface AdminControlPanelProps {
  config: AppControlConfig;
  auditLog: AdminAuditEntry[];
  adminExpiresAt: number | null;
  isSavingConfig: boolean;
  onUpdateConfig: (patch: Partial<AppControlConfig>) => Promise<void>;
  onRefreshAudit: () => Promise<void>;
  onLockAdminSession: () => Promise<void>;
  user: User | null;
  isFirebaseAdmin: boolean;
  adminExperiments: AdminExperimentRecord[];
  onDeleteAnyExperiment: (id: string) => Promise<void>;
  onConnectGoogleAdmin: () => Promise<void>;
}

const MODULE_CONTROLS: {
  key: keyof AppControlConfig['enabledModules'];
  label: string;
  desc: string;
  Icon: typeof FlaskConical;
}[] = [
  {
    key: 'titration',
    label: 'Titrage pH',
    desc: 'Courbe acido-basique, dérivée dpH/dV et indicateurs',
    Icon: FlaskConical,
  },
  {
    key: 'purity',
    label: 'Médicament & Pureté',
    desc: 'Dosage principe actif, ajout de spécialité et conformité',
    Icon: Pill,
  },
  {
    key: 'solutions',
    label: 'Préparation de Solutions',
    desc: 'Dissolution, dilution acides/bases, tampons pH et réactifs',
    Icon: TestTube2,
  },
  {
    key: 'instrumental',
    label: 'Analyse Instrumentale (CHAN II)',
    desc: 'CLHP, CPG, CCM, Ionique, Électrophorèse Capillaire, UV-Vis, FTIR & SAA',
    Icon: Radio,
  },
  {
    key: 'galenic',
    label: 'Préparations Galéniques',
    desc: 'Crèmes, pommades (hydro/lipo), pâtes, solutions, suppositoires & gélules',
    Icon: Layers,
  },
  {
    key: 'pk',
    label: 'Pharmacocinétique ADME',
    desc: 'Fenêtre thérapeutique CME/CMT et clairance rénale',
    Icon: Activity,
  },
  {
    key: 'kinetics',
    label: 'Stabilité ICH',
    desc: 'Cinétique Arrhenius, t90 et dégradation pH',
    Icon: Timer,
  },
  {
    key: 'formulation',
    label: 'Formulation BCS',
    desc: 'Règles de Lipinski, solubilité et classe BCS',
    Icon: Atom,
  },
  {
    key: 'biochemistry',
    label: 'Biochimie Complète',
    desc: 'Enzymologie, acides aminés, métabolisme, protéines, lipides, ADN/ARN & pH',
    Icon: Dna,
  },
];

function formatAuditTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return iso;
  }
}

export function AdminControlPanel({
  config,
  auditLog,
  adminExpiresAt,
  isSavingConfig,
  onUpdateConfig,
  onRefreshAudit,
  onLockAdminSession,
  user,
  isFirebaseAdmin,
  adminExperiments,
  onDeleteAnyExperiment,
  onConnectGoogleAdmin,
}: AdminControlPanelProps) {
  const [bannerDraft, setBannerDraft] = useState(config.maintenanceBanner);
  const [tempDraft, setTempDraft] = useState(String(config.defaultTemperatureC));
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setBannerDraft(config.maintenanceBanner);
    setTempDraft(String(config.defaultTemperatureC));
  }, [config.maintenanceBanner, config.defaultTemperatureC]);

  const activeModuleCount = Object.values(config.enabledModules).filter(Boolean).length;

  const handleToggleModule = async (key: keyof AppControlConfig['enabledModules']) => {
    setErrorMsg(null);
    setFeedback(null);
    const nextModules = {
      ...config.enabledModules,
      [key]: !config.enabledModules[key],
    };
    try {
      await onUpdateConfig({ enabledModules: nextModules });
      setFeedback(
        `Module ${key} ${nextModules[key] ? 'activé' : 'verrouillé'} pour le laboratoire.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.');
    }
  };

  const handleTogglePolicy = async (field: 'allowCustomDrugs' | 'allowExports') => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      await onUpdateConfig({ [field]: !config[field] });
      setFeedback('Politique de laboratoire mise à jour.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.');
    }
  };

  const handleApplyParameters = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    const parsedTemp = Number(tempDraft);
    if (!Number.isFinite(parsedTemp) || parsedTemp < 15 || parsedTemp > 45) {
      setErrorMsg('La température de référence doit être comprise entre 15 et 45 °C.');
      return;
    }
    try {
      await onUpdateConfig({
        maintenanceBanner: bannerDraft.trim(),
        defaultTemperatureC: parsedTemp,
      });
      setFeedback('Paramètres globaux et bannière appliqués immédiatement.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    }
  };

  return (
    <div className="space-y-6" data-testid="admin-control-panel">
      {/* Header Control Bar */}
      <section className="bg-[#111C18]/92 backdrop-blur-xs border border-[#235C48] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-[#16B384]/20 border border-[#16B384]/50 text-[#2DD4BF] flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" aria-hidden={true} />
          </span>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-display font-bold text-[#F1F7F4]">
                Console d’Administration PharmaChimie
              </h2>
              <span className="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider rounded-md bg-[#16B384] text-[#031912]">
                Admin Actif
              </span>
            </div>
            <p className="text-xs text-[#8FA89F] mt-0.5">
              Pilotez l’accès aux modules, les politiques de dosage et la supervision du laboratoire.
              {adminExpiresAt && (
                <span className="ml-2 font-mono text-[#6E877E]">
                  · Expiration {new Date(adminExpiresAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="admin-lock-btn"
          onClick={() => void onLockAdminSession()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-200 bg-rose-950/50 border border-rose-500/40 rounded-xl hover:bg-rose-950/80 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Lock className="w-3.5 h-3.5" aria-hidden={true} />
          Verrouiller la session Admin
        </button>
      </section>

      {feedback && (
        <div
          role="status"
          className="px-4 py-2.5 bg-[#132A22] border border-[#235C48] text-xs font-medium text-[#2DD4BF] rounded-xl flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden={true} />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-2.5 bg-rose-950/50 border border-rose-500/40 text-xs font-medium text-rose-300 rounded-xl flex items-center gap-2"
        >
          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden={true} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-4">
          <div className="text-[11px] font-medium text-[#8FA89F]">Modules actifs</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-display font-bold text-[#F1F7F4] font-mono tabular-nums">
              {activeModuleCount} / {MODULE_CONTROLS.length}
            </span>
            <span className="text-xs text-[#2DD4BF]">disponibles aux chercheurs</span>
          </div>
        </div>
        <div className="bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-4">
          <div className="text-[11px] font-medium text-[#8FA89F]">Règles analytiques</div>
          <div className="mt-1 text-sm font-semibold text-[#F1F7F4]">
            {config.allowCustomDrugs ? 'Ajout médicaments autorisé' : 'Catalogue verrouillé'} ·{' '}
            {config.allowExports ? 'Exports actifs' : 'Exports bloqués'}
          </div>
          <div className="text-[11px] text-[#6E877E] font-mono mt-0.5">
            T° de référence : {config.defaultTemperatureC} °C
          </div>
        </div>
        <div className="bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-4">
          <div className="text-[11px] font-medium text-[#8FA89F]">Journal de sécurité</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-display font-bold text-[#F1F7F4] font-mono tabular-nums">
              {auditLog.length}
            </span>
            <span className="text-xs text-[#8FA89F]">événement(s) tracé(s)</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Module Locks + Global Lab Policy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Module Visibility & Access Control */}
        <section className="lg:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
              Contrôle des Modules de Simulation
            </h3>
            <p className="text-xs text-[#8FA89F] mt-0.5">
              Activez ou verrouillez chaque module pour les utilisateurs standards.
            </p>
          </div>

          <div className="space-y-2.5">
            {MODULE_CONTROLS.map(({ key, label, desc, Icon }) => {
              const enabled = config.enabledModules[key];
              return (
                <div
                  key={key}
                  className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        enabled
                          ? 'bg-[#132A22] text-[#2DD4BF] border border-[#235C48]'
                          : 'bg-[#171A19] text-[#6E877E] border border-[#242D29]'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden={true} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F1F7F4] truncate">{label}</div>
                      <div className="text-[11px] text-[#8FA89F] truncate">{desc}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    data-testid={`admin-toggle-module-${key}`}
                    disabled={isSavingConfig}
                    onClick={() => void handleToggleModule(key)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                      enabled
                        ? 'bg-[#16B384] border-[#2DD4BF]'
                        : 'bg-[#18221E] border-[#2C3E37]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        enabled ? 'translate-x-5.5' : 'translate-x-1'
                      }`}
                    />
                    <span className="sr-only">
                      {enabled ? `Désactiver ${label}` : `Activer ${label}`}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Laboratory Policy & Broadcast Banner */}
        <section className="lg:col-span-6 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
              Politique du Laboratoire & Annonces
            </h3>
            <p className="text-xs text-[#8FA89F] mt-0.5">
              Définissez les permissions globales et diffusez un message d’information.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#F1F7F4]">
                  Ajout de médicaments personnalisés
                </div>
                <div className="text-[11px] text-[#8FA89F]">
                  Autoriser la création de nouvelles spécialités dans Médicament & Pureté
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.allowCustomDrugs}
                data-testid="admin-toggle-custom-drugs"
                disabled={isSavingConfig}
                onClick={() => void handleTogglePolicy('allowCustomDrugs')}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                  config.allowCustomDrugs
                    ? 'bg-[#16B384] border-[#2DD4BF]'
                    : 'bg-[#18221E] border-[#2C3E37]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    config.allowCustomDrugs ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#F1F7F4]">
                  Exports CSV & Google Sheets
                </div>
                <div className="text-[11px] text-[#8FA89F]">
                  Autoriser l’exportation des essais vers fichiers CSV et Drive
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.allowExports}
                data-testid="admin-toggle-exports"
                disabled={isSavingConfig}
                onClick={() => void handleTogglePolicy('allowExports')}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                  config.allowExports
                    ? 'bg-[#16B384] border-[#2DD4BF]'
                    : 'bg-[#18221E] border-[#2C3E37]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    config.allowExports ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <form onSubmit={(e) => void handleApplyParameters(e)} className="space-y-3 pt-2 border-t border-[#1D2F28]">
            <div className="space-y-1.5">
              <label htmlFor="admin-banner-input" className="block text-xs font-medium text-[#C5D6CF]">
                Bannière d’annonce / maintenance (affichée en haut de l’application)
              </label>
              <input
                id="admin-banner-input"
                data-testid="admin-banner-input"
                type="text"
                maxLength={180}
                value={bannerDraft}
                onChange={(e) => setBannerDraft(e.target.value)}
                placeholder="Ex: Protocole Ph. Eur. 11.2 actif — Vérifiez l'étalonnage pH."
                className="w-full px-3 py-2 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl placeholder:text-[#6E877E] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
              />
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1.5 w-44">
                <label htmlFor="admin-temp-input" className="block text-xs font-medium text-[#C5D6CF]">
                  Température réf. (°C)
                </label>
                <input
                  id="admin-temp-input"
                  type="number"
                  step="0.5"
                  min={15}
                  max={45}
                  value={tempDraft}
                  onChange={(e) => setTempDraft(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                />
              </div>

              <button
                type="submit"
                data-testid="admin-save-policy-btn"
                disabled={isSavingConfig}
                className="px-4 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] hover:bg-[#1CC994] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSavingConfig ? 'Application...' : 'Appliquer les paramètres'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Bottom Grid: Firestore Admin Supervision + Security Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Firestore Global Trials Supervision */}
        <section className="lg:col-span-7 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                Supervision Firestore du Laboratoire
              </h3>
              <p className="text-xs text-[#8FA89F] mt-0.5">
                Contrôle global des essais enregistrés dans la base Firestore.
              </p>
            </div>
            {isFirebaseAdmin && (
              <span className="px-2.5 py-1 text-[11px] font-mono text-[#2DD4BF] bg-[#132A22] border border-[#235C48] rounded-lg">
                {adminExperiments.length} essai(s)
              </span>
            )}
          </div>

          {!user || !isFirebaseAdmin ? (
            <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#9BB3AA] max-w-md leading-relaxed">
                {!user
                  ? 'Vous êtes connecté avec le code Administrateur. Liez optionnellement le compte Google propriétaire pour inspecter et modérer tous les essais Firestore.'
                  : `Connecté en Google (${user.email ?? 'utilisateur'}). Seul le compte administrateur désigné peut lister tous les essais inter-utilisateurs.`}
              </div>
              {!user && (
                <button
                  type="button"
                  onClick={() => void onConnectGoogleAdmin()}
                  className="px-3.5 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] hover:bg-[#1CC994] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  Lier compte Google Admin
                </button>
              )}
            </div>
          ) : adminExperiments.length === 0 ? (
            <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-6 text-center text-xs text-[#6E877E]">
              Aucun essai enregistré dans Firestore pour le moment.
            </div>
          ) : (
            <div className="border border-[#1D2F28] rounded-xl overflow-x-auto bg-[#0A120F] max-h-72">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#132A22] text-[#C5D6CF] border-b border-[#1D2F28]">
                    <th className="py-2 px-3 font-semibold">Titre</th>
                    <th className="py-2 px-3 font-semibold">Module</th>
                    <th className="py-2 px-3 font-semibold">Propriétaire</th>
                    <th className="py-2 px-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {adminExperiments.slice(0, 25).map((rec) => (
                    <tr key={rec.entry.id} className="border-b border-[#172721] text-[#C5D6CF]">
                      <td className="py-2 px-3 font-medium text-[#F1F7F4] max-w-[200px] truncate">
                        {rec.entry.title}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-[#2DD4BF]">
                        {rec.entry.module}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-[#8FA89F] max-w-[120px] truncate">
                        {rec.ownerId}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => void onDeleteAnyExperiment(rec.entry.id)}
                          aria-label={`Supprimer ${rec.entry.title}`}
                          className="p-1.5 text-rose-400 hover:text-rose-200 hover:bg-rose-950/60 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Security Audit Log */}
        <section className="lg:col-span-5 bg-[#111C18]/92 border border-[#1F322B] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-display font-bold text-[#F1F7F4]">
                Journal d’Audit Sécurité
              </h3>
              <p className="text-xs text-[#8FA89F] mt-0.5">
                Historique des connexions et modifications de contrôle.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onRefreshAudit()}
              aria-label="Actualiser le journal d’audit"
              className="p-2 text-[#9BB3AA] bg-[#0A120F] border border-[#1D2F28] rounded-xl hover:bg-[#162620] hover:text-[#F1F7F4] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden={true} />
            </button>
          </div>

          {auditLog.length === 0 ? (
            <div className="bg-[#0A120F] border border-[#1D2F28] rounded-xl p-6 text-center text-xs text-[#6E877E]">
              Aucun événement enregistré.
            </div>
          ) : (
            <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {auditLog.slice(0, 20).map((item) => (
                <li
                  key={item.id}
                  className="bg-[#0A120F] border border-[#1D2F28] rounded-xl px-3 py-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                        item.action === 'AUTH_FAILED'
                          ? 'bg-rose-950/70 text-rose-300 border border-rose-500/40'
                          : 'bg-[#132A22] text-[#2DD4BF] border border-[#235C48]'
                      }`}
                    >
                      {item.action}
                    </span>
                    <span className="font-mono text-[10px] text-[#6E877E]">
                      {formatAuditTime(item.timestamp)}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#C5D6CF] leading-snug">{item.detail}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  ClipboardList,
  FileSpreadsheet,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Palette,
  Plus,
  Search,
  Shield,
} from 'lucide-react';
import { useChartPalette } from '../context/ChartPaletteContext';
import type { EnabledModulesMap } from '../server/adminSecurity';
import type { SimulationModuleId, WorkspaceViewId } from '../sim/types';

interface TopBarProps {
  activeView: WorkspaceViewId;
  onSelectView: (id: WorkspaceViewId) => void;
  onSaveRun: () => void;
  canSaveRun: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  user: User | null;
  isAdminActive: boolean;
  enabledModules: EnabledModulesMap;
  onLogout: () => Promise<void>;
  onOpenMobileMenu: () => void;
}

const VIEW_META: Record<
  WorkspaceViewId,
  { title: string; breadcrumb: string }
> = {
  home: {
    title: 'Accueil — Types de Simulation',
    breadcrumb: 'Galénique · Chimie Analytique · Biochimie',
  },
  titration: {
    title: 'Titrage Acido-Basique',
    breadcrumb: 'Chimie Analytique / Titrage pH',
  },
  purity: {
    title: 'Médicament, Dosage & Pureté',
    breadcrumb: 'Chimie Analytique / Médicament & Pureté',
  },
  galenic: {
    title: 'Préparations Galéniques',
    breadcrumb: 'Galénique / Crèmes, Pommades, Pâtes, Solutions, Suppositoires & Gélules',
  },
  solutions: {
    title: 'Préparation de Solutions Analytiques',
    breadcrumb: 'Chimie Analytique / Pesée, Dilution & Tampons',
  },
  instrumental: {
    title: 'Analyse Instrumentale & Spectroscopie',
    breadcrumb: 'Chimie Analytique / CLHP, CPG, CCM, CEI, EC, UV-Vis, FTIR & SAA',
  },
  pk: {
    title: 'Pharmacocinétique ADME',
    breadcrumb: 'Biochimie & Pharmacologie / Compartiments ADME',
  },
  kinetics: {
    title: 'Stabilité & Cinétique ICH',
    breadcrumb: 'Galénique / Stabilité d’Arrhenius ICH',
  },
  formulation: {
    title: 'Formulation & Classe BCS',
    breadcrumb: 'Galénique / Solubilité, Lipinski & BCS',
  },
  biochemistry: {
    title: 'Biochimie Pharmaceutique & Métabolique',
    breadcrumb: 'Biochimie / Enzymologie, Acides Aminés, Métabolisme, ADN & pH',
  },
  notebook: {
    title: 'Cahier d’essais',
    breadcrumb: 'Données & Export / Cahier de laboratoire',
  },
  sheets: {
    title: 'Google Sheets & Drive',
    breadcrumb: 'Données & Export / Synchronisation Google',
  },
  admin: {
    title: 'Contrôle Administrateur',
    breadcrumb: 'Administration / Modules, Politiques & Sécurité',
  },
};

const QUICK_SEARCH_ITEMS: {
  id: SimulationModuleId;
  label: string;
  keywords: string;
}[] = [
  { id: 'galenic', label: 'Préparations Galéniques', keywords: 'creme pommade pate suppositoire ovule gelule hlb stokes' },
  { id: 'formulation', label: 'Formulation & Classe BCS', keywords: 'lipinski logp solubilite permeabilite bcs' },
  { id: 'kinetics', label: 'Stabilité & Cinétique ICH', keywords: 'arrhenius t90 peremption degradation ordre' },
  { id: 'instrumental', label: 'Analyse Instrumentale & UV-Vis', keywords: 'uv visible beer lambert clhp hplc cpg ccm ionique ftir saa' },
  { id: 'solutions', label: 'Préparation de Solutions', keywords: 'pesee dilution tampon molarite normalite' },
  { id: 'purity', label: 'Médicament & Pureté', keywords: 'dosage principe actif conformite pharmacopee' },
  { id: 'titration', label: 'Titrage Acido-Basique pH', keywords: 'equivalence indicateur speciation pka' },
  { id: 'biochemistry', label: 'Biochimie Complète', keywords: 'enzymologie acides amines proteines glucides lipides metabolisme atp adn arn sang' },
  { id: 'pk', label: 'Pharmacocinétique ADME', keywords: 'cmax tmax clairance renale demie vie fenetre' },
];

export function TopBar({
  activeView,
  onSelectView,
  onSaveRun,
  canSaveRun,
  searchQuery,
  onSearchChange,
  user,
  isAdminActive,
  enabledModules,
  onLogout,
  onOpenMobileMenu,
}: TopBarProps) {
  const [searchFocused, setSearchFocused] = useState(false);
  const { openModal: openPaletteModal, settings: paletteSettings } = useChartPalette();
  const meta = VIEW_META[activeView];

  const quickMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return QUICK_SEARCH_ITEMS.filter(
      (item) =>
        (enabledModules[item.id] || isAdminActive) &&
        (item.label.toLowerCase().includes(q) || item.keywords.includes(q))
    ).slice(0, 5);
  }, [enabledModules, isAdminActive, searchQuery]);

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#0C1512]/92 backdrop-blur-md border-b border-[#1B2B25]">
        <div className="px-3 sm:px-6 h-12 lg:h-16 flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Ouvrir le menu de navigation"
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1.5 text-[#9BB3AA] hover:text-[#F1F7F4] hover:bg-[#14231E] rounded-xl cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden={true} />
            </button>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-display font-bold text-[#F1F7F4] truncate flex items-center gap-2">
                <span className="truncate">{meta.title}</span>
                {isAdminActive && (
                  <button
                    type="button"
                    onClick={() => onSelectView(activeView === 'admin' ? 'home' : 'admin')}
                    className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider rounded-md bg-[#132A22] text-[#2DD4BF] border border-[#235C48] hover:bg-[#1A392E] cursor-pointer shrink-0"
                  >
                    <Shield className="w-2.5 h-2.5" aria-hidden={true} />
                    Admin
                  </button>
                )}
              </div>
              <div className="hidden sm:block text-[11px] text-[#6E877E] truncate">
                {meta.breadcrumb}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:block relative w-56 xl:w-64">
              <Search
                className="w-3.5 h-3.5 text-[#6E877E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden={true}
              />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 160)}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Accès rapide ou cahier..."
                aria-label="Rechercher un module ou un essai"
                className="w-full pl-8 pr-3 py-1.5 text-xs text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] rounded-xl placeholder:text-[#6E877E] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
              />

              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute right-0 mt-1.5 w-72 bg-[#0F1B17] border border-[#235C48] rounded-2xl shadow-2xl p-2 space-y-1 z-50">
                  {quickMatches.length > 0 && (
                    <div className="space-y-0.5">
                      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#6E877E]">
                        Modules correspondants
                      </div>
                      {quickMatches.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            onSelectView(m.id);
                            setSearchFocused(false);
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs text-[#F1F7F4] hover:bg-[#162B23] rounded-xl cursor-pointer text-left"
                        >
                          <span className="truncate">{m.label}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" aria-hidden={true} />
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSelectView('notebook');
                      setSearchFocused(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs text-[#2DD4BF] hover:bg-[#162B23] rounded-xl cursor-pointer border-t border-[#1D2F28] mt-1 pt-2"
                  >
                    <span>Rechercher dans le cahier d’essais</span>
                    <ClipboardList className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              data-testid="topbar-palette-btn"
              onClick={openPaletteModal}
              title="Personnaliser les couleurs des graphiques (accessibilité visuelle)"
              aria-label="Personnaliser les couleurs des graphiques"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-0 sm:px-3 sm:py-1.5 text-xs font-medium text-[#C5D6CF] hover:text-[#F1F7F4] bg-[#0A120F] border border-[#1D2F28] hover:border-[#2E4B3F] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              <Palette className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#2DD4BF] shrink-0" aria-hidden={true} />
              <span className="hidden lg:inline">Couleurs</span>
              {paletteSettings.presetId !== 'emerald_lab' && (
                <svg width="8" height="8" aria-hidden="true" className="hidden sm:block shrink-0">
                  <circle cx="4" cy="4" r="4" fill={paletteSettings.colors.primary} />
                </svg>
              )}
            </button>

            {canSaveRun && (
              <button
                type="button"
                data-testid="topbar-save-btn"
                onClick={onSaveRun}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] hover:bg-[#1CC994] active:scale-[0.98] rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                <span>Enregistrer l’essai</span>
              </button>
            )}

            <button
              type="button"
              data-testid="topbar-logout-btn"
              onClick={() => void onLogout()}
              title="Se déconnecter"
              aria-label="Se déconnecter et verrouiller l'application"
              className="inline-flex items-center justify-center gap-2.5 min-h-[44px] min-w-[44px] px-1.5 sm:pr-3 py-1 rounded-xl hover:bg-[#14231E] transition-colors cursor-pointer shrink-0"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Profil'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-[#235C48]"
                />
              ) : (
                <span className="w-8 h-8 rounded-full bg-[#132A22] text-[#2DD4BF] text-xs font-bold flex items-center justify-center border border-[#235C48]">
                  {user
                    ? (user.displayName || user.email || 'U').charAt(0).toUpperCase()
                    : 'A'}
                </span>
              )}
              <div className="hidden xl:block text-left leading-tight">
                <div className="text-xs font-semibold text-[#F1F7F4] max-w-[130px] truncate">
                  {user ? user.displayName || user.email : 'Administrateur'}
                </div>
                <div className="text-[10px] text-[#8FA89F] font-medium inline-flex items-center gap-1">
                  <LogOut className="w-2.5 h-2.5" aria-hidden={true} />
                  <span>Déconnexion</span>
                </div>
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Dock: Accueil · Cahier · + Enregistrer · Sheets · Modules */}
      <nav
        aria-label="Dock de navigation mobile"
        className="lg:hidden fixed bottom-3 left-3 right-3 z-40 mx-auto max-w-md"
      >
        <div className="relative bg-[#0F1B17]/95 backdrop-blur-md border border-[#21362E] rounded-full shadow-[0_12px_32px_rgba(0,0,0,0.55)] px-3 py-1 grid grid-cols-5 items-center">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 w-[68px] h-7 bg-[#0F1B17]/95 border-t border-l border-r border-[#21362E] rounded-t-full"
          />

          <button
            type="button"
            onClick={() => onSelectView('home')}
            aria-label="Accueil"
            aria-current={activeView === 'home' ? 'page' : undefined}
            className={`relative z-10 min-h-[48px] min-w-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-all duration-150 cursor-pointer ${
              activeView === 'home'
                ? 'text-[#2DD4BF] bg-[#132A22]'
                : 'text-[#8FA89F] hover:text-[#F1F7F4]'
            }`}
          >
            <Home className="w-[18px] h-[18px] shrink-0" aria-hidden={true} />
            <span className="text-[10px] font-medium leading-none whitespace-nowrap">Accueil</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('notebook')}
            aria-label="Cahier d’essais"
            aria-current={activeView === 'notebook' ? 'page' : undefined}
            className={`relative z-10 min-h-[48px] min-w-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-all duration-150 cursor-pointer ${
              activeView === 'notebook'
                ? 'text-[#2DD4BF] bg-[#132A22]'
                : 'text-[#8FA89F] hover:text-[#F1F7F4]'
            }`}
          >
            <ClipboardList className="w-[18px] h-[18px] shrink-0" aria-hidden={true} />
            <span className="text-[10px] font-medium leading-none whitespace-nowrap">Cahier</span>
          </button>

          <div className="relative z-20 flex flex-col items-center justify-center">
            <button
              type="button"
              disabled={!canSaveRun}
              onClick={onSaveRun}
              aria-label="Enregistrer l’essai"
              title="Enregistrer l’essai"
              className="-mt-5 w-12 h-12 rounded-full bg-[#16B384] text-[#031912] shadow-[0_6px_18px_rgba(22,179,132,0.45)] hover:bg-[#1CC994] disabled:opacity-45 disabled:cursor-not-allowed active:scale-95 transition-all duration-150 flex items-center justify-center ring-4 ring-[#070D0B] cursor-pointer"
            >
              <Plus className="w-5 h-5" strokeWidth={2.5} aria-hidden={true} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSelectView('sheets')}
            aria-label="Google Sheets & Drive"
            aria-current={activeView === 'sheets' ? 'page' : undefined}
            className={`relative z-10 min-h-[48px] min-w-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-all duration-150 cursor-pointer ${
              activeView === 'sheets'
                ? 'text-[#2DD4BF] bg-[#132A22]'
                : 'text-[#8FA89F] hover:text-[#F1F7F4]'
            }`}
          >
            <FileSpreadsheet className="w-[18px] h-[18px] shrink-0" aria-hidden={true} />
            <span className="text-[10px] font-medium leading-none whitespace-nowrap">Sheets</span>
          </button>

          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Tous les modules"
            className="relative z-10 min-h-[48px] min-w-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl text-[#8FA89F] hover:text-[#F1F7F4] transition-all duration-150 cursor-pointer"
          >
            <LayoutGrid className="w-[18px] h-[18px] shrink-0" aria-hidden={true} />
            <span className="text-[10px] font-medium leading-none whitespace-nowrap">Modules</span>
          </button>
        </div>
      </nav>
    </>
  );
}

import {
  Activity,
  Atom,
  ClipboardList,
  Dna,
  FileSpreadsheet,
  FlaskConical,
  Home,
  KeyRound,
  Layers,
  Lock,
  Pill,
  Radio,
  Shield,
  TestTube2,
  Timer,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { EnabledModulesMap } from '../server/adminSecurity';
import type { WorkspaceViewId } from '../sim/types';

interface SidebarProps {
  activeView: WorkspaceViewId;
  onSelectView: (id: WorkspaceViewId) => void;
  entriesCount: number;
  showSheets: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  enabledModules: EnabledModulesMap;
  isAdminActive: boolean;
  onOpenAdminUnlock: () => void;
}

interface SidebarNavItem {
  id: keyof EnabledModulesMap;
  label: string;
  Icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

interface SidebarGroup {
  title: string;
  items: SidebarNavItem[];
}

const MODULE_GROUPS: SidebarGroup[] = [
  {
    title: 'Galénique',
    items: [
      { id: 'galenic', label: 'Préparations Galéniques', Icon: Layers },
      { id: 'formulation', label: 'Formulation BCS', Icon: Atom },
      { id: 'kinetics', label: 'Stabilité ICH', Icon: Timer },
    ],
  },
  {
    title: 'Chimie Analytique',
    items: [
      { id: 'instrumental', label: 'Analyse Instrumentale', Icon: Radio },
      { id: 'solutions', label: 'Préparation Solutions', Icon: TestTube2 },
      { id: 'purity', label: 'Médicament & Pureté', Icon: Pill },
      { id: 'titration', label: 'Titrage pH', Icon: FlaskConical },
    ],
  },
  {
    title: 'Biochimie',
    items: [
      { id: 'biochemistry', label: 'Biochimie Complète', Icon: Dna },
      { id: 'pk', label: 'Pharmacocinétique', Icon: Activity },
    ],
  },
];

export function Sidebar({
  activeView,
  onSelectView,
  entriesCount,
  showSheets,
  mobileOpen,
  onCloseMobile,
  enabledModules,
  isAdminActive,
  onOpenAdminUnlock,
}: SidebarProps) {
  const handleSelect = (view: WorkspaceViewId) => {
    onSelectView(view);
    onCloseMobile();
  };

  const sidebarBody = (
    <div className="flex flex-col h-full bg-[#0C1512] border-r border-[#1B2B25] w-[240px] px-4 py-5 select-none overflow-y-auto">
      {/* Brand Logo Lockup */}
      <div className="flex items-center justify-between px-2 mb-5">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleSelect('home');
          }}
          className="inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-[#2DD4BF] rounded-lg"
        >
          <span className="w-8 h-8 rounded-xl bg-[#16B384] text-[#031912] flex items-center justify-center shrink-0 shadow-xs">
            <FlaskConical className="w-4 h-4" aria-hidden={true} />
          </span>
          <span className="text-base font-display font-bold tracking-tight text-[#F1F7F4] whitespace-nowrap">
            PharmaChimie
          </span>
        </a>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Fermer le menu latéral"
          className="lg:hidden p-1.5 text-[#8FA89F] hover:text-[#F1F7F4] rounded-lg cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden={true} />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Menu principal" className="flex-1 space-y-1">
        <button
          type="button"
          data-testid="sidebar-home-btn"
          onClick={() => handleSelect('home')}
          aria-current={activeView === 'home' ? 'page' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 mb-2 rounded-xl text-xs font-medium transition-all duration-150 whitespace-nowrap cursor-pointer ${
            activeView === 'home'
              ? 'bg-[#16B384] text-[#031912] font-semibold shadow-xs'
              : 'text-[#F1F7F4] bg-[#10221C] border border-[#1E362D] hover:bg-[#152D25]'
          }`}
        >
          <Home
            className={`w-4 h-4 shrink-0 ${activeView === 'home' ? 'text-[#031912]' : 'text-[#2DD4BF]'}`}
            aria-hidden={true}
          />
          <span className={activeView === 'home' ? 'text-[#031912]' : ''}>Accueil</span>
        </button>

        {MODULE_GROUPS.map((group) => (
          <div key={group.title} className="pt-2.5 space-y-0.5">
            <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#6E877E]">
              {group.title}
            </div>
            {group.items.map(({ id, label, Icon }) => {
              const isEnabled = enabledModules[id];
              const isLocked = !isEnabled && !isAdminActive;
              const isActive = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handleSelect(id)}
                  aria-current={isActive ? 'page' : undefined}
                  title={
                    !isEnabled
                      ? isAdminActive
                        ? 'Module verrouillé pour les chercheurs (accessible en Admin)'
                        : 'Module verrouillé par l’Administrateur'
                      : undefined
                  }
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 whitespace-nowrap ${
                    isLocked
                      ? 'opacity-45 text-[#6E877E] cursor-not-allowed'
                      : isActive
                        ? 'bg-[#16B384] text-[#031912] font-semibold shadow-xs cursor-pointer'
                        : 'text-[#9BB3AA] hover:bg-[#14231E] hover:text-[#F1F7F4] cursor-pointer'
                  }`}
                >
                  <span className="inline-flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden={true} />
                    <span className="truncate">{label}</span>
                  </span>
                  {!isEnabled && (
                    <Lock
                      className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#031912]' : 'text-amber-400'}`}
                      aria-hidden={true}
                    />
                  )}
                </button>
              );
            })}
          </div>
        ))}

        <div className="pt-3 pb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-[#6E877E]">
          Données & Export
        </div>

        <button
          type="button"
          onClick={() => handleSelect('notebook')}
          aria-current={activeView === 'notebook' ? 'page' : undefined}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 whitespace-nowrap cursor-pointer ${
            activeView === 'notebook'
              ? 'bg-[#16B384] text-[#031912] font-semibold shadow-xs'
              : 'text-[#9BB3AA] hover:bg-[#14231E] hover:text-[#F1F7F4]'
          }`}
        >
          <span className="inline-flex items-center gap-3">
            <ClipboardList className="w-4 h-4 shrink-0" aria-hidden={true} />
            <span>Cahier d’essais</span>
          </span>
          <span
            className={`font-mono tabular-nums text-[11px] ${
              activeView === 'notebook' ? 'text-[#031912]/80' : 'text-[#6E877E]'
            }`}
          >
            {entriesCount}
          </span>
        </button>

        {showSheets && (
          <button
            type="button"
            onClick={() => handleSelect('sheets')}
            aria-current={activeView === 'sheets' ? 'page' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 whitespace-nowrap cursor-pointer ${
              activeView === 'sheets'
                ? 'bg-[#16B384] text-[#031912] font-semibold shadow-xs'
                : 'text-[#9BB3AA] hover:bg-[#14231E] hover:text-[#F1F7F4]'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden={true} />
            <span>Sheets & Drive</span>
          </button>
        )}

        <div className="pt-3 pb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-[#6E877E]">
          Administration
        </div>

        {isAdminActive ? (
          <button
            type="button"
            data-testid="sidebar-admin-panel-btn"
            onClick={() => handleSelect('admin')}
            aria-current={activeView === 'admin' ? 'page' : undefined}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 whitespace-nowrap cursor-pointer ${
              activeView === 'admin'
                ? 'bg-[#16B384] text-[#031912] font-semibold shadow-xs'
                : 'text-[#2DD4BF] bg-[#10241D] border border-[#235C48] hover:bg-[#163329]'
            }`}
          >
            <span className="inline-flex items-center gap-3">
              <Shield className="w-4 h-4 shrink-0" aria-hidden={true} />
              <span>Contrôle Admin</span>
            </span>
            <span
              className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                activeView === 'admin'
                  ? 'bg-[#031912]/20 text-[#031912]'
                  : 'bg-[#16B384]/20 text-[#2DD4BF]'
              }`}
            >
              ON
            </span>
          </button>
        ) : (
          <button
            type="button"
            data-testid="sidebar-admin-unlock-btn"
            onClick={() => {
              onOpenAdminUnlock();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-[#9BB3AA] hover:bg-[#14231E] hover:text-[#F1F7F4] transition-all duration-150 whitespace-nowrap cursor-pointer"
          >
            <KeyRound className="w-4 h-4 shrink-0 text-[#2DD4BF]" aria-hidden={true} />
            <span>Accès Admin</span>
          </button>
        )}
      </nav>

      {/* Compact Lab Status Footer Card (no duplicate save button) */}
      <div className="mt-5 bg-[#10221C] border border-[#1E362D] rounded-2xl p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-[#F1F7F4]">
          <span>Cahier sécurisé</span>
          <span className="font-mono tabular-nums text-[#2DD4BF]">{entriesCount} essai(s)</span>
        </div>
        <p className="text-[11px] text-[#8FA89F] leading-relaxed">
          Utilisez « Enregistrer l’essai » en haut pour archiver vos mesures.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen z-30">
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { FlaskConical, Megaphone } from 'lucide-react';
import watermarkBgImg from './assets/images/pharma_3d_watermark_clean_1796125395912.jpg';
import { AdminControlPanel } from './components/AdminControlPanel';
import { AdminUnlockModal } from './components/AdminUnlockModal';
import { BiochemistryModule } from './components/BiochemistryModule';
import { ChartPaletteModal } from './components/ChartPaletteModal';
import { FormulationModule } from './components/FormulationModule';
import { GalenicCompoundingModule } from './components/GalenicCompoundingModule';
import { GoogleSheetsPanel } from './components/GoogleSheetsPanel';
import { HomeHub, type HomePresetHint } from './components/HomeHub';
import { InstrumentalAnalysisModule } from './components/InstrumentalAnalysisModule';
import { KineticsModule } from './components/KineticsModule';
import { LabNotebookTray } from './components/LabNotebookTray';
import { LoginPage } from './components/LoginPage';
import { PkModule } from './components/PkModule';
import { PurityAssayModule } from './components/PurityAssayModule';
import { Sidebar } from './components/Sidebar';
import { SolutionPrepModule } from './components/SolutionPrepModule';
import { TitrationModule } from './components/TitrationModule';
import { TopBar } from './components/TopBar';
import { ChartPaletteProvider } from './context/ChartPaletteContext';
import {
  authorizeGoogleWorkspace,
  clearAccessToken,
  firebaseInitError,
  googleSignIn,
  initAuth,
  logout,
} from './firebase';
import { useAdminControl } from './hooks/useAdminControl';
import type { AppControlConfig } from './services/adminApi';
import {
  type AdminExperimentRecord,
  deleteExperimentFromFirestore,
  saveExperimentToFirestore,
  subscribeAllExperimentsForAdmin,
  subscribeUserExperiments,
} from './services/experimentsStore';
import {
  type BiochemistrySimInput,
  createDefaultBiochemistryInput,
} from './sim/biochemistry';
import { FORMULATION_PRESETS } from './sim/formulation';
import {
  createDefaultGalenicInput,
  GALENIC_PRESETS,
  type GalenicSimInput,
} from './sim/galenic';
import {
  createDefaultInstrumentalInput,
  type InstrumentalSimInput,
} from './sim/analyticalInstrumental';
import { buildNotebookEntryFromState } from './sim/notebookEntryBuilder';
import { PK_DRUG_PRESETS } from './sim/pharmacokinetics';
import { createDefaultSolutionInput, type SolutionPrepInput } from './sim/solutions';
import { formatNotebookCsv } from './sim/storage';
import {
  computeTitrationCurve,
  drugAssayToTitrationMolecule,
  PRESET_DRUG_ASSAYS,
} from './sim/titration';
import type {
  DrugAssaySpec,
  FormulationMolecule,
  KineticsParams,
  LabNotebookEntry,
  PkParams,
  PurityAssayInput,
  SimulationModuleId,
  TitrationParams,
  WorkspaceViewId,
} from './sim/types';
import {
  type CustomCompoundsStore,
  loadCustomCompoundsStore,
  saveCustomCompoundsStore,
} from './utils/customCompoundsStorage';
import { loadSavedCustomDrugs, saveCustomDrugs } from './utils/storageSanitizers';

const ADMIN_OWNER_EMAIL = 'barakamichaelklg@gmail.com';

const SIMULATION_VIEWS: ReadonlySet<WorkspaceViewId> = new Set([
  'titration',
  'purity',
  'solutions',
  'instrumental',
  'pk',
  'kinetics',
  'formulation',
  'galenic',
  'biochemistry',
]);

export default function App() {
  // Start directly on the structured HomeHub once authenticated
  const [activeView, setActiveView] = useState<WorkspaceViewId>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Firebase Auth & Google Workspace OAuth state (tokens remain strictly in memory)
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isAuthorizingWorkspace, setIsAuthorizingWorkspace] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);

  // Simulation module states (isolated per user)
  const [customDrugs, setCustomDrugs] = useState<DrugAssaySpec[]>(() =>
    loadSavedCustomDrugs()
  );
  const [customCompounds, setCustomCompounds] = useState<CustomCompoundsStore>(() =>
    loadCustomCompoundsStore()
  );
  const [selectedPurityDrugId, setSelectedPurityDrugId] = useState<string>('aspirin');
  const [assayInput, setAssayInput] = useState<PurityAssayInput>({
    sampleWeighedMg: 500,
    titrantConcMolL: 0.1,
    equivalenceVolMl: 27.6,
    dilutionFactor: 1,
    stoichRatio: 1,
  });

  const [titrationParams, setTitrationParams] = useState<TitrationParams>({
    moleculeId: 'aspirin',
    analyteConc: 0.1,
    analyteVol: 20,
    titrantConc: 0.1,
    titrantVolAdded: 10,
    maxTitrantVol: 40,
    temperatureC: 25,
    indicatorId: 'phenolphthalein',
  });

  const [pkParams, setPkParams] = useState<PkParams>(() => {
    const preset = PK_DRUG_PRESETS[2];
    return {
      drugId: preset.id,
      route: preset.route,
      doseMg: preset.doseMg,
      multiDose: true,
      intervalH: preset.intervalH,
      durationH: 48,
      bioavailability: preset.bioavailability,
      ka: preset.ka,
      vd: preset.vd,
      clearance: preset.clearance,
      renalFunctionPct: 100,
      cme: preset.cme,
      cmt: preset.cmt,
    };
  });

  const [kineticsParams, setKineticsParams] = useState<KineticsParams>({
    presetId: 'aspirin_solution',
    order: 1,
    temperatureC: 25,
    ph: 2.5,
    c0: 10,
    eaKjMol: 68.5,
    horizonDays: 60,
    specThresholdPct: 90,
  });

  const [formulationMol, setFormulationMol] = useState<FormulationMolecule>({
    ...FORMULATION_PRESETS[0],
  });
  const [galenicInput, setGalenicInput] = useState<GalenicSimInput>(() =>
    createDefaultGalenicInput('cream_he_ketoconazole')
  );
  const [solutionInput, setSolutionInput] = useState<SolutionPrepInput>(() =>
    createDefaultSolutionInput('sol_naoh_01m')
  );
  const [instrumentalInput, setInstrumentalInput] = useState<InstrumentalSimInput>(() =>
    createDefaultInstrumentalInput('hplc_gc')
  );
  const [biochemistryInput, setBiochemistryInput] = useState<BiochemistrySimInput>(() =>
    createDefaultBiochemistryInput('enzymology')
  );

  // Lab notebook & Admin Firestore supervision state
  const [cloudEntries, setCloudEntries] = useState<LabNotebookEntry[]>([]);
  const [adminLocalEntries, setAdminLocalEntries] = useState<LabNotebookEntry[]>([]);
  const [adminExperiments, setAdminExperiments] = useState<AdminExperimentRecord[]>([]);

  const handleAdminTempUpdate = useCallback((nextTempC: number) => {
    setTitrationParams((prev) => ({ ...prev, temperatureC: nextTempC }));
    setKineticsParams((prev) => ({ ...prev, temperatureC: nextTempC }));
  }, []);

  const handleAdminActivated = useCallback((openPanelImmediately: boolean) => {
    setActiveView(openPanelImmediately ? 'admin' : 'home');
    if (openPanelImmediately) {
      setSaveNotice('Session Administrateur activée : console de contrôle déverrouillée.');
    }
  }, []);

  const adminControl = useAdminControl({
    onTemperatureChanged: handleAdminTempUpdate,
    onAdminSessionActivated: handleAdminActivated,
  });

  const {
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
  } = adminControl;

  const isFirebaseAdmin = Boolean(
    user && user.email === ADMIN_OWNER_EMAIL && user.emailVerified
  );

  // Firebase auth lifecycle
  useEffect(() => {
    if (firebaseInitError) {
      setAuthReady(true);
      return;
    }
    const unsub = initAuth(
      (signedUser, token) => {
        setUser(signedUser);
        if (token) setAccessToken(token);
        setAuthReady(true);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setCloudEntries([]);
        setAdminExperiments([]);
        setAuthReady(true);
      }
    );
    return () => unsub();
  }, []);

  // User notebook real-time subscription
  useEffect(() => {
    if (!authReady || !user) return;
    const unsub = subscribeUserExperiments(
      user.uid,
      (entries) => setCloudEntries(entries),
      (err) => setFirestoreError(err)
    );
    return () => unsub();
  }, [authReady, user]);

  // Admin global supervision subscription
  useEffect(() => {
    if (!authReady || !isAdminActive || !isFirebaseAdmin) {
      setAdminExperiments([]);
      return;
    }
    const unsub = subscribeAllExperimentsForAdmin(
      (records) => setAdminExperiments(records),
      (err) => setFirestoreError(err)
    );
    return () => unsub();
  }, [authReady, isAdminActive, isFirebaseAdmin]);

  const userStorageScope = user?.uid ?? (isAdminActive ? 'admin' : undefined);

  // Reload isolated per-user custom compounds when user switches
  useEffect(() => {
    setCustomDrugs(loadSavedCustomDrugs(userStorageScope));
    setCustomCompounds(loadCustomCompoundsStore(userStorageScope));
  }, [userStorageScope]);

  // Lock active module immediately if Admin disables it
  useEffect(() => {
    if (isAdminActive) return;
    if (activeView === 'admin') {
      setActiveView('home');
      return;
    }
    if (
      activeView !== 'home' &&
      activeView !== 'sheets' &&
      activeView !== 'notebook' &&
      !appConfig.enabledModules[activeView]
    ) {
      setActiveView('home');
    }
  }, [isAdminActive, activeView, appConfig.enabledModules]);

  useEffect(() => {
    if (!userStorageScope) return;
    saveCustomDrugs(customDrugs, userStorageScope);
  }, [customDrugs, userStorageScope]);

  useEffect(() => {
    if (!userStorageScope) return;
    saveCustomCompoundsStore(customCompounds, userStorageScope);
  }, [customCompounds, userStorageScope]);

  useEffect(() => {
    if (!saveNotice) return;
    const timer = window.setTimeout(() => setSaveNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [saveNotice]);

  if (firestoreError) {
    throw firestoreError;
  }

  const customTitrationMolecules = useMemo(
    () => customDrugs.map(drugAssayToTitrationMolecule),
    [customDrugs]
  );

  const titrationSim = useMemo(
    () => computeTitrationCurve(titrationParams, customTitrationMolecules),
    [titrationParams, customTitrationMolecules]
  );

  const visibleEntries = user ? cloudEntries : adminLocalEntries;
  const canSaveRun = SIMULATION_VIEWS.has(activeView);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      const res = await googleSignIn();
      setUser(res.user);
      if (res.accessToken) setAccessToken(res.accessToken);
      setActiveView('home');
      void refreshAppConfig();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Échec de connexion Google.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLockAdminOnly = async () => {
    await clearAdminSession();
    setAdminExperiments([]);
    setActiveView('home');
    if (!user) {
      setAdminLocalEntries([]);
      return;
    }
    setSaveNotice('Session Administrateur verrouillée.');
  };

  const handleAuthorizeWorkspace = async () => {
    setIsAuthorizingWorkspace(true);
    try {
      const res = await authorizeGoogleWorkspace();
      setUser(res.user);
      setAccessToken(res.accessToken);
      setSaveNotice('Accès Google Drive & Sheets autorisé.');
    } finally {
      setIsAuthorizingWorkspace(false);
    }
  };

  const handleLogout = async () => {
    await clearAdminSession();
    setAdminExperiments([]);
    if (user) {
      await logout();
      setUser(null);
      setAccessToken(null);
      setCloudEntries([]);
    }
    setAdminLocalEntries([]);
    setSearchQuery('');
    setActiveView('home');
  };

  const handleTokenExpired = () => {
    clearAccessToken();
    setAccessToken(null);
  };

  const handleAddCustomDrug = (drug: DrugAssaySpec) => {
    if (!appConfig.allowCustomDrugs && !isAdminActive) return;
    setCustomDrugs((prev) => [drug, ...prev]);
    setSelectedPurityDrugId(drug.id);
    setSaveNotice(
      `Médicament « ${drug.specialtyName} » (${drug.activeIngredient}) ajouté pour le dosage.`
    );
  };

  const handleDeleteCustomDrug = (drugId: string) => {
    setCustomDrugs((prev) => prev.filter((d) => d.id !== drugId));
    if (selectedPurityDrugId === drugId) {
      setSelectedPurityDrugId(PRESET_DRUG_ASSAYS[0].id);
    }
    if (titrationParams.moleculeId === drugId) {
      setTitrationParams((prev) => ({ ...prev, moleculeId: 'aspirin', titrantVolAdded: 0 }));
    }
  };

  const handleLaunchTitrationForDrug = (drug: DrugAssaySpec) => {
    setTitrationParams((prev) => ({
      ...prev,
      moleculeId: drug.id,
      titrantVolAdded: 0,
      titrantConc: Math.min(0.25, Math.max(0.05, Number(assayInput.titrantConcMolL.toFixed(2)))),
    }));
    setActiveView('titration');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const allowCustomCompounds = appConfig.allowCustomDrugs || isAdminActive;

  const addCustomCompound = useCallback(
    <K extends keyof CustomCompoundsStore>(
      bucket: K,
      item: CustomCompoundsStore[K][number],
      label: string
    ) => {
      if (!allowCustomCompounds) return;
      setCustomCompounds((prev) => ({
        ...prev,
        [bucket]: [item, ...prev[bucket]],
      }));
      setSaveNotice(`Composé « ${label} » ajouté pour la simulation.`);
    },
    [allowCustomCompounds]
  );

  const deleteCustomCompound = useCallback(
    <K extends keyof CustomCompoundsStore>(bucket: K, id: string) => {
      setCustomCompounds((prev) => ({
        ...prev,
        [bucket]: prev[bucket].filter((entry) => entry.id !== id),
      }));
    },
    []
  );

  const handleSaveRun = async () => {
    if (!canSaveRun) {
      setSaveNotice('Ouvrez d’abord un module de simulation pour enregistrer un essai.');
      return;
    }
    const entry = buildNotebookEntryFromState({
      activeView,
      galenicInput,
      solutionInput,
      instrumentalInput,
      biochemistryInput,
      customDrugs,
      customCompounds,
      selectedPurityDrugId,
      assayInput,
      pkParams,
      kineticsParams,
      formulationMol,
      titrationParams,
      customTitrationMolecules,
      titrationSim,
    });
    if (!user) {
      setAdminLocalEntries((prev) => [entry, ...prev]);
      setSaveNotice(`Essai « ${entry.title} » enregistré dans le cahier de session Admin.`);
      return;
    }
    try {
      await saveExperimentToFirestore(user.uid, entry);
      setSaveNotice(`Essai « ${entry.title} » enregistré dans Firestore.`);
    } catch (err) {
      setFirestoreError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!user) {
      setAdminLocalEntries((prev) => prev.filter((e) => e.id !== id));
      return;
    }
    try {
      await deleteExperimentFromFirestore(id);
    } catch (err) {
      setFirestoreError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteAnyFirestoreExperiment = async (id: string) => {
    if (!user || !isFirebaseAdmin) return;
    try {
      await deleteExperimentFromFirestore(id);
      setSaveNotice('Essai supprimé de Firestore par l’Administrateur.');
    } catch (err) {
      setFirestoreError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleImportEntries = async (imported: LabNotebookEntry[]) => {
    if (!user) {
      setAdminLocalEntries((prev) => [...imported, ...prev]);
      return;
    }
    try {
      for (const item of imported) {
        await saveExperimentToFirestore(user.uid, item);
      }
    } catch (err) {
      setFirestoreError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleExportCsv = () => {
    if (!appConfig.allowExports && !isAdminActive) return;
    const csv = formatNotebookCsv(visibleEntries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pharmachimie_cahier_essais.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSelectView = (view: WorkspaceViewId) => {
    if (view === 'admin') {
      if (!isAdminActive) {
        openAdminUnlock();
        return;
      }
      setActiveView('admin');
      return;
    }
    if (
      view !== 'home' &&
      view !== 'sheets' &&
      view !== 'notebook' &&
      !appConfig.enabledModules[view] &&
      !isAdminActive
    ) {
      setSaveNotice('Ce module est actuellement verrouillé par l’Administrateur.');
      return;
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchSimulationFromHome = (
    targetView: keyof AppControlConfig['enabledModules'],
    presetHint?: HomePresetHint
  ) => {
    if (presetHint === 'biochem_ampholyte') {
      setTitrationParams((prev) => ({
        ...prev,
        moleculeId: 'amoxicillin',
        temperatureC: 37,
        titrantVolAdded: 10,
      }));
    } else if (typeof presetHint === 'object' && 'biochemTopic' in presetHint) {
      setBiochemistryInput((prev) => ({
        ...prev,
        topic: presetHint.biochemTopic,
      }));
    } else if (typeof presetHint === 'object' && 'instrumentalTopic' in presetHint) {
      setInstrumentalInput((prev) => ({
        ...prev,
        topic: presetHint.instrumentalTopic,
        spectro: presetHint.spectroSubMode
          ? { ...prev.spectro, subMode: presetHint.spectroSubMode }
          : prev.spectro,
      }));
    } else if (typeof presetHint === 'string' && targetView === 'galenic') {
      const matched = GALENIC_PRESETS.find((p) => p.category === presetHint);
      if (matched) {
        setGalenicInput(createDefaultGalenicInput(matched.id));
      }
    }
    handleSelectView(targetView);
  };

  const handleApplyPreparedTitrant = (concMolL: number, solutionName: string) => {
    setAssayInput((prev) => ({ ...prev, titrantConcMolL: concMolL }));
    setTitrationParams((prev) => ({
      ...prev,
      titrantConc: Math.min(0.5, Math.max(0.01, concMolL)),
    }));
    setSaveNotice(
      `Titrant ${concMolL.toFixed(3)} mol/L (${solutionName}) appliqué au module Dosage & Pureté.`
    );
    handleSelectView('purity');
  };

  if (firebaseInitError) {
    return (
      <div className="min-h-screen bg-[#060908] text-[#F1F7F4] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-[#111C18] border border-[#1F322B] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#16B384]/20 border border-[#16B384]/40 text-[#2DD4BF] flex items-center justify-center shrink-0">
              <FlaskConical className="w-5 h-5" aria-hidden={true} />
            </div>
            <div>
              <h1 className="text-base font-display font-bold text-[#F1F7F4]">
                Configuration Firebase requise
              </h1>
              <p className="text-xs text-[#8FA89F]">PharmaChimie Studio</p>
            </div>
          </div>
          <p className="text-xs text-[#B8CCC4] leading-relaxed">{firebaseInitError}</p>
          <p className="text-[11px] text-[#8FA89F] leading-relaxed">
            Pour un déploiement GitHub Pages, renseignez vos secrets{' '}
            <code className="font-mono text-[#2DD4BF]">VITE_FIREBASE_API_KEY</code>,{' '}
            <code className="font-mono text-[#2DD4BF]">VITE_FIREBASE_AUTH_DOMAIN</code>,{' '}
            <code className="font-mono text-[#2DD4BF]">VITE_FIREBASE_PROJECT_ID</code>,{' '}
            <code className="font-mono text-[#2DD4BF]">VITE_FIREBASE_APP_ID</code> et{' '}
            <code className="font-mono text-[#2DD4BF]">VITE_FIREBASE_FIRESTORE_DATABASE_ID</code>{' '}
            dans les paramètres GitHub Secrets du dépôt, puis relancez le workflow.
          </p>
        </div>
      </div>
    );
  }

  // Strict Auth Loading Gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#060908] text-[#F1F7F4] flex flex-col items-center justify-center gap-3 p-6">
        <div className="w-10 h-10 rounded-xl bg-[#16B384]/20 border border-[#16B384]/40 text-[#2DD4BF] flex items-center justify-center animate-pulse">
          <FlaskConical className="w-5 h-5" aria-hidden={true} />
        </div>
        <p className="text-xs font-mono text-[#8FA89F]">Vérification de la session sécurisée...</p>
      </div>
    );
  }

  // Strict Authentication Gate: Zero unauthenticated access to the interior
  if (!user && !isAdminActive) {
    return (
      <LoginPage
        onGoogleLogin={handleLogin}
        onAdminLoginSuccess={(session) => handleAdminLoginSuccess(session, false)}
        isLoggingIn={isLoggingIn}
        errorMessage={loginError}
      />
    );
  }

  return (
    <ChartPaletteProvider userScope={userStorageScope}>
      <div id="top" className="min-h-screen flex bg-[#070D0B] text-[#F1F7F4] relative">
      {/* Dark-Adapted Enlarged 3D Scientific Watermark (Filigrane) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 lg:left-[240px] z-0 overflow-hidden select-none"
      >
        <img
          src={watermarkBgImg}
          alt=""
          className="w-full h-full object-cover object-center invert hue-rotate-180 opacity-[0.16] mix-blend-screen scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070D0B]/55 via-transparent to-[#070D0B]/75" />
      </div>

      <Sidebar
        activeView={activeView}
        onSelectView={handleSelectView}
        entriesCount={visibleEntries.length}
        showSheets={true}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        enabledModules={appConfig.enabledModules}
        isAdminActive={isAdminActive}
        onOpenAdminUnlock={openAdminUnlock}
      />

      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <TopBar
          activeView={activeView}
          onSelectView={handleSelectView}
          onSaveRun={() => void handleSaveRun()}
          canSaveRun={canSaveRun}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          user={user}
          isAdminActive={isAdminActive}
          enabledModules={appConfig.enabledModules}
          onLogout={handleLogout}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col">
          {appConfig.maintenanceBanner && (
            <div
              role="note"
              data-testid="lab-announcement-banner"
              className="mb-6 px-4 py-3 bg-[#10231D] border border-[#235C48] text-[#F1F7F4] text-xs font-medium rounded-2xl flex items-center gap-2.5"
            >
              <Megaphone className="w-4 h-4 text-[#2DD4BF] shrink-0" aria-hidden={true} />
              <span>{appConfig.maintenanceBanner}</span>
            </div>
          )}

          {saveNotice && (
            <div
              role="status"
              aria-live="polite"
              className="mb-6 px-4 py-2.5 bg-[#132A22] border border-[#235C48] text-[#F1F7F4] text-xs font-medium rounded-xl flex items-center justify-between"
            >
              <span>
                <span className="text-[#2DD4BF] mr-1.5">●</span>
                {saveNotice}
              </span>
              <button
                type="button"
                onClick={() => setSaveNotice(null)}
                className="text-[#2DD4BF] hover:text-white ml-4 cursor-pointer"
              >
                Fermer
              </button>
            </div>
          )}

          <div className="space-y-6">
            {activeView === 'home' && (
              <HomeHub
                enabledModules={appConfig.enabledModules}
                isAdminActive={isAdminActive}
                onLaunchSimulation={handleLaunchSimulationFromHome}
              />
            )}

            {activeView === 'admin' && isAdminActive && (
              <AdminControlPanel
                config={appConfig}
                auditLog={adminAuditLog}
                adminExpiresAt={adminSession?.expiresAt ?? null}
                isSavingConfig={isSavingAdminConfig}
                onUpdateConfig={updateConfig}
                onRefreshAudit={refreshAudit}
                onLockAdminSession={handleLockAdminOnly}
                user={user}
                isFirebaseAdmin={isFirebaseAdmin}
                adminExperiments={adminExperiments}
                onDeleteAnyExperiment={handleDeleteAnyFirestoreExperiment}
                onConnectGoogleAdmin={handleLogin}
              />
            )}

            {activeView === 'titration' && (
              <TitrationModule
                params={titrationParams}
                onChange={setTitrationParams}
                customMolecules={customTitrationMolecules}
                onOpenAddDrug={() => handleSelectView('purity')}
                onAddCustomDrug={handleAddCustomDrug}
                allowCustomCompounds={allowCustomCompounds}
              />
            )}

            {activeView === 'galenic' && (
              <GalenicCompoundingModule
                input={galenicInput}
                onChange={setGalenicInput}
                customPresets={customCompounds.galenic}
                allowCustomCompounds={allowCustomCompounds}
                onAddCustomPreset={(preset) =>
                  addCustomCompound('galenic', preset, preset.name)
                }
                onDeleteCustomPreset={(id) => deleteCustomCompound('galenic', id)}
              />
            )}

            {activeView === 'solutions' && (
              <SolutionPrepModule
                input={solutionInput}
                onChange={setSolutionInput}
                onApplyTitrantToDosage={handleApplyPreparedTitrant}
                customPresets={customCompounds.solutions}
                allowCustomCompounds={allowCustomCompounds}
                onAddCustomPreset={(preset) =>
                  addCustomCompound('solutions', preset, preset.name)
                }
                onDeleteCustomPreset={(id) => deleteCustomCompound('solutions', id)}
              />
            )}

            {activeView === 'instrumental' && (
              <InstrumentalAnalysisModule
                input={instrumentalInput}
                onChange={setInstrumentalInput}
                customHplc={customCompounds.instrHplc}
                customTlc={customCompounds.instrTlc}
                customIons={customCompounds.instrIons}
                customCalib={customCompounds.instrCalib}
                customCe={customCompounds.instrCe}
                customUv={customCompounds.instrUv}
                customFtir={customCompounds.instrFtir}
                allowCustomCompounds={allowCustomCompounds}
                onAddHplc={(p) => addCustomCompound('instrHplc', p, p.label)}
                onDeleteHplc={(id) => deleteCustomCompound('instrHplc', id)}
                onAddTlc={(p) => addCustomCompound('instrTlc', p, p.label)}
                onDeleteTlc={(id) => deleteCustomCompound('instrTlc', id)}
                onAddIon={(p) => addCustomCompound('instrIons', p, p.name)}
                onDeleteIon={(id) => deleteCustomCompound('instrIons', id)}
                onAddCalib={(p) => addCustomCompound('instrCalib', p, p.label)}
                onDeleteCalib={(id) => deleteCustomCompound('instrCalib', id)}
                onAddCe={(p) => addCustomCompound('instrCe', p, p.label)}
                onDeleteCe={(id) => deleteCustomCompound('instrCe', id)}
                onAddUv={(p) => addCustomCompound('instrUv', p, p.label)}
                onDeleteUv={(id) => deleteCustomCompound('instrUv', id)}
                onAddFtir={(p) => addCustomCompound('instrFtir', p, p.label)}
                onDeleteFtir={(id) => deleteCustomCompound('instrFtir', id)}
              />
            )}

            {activeView === 'biochemistry' && (
              <BiochemistryModule
                input={biochemistryInput}
                onChange={setBiochemistryInput}
                customEnzymes={customCompounds.biochemEnzymes}
                customAminoAcids={customCompounds.biochemAminoAcids}
                customCarbs={customCompounds.biochemCarbs}
                customPathways={customCompounds.biochemPathways}
                customNucleic={customCompounds.biochemNucleic}
                allowCustomCompounds={allowCustomCompounds}
                onAddEnzyme={(p) => addCustomCompound('biochemEnzymes', p, p.name)}
                onDeleteEnzyme={(id) => deleteCustomCompound('biochemEnzymes', id)}
                onAddAminoAcid={(p) => addCustomCompound('biochemAminoAcids', p, p.name)}
                onDeleteAminoAcid={(id) => deleteCustomCompound('biochemAminoAcids', id)}
                onAddCarb={(p) => addCustomCompound('biochemCarbs', p, p.name)}
                onDeleteCarb={(id) => deleteCustomCompound('biochemCarbs', id)}
                onAddPathway={(p) => addCustomCompound('biochemPathways', p, p.name)}
                onDeletePathway={(id) => deleteCustomCompound('biochemPathways', id)}
                onAddNucleic={(p) => addCustomCompound('biochemNucleic', p, p.name)}
                onDeleteNucleic={(id) => deleteCustomCompound('biochemNucleic', id)}
              />
            )}

            {activeView === 'purity' && (
              <PurityAssayModule
                customDrugs={customDrugs}
                selectedDrugId={selectedPurityDrugId}
                assayInput={assayInput}
                titrationVeqMl={titrationSim.equivalenceVol}
                titrationTitrantConc={titrationParams.titrantConc}
                onSelectDrug={setSelectedPurityDrugId}
                onAddCustomDrug={handleAddCustomDrug}
                onDeleteCustomDrug={handleDeleteCustomDrug}
                onChangeAssayInput={setAssayInput}
                onLaunchTitrationForDrug={handleLaunchTitrationForDrug}
                allowCustomDrugs={allowCustomCompounds}
              />
            )}

            {activeView === 'pk' && (
              <PkModule
                params={pkParams}
                onChange={setPkParams}
                customPresets={customCompounds.pk}
                allowCustomCompounds={allowCustomCompounds}
                onAddCustomPreset={(preset) =>
                  addCustomCompound('pk', preset, preset.name)
                }
                onDeleteCustomPreset={(id) => deleteCustomCompound('pk', id)}
              />
            )}

            {activeView === 'kinetics' && (
              <KineticsModule
                params={kineticsParams}
                onChange={setKineticsParams}
                customPresets={customCompounds.kinetics}
                allowCustomCompounds={allowCustomCompounds}
                onAddCustomPreset={(preset) =>
                  addCustomCompound('kinetics', preset, preset.name)
                }
                onDeleteCustomPreset={(id) => deleteCustomCompound('kinetics', id)}
              />
            )}

            {activeView === 'formulation' && (
              <FormulationModule
                molecule={formulationMol}
                onChange={setFormulationMol}
                customMolecules={customCompounds.formulation}
                allowCustomCompounds={allowCustomCompounds}
                onAddCustomMolecule={(mol) =>
                  addCustomCompound('formulation', mol, mol.name)
                }
                onDeleteCustomMolecule={(id) => deleteCustomCompound('formulation', id)}
              />
            )}

            {activeView === 'sheets' && (
              <GoogleSheetsPanel
                user={user}
                accessToken={accessToken}
                onReconnectGoogle={handleAuthorizeWorkspace}
                isReconnecting={isAuthorizingWorkspace}
                onTokenExpired={handleTokenExpired}
                entries={visibleEntries}
                onImportEntries={handleImportEntries}
                allowExports={appConfig.allowExports || isAdminActive}
              />
            )}

            {activeView === 'notebook' && (
              <LabNotebookTray
                entries={visibleEntries}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onDeleteEntry={(id) => void handleDeleteEntry(id)}
                onExportCsv={handleExportCsv}
                onSelectModule={(mod: SimulationModuleId) => handleSelectView(mod)}
                allowExports={appConfig.allowExports || isAdminActive}
              />
            )}
          </div>
        </main>

        <footer className="border-t border-[#1B2B25] bg-[#0C1512]/90 backdrop-blur-xs mt-auto pb-24 lg:pb-0">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6E877E]">
            <span>Copyright © 2026 PharmaChimie Studio · Modèles physico-chimiques ICH / BCS / ADME</span>
            <span className="font-mono">T = {appConfig.defaultTemperatureC} °C réf. · pKw corrigé en température</span>
          </div>
        </footer>
      </div>

      <AdminUnlockModal
        open={adminUnlockOpen}
        unlockMode={unlockMode}
        unlockCode={unlockCode}
        unlockSubmitting={unlockSubmitting}
        unlockError={unlockError}
        onChangeCode={setUnlockCode}
        onSubmit={(e) => void submitAdminUnlock(e)}
        onClose={() => setAdminUnlockOpen(false)}
      />

      <ChartPaletteModal />
    </div>
    </ChartPaletteProvider>
  );
}

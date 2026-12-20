import { useState, useCallback } from 'react';
import type { AppRoute, MethodId } from './types/math';
import { ProgressProvider } from './store/useProgressStore';
import { Layout } from './components/Layout';
import { AchievementToast } from './components/AchievementToast';
import { QuickCheatSheetModal } from './components/QuickCheatSheetModal';
import { DashboardPage } from './pages/DashboardPage';
import { LabPage } from './pages/LabPage';
import { DojoPage } from './pages/DojoPage';
import { GamesPage } from './pages/GamesPage';
import { EverydayPage } from './pages/EverydayPage';
import { ProgressPage } from './pages/ProgressPage';

function NumeraApp() {
  const [activeRoute, setActiveRoute] = useState<AppRoute>('dashboard');
  const [selectedLabMethod, setSelectedLabMethod] = useState<MethodId | null>('mul-japanese-lines');
  const [selectedDojoMethod, setSelectedDojoMethod] = useState<MethodId | null>(null);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);

  const handleNavigate = useCallback((route: AppRoute) => {
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenMethodInLab = useCallback((methodId: MethodId) => {
    setSelectedLabMethod(methodId);
    setActiveRoute('lab');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handlePracticeInDojo = useCallback((methodId: MethodId) => {
    setSelectedDojoMethod(methodId);
    setActiveRoute('dojo');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <Layout
      activeRoute={activeRoute}
      onNavigate={handleNavigate}
      onOpenCheatSheet={() => setCheatSheetOpen(true)}
    >
      {activeRoute === 'dashboard' && (
        <DashboardPage
          onNavigate={handleNavigate}
          onOpenMethod={handleOpenMethodInLab}
          onOpenDojoMethod={handlePracticeInDojo}
        />
      )}
      {activeRoute === 'lab' && (
        <LabPage
          selectedMethodId={selectedLabMethod}
          onSelectMethod={setSelectedLabMethod}
          onPracticeInDojo={handlePracticeInDojo}
        />
      )}
      {activeRoute === 'dojo' && (
        <DojoPage
          initialMethodId={selectedDojoMethod}
          onOpenInLab={handleOpenMethodInLab}
        />
      )}
      {activeRoute === 'games' && (
        <GamesPage onOpenInLab={handleOpenMethodInLab} />
      )}
      {activeRoute === 'everyday' && (
        <EverydayPage onOpenInLab={handleOpenMethodInLab} />
      )}
      {activeRoute === 'progress' && (
        <ProgressPage
          onOpenMethod={handleOpenMethodInLab}
          onPracticeMethod={handlePracticeInDojo}
        />
      )}

      <AchievementToast />
      <QuickCheatSheetModal
        isOpen={cheatSheetOpen}
        onClose={() => setCheatSheetOpen(false)}
        onSelectMethod={(methodId) => {
          setCheatSheetOpen(false);
          handleOpenMethodInLab(methodId);
        }}
      />
    </Layout>
  );
}

export default function App() {
  return (
    <ProgressProvider>
      <NumeraApp />
    </ProgressProvider>
  );
}

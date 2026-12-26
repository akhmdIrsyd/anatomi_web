import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AtlasSummary, Region } from './types/anatomy';
import { apiRequest } from './lib/api';
import { AuthScreen } from './components/AuthScreen';
import { ActiveTab, Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HelpModal } from './components/HelpModal';
import { AtlasView } from './pages/AtlasView';
import { StudioView } from './pages/StudioView';
import { PracticumView } from './pages/PracticumView';
import { ProgressView } from './pages/ProgressView';
import { LecturerView } from './pages/LecturerView';
import { preloadRealSkeleton } from './components/three/SkeletonScene';

const AuthenticatedApp: React.FC = () => {
  const { user, isOnline, isOfflineGuest, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('atlas');
  const [regions, setRegions] = useState<Region[]>([]);
  const [summary, setSummary] = useState<AtlasSummary>({
    regionCount: 6,
    totalEntriesDisplay: 199,
    interactiveStructureCount: 0,
  });
  const [loadingAtlas, setLoadingAtlas] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [jumpStructureSlug, setJumpStructureSlug] = useState<string | null>(null);

  const loadAtlas = useCallback(async () => {
    try {
      const res = await apiRequest<{ regions: Region[]; summary: AtlasSummary }>('/atlas/regions');
      setRegions(res.regions);
      setSummary(res.summary);
    } finally {
      setLoadingAtlas(false);
    }
  }, []);

  useEffect(() => {
    void loadAtlas();
  }, [loadAtlas]);

  const hideProgress = isOfflineGuest || !isOnline || user?.role === 'GUEST';

  useEffect(() => {
    if (hideProgress && activeTab === 'progress') {
      setActiveTab('atlas');
    }
  }, [hideProgress, activeTab]);

  if (!user) return null;

  const isSplitView = activeTab === 'atlas' || activeTab === 'studio';

  return (
    <div
      className={`flex min-h-screen flex-col bg-ivory-100 ${
        isSplitView ? 'lg:h-screen lg:overflow-hidden' : ''
      }`}
    >
      <Navbar
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenHelp={() => setHelpOpen(true)}
        onLogout={logout}
      />

      {loadingAtlas ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-botanical-800 border-t-transparent" />
            <p className="text-sm font-medium text-botanical-900">Memuat Atlas Anatomi 3D...</p>
          </div>
        </div>
      ) : (
        <main className={`flex flex-1 flex-col ${isSplitView ? 'lg:min-h-0 lg:overflow-hidden' : ''}`}>
          {activeTab === 'atlas' && (
            <AtlasView
              regions={regions}
              summary={summary}
              onRefreshAtlas={loadAtlas}
              initialStructureSlug={jumpStructureSlug}
              onClearInitialStructure={() => setJumpStructureSlug(null)}
            />
          )}
          {activeTab === 'studio' && (
            <StudioView regions={regions} onRefreshAtlas={loadAtlas} />
          )}
          {activeTab === 'practicum' && <PracticumView regions={regions} />}
          {activeTab === 'progress' &&
            !hideProgress &&
            user.role !== 'LECTURER' &&
            user.role !== 'ADMIN' && (
              <ProgressView
                onOpenStructureInAtlas={(slug) => {
                  setJumpStructureSlug(slug);
                  setActiveTab('atlas');
                }}
              />
            )}
          {activeTab === 'lecturer' && (user.role === 'LECTURER' || user.role === 'ADMIN') && (
            <LecturerView regions={regions} onRefreshAtlas={loadAtlas} />
          )}
        </main>
      )}

      <MobileBottomNav user={user} activeTab={activeTab} onTabChange={setActiveTab} />
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
};

const RootRouter: React.FC = () => {
  const { user, loading } = useAuth();

  useEffect(() => {
    void preloadRealSkeleton().catch(() => {});
  }, []);

  if (loading) {
    return (
      <div className="viewport-radial flex min-h-screen items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-cyanGlow-400 border-t-transparent" />
          <p className="font-serif text-lg tracking-wider text-white/90">ANATOMICA 3D</p>
        </div>
      </div>
    );
  }

  return user ? <AuthenticatedApp /> : <AuthScreen />;
};

export default function App() {
  return (
    <AuthProvider>
      <RootRouter />
    </AuthProvider>
  );
}

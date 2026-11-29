import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav } from './components/BottomNav';
import { History } from './features/history/History';
import { Library } from './features/library/Library';
import { Onboarding } from './features/onboarding/Onboarding';
import { Welcome } from './features/onboarding/Welcome';
import { ProgramScreen } from './features/program/ProgramScreen';
import { Presets } from './features/program/Presets';
import { Proposal } from './features/program/Proposal';
import { Progress } from './features/progress/Progress';
import { Settings } from './features/settings/Settings';
import { Today } from './features/today/Today';
import { FinishScreen } from './features/workout/FinishScreen';
import { WorkoutScreen } from './features/workout/WorkoutScreen';
import { useApp } from './store/app';

const NAV_ROUTES = ['/today', '/program', '/history', '/progress'];

function Shell() {
  const { pathname } = useLocation();
  const profile = useApp((s) => s.profile);
  const showNav = !!profile && NAV_ROUTES.some((r) => pathname === r || pathname.startsWith(r + '/'));
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to={profile ? '/today' : '/welcome'} replace />} />
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/proposal" element={<Proposal />} />
        <Route path="/presets" element={<Presets />} />
        <Route path="/today" element={<Today />} />
        <Route path="/workout" element={<WorkoutScreen />} />
        <Route path="/workout/finish" element={<FinishScreen />} />
        <Route path="/program" element={<ProgramScreen />} />
        <Route path="/library" element={<Library />} />
        <Route path="/history" element={<History />} />
        <Route path="/history/:id" element={<History />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {showNav && <BottomNav />}
    </>
  );
}

export function App() {
  const { status, error, init } = useApp();
  useEffect(() => {
    void init();
  }, [init]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-[calc(100dvh-env(safe-area-inset-top,0px))] flex-col items-center justify-center gap-3 text-muted" role="status">
        <span className="h-10 w-10 animate-spin rounded-full border-4 border-raised border-t-accent" />
        Nalagam tvoje treninge …
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className="gutter mx-auto flex min-h-[calc(100dvh-env(safe-area-inset-top,0px))] max-w-md flex-col justify-center gap-3">
        <h1 className="heading text-3xl">Podatkov ni bilo mogoče naložiti</h1>
        <p className="text-muted">Preveri internetno povezavo in odpri stran znova.</p>
        <p className="text-xs text-muted">{error}</p>
        <button type="button" className="btn-primary" onClick={() => void init()}>
          Poskusi znova
        </button>
      </div>
    );
  }
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  );
}

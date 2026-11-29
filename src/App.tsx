import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { Workspace } from './pages/Workspace';
import { AmbientFactTicker } from './components/AmbientFactTicker';
import { AnimatedBackground } from './components/AnimatedBackground';
import { DiagnosticsDrawer } from './components/DiagnosticsDrawer';
import { RemoteConfigModal } from './components/RemoteConfigModal';
import { Footer } from './components/Footer';
import { checkChromeNanoAvailability, getHybridConfig, type NanoCapabilities } from './services/ai/hybridEngine';
import { initAuthListener, signInWithGoogle, signOutCurrentUser, type UserProfile } from './services/auth';

export function App() {
  const [user, setUser] = useState<UserProfile>({
    uid: 'guest-local-researcher',
    isAnonymous: true,
    displayName: 'Guest Researcher',
    email: null,
    photoURL: null,
  });

  const [nanoState, setNanoState] = useState<NanoCapabilities>({
    available: false,
    status: 'checking',
    details: 'Detecting Chrome Built-in AI...',
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSpecsOpen, setIsSpecsOpen] = useState(false);
  const [isRemoteConfigOpen, setIsRemoteConfigOpen] = useState(false);
  const [config] = useState(getHybridConfig());

  // Session Hybrid Workload counters
  const [onDeviceCount, setOnDeviceCount] = useState(0);
  const [cloudCount, setCloudCount] = useState(0);

  // Initialize frictionless auth
  useEffect(() => {
    const unsubscribe = initAuthListener((activeUser) => {
      setUser(activeUser);
    });
    return unsubscribe;
  }, []);

  const performDiagnostics = async () => {
    setIsRefreshing(true);
    try {
      const caps = await checkChromeNanoAvailability();
      setNanoState(caps);
    } catch {
      setNanoState({
        available: false,
        status: 'unavailable',
        details: 'Failed to query local AI execution provider.',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    performDiagnostics();
  }, []);

  const scrollToWorkbench = () => {
    const el = document.getElementById('workbench');
    if (el) {
      const topOffset = el.getBoundingClientRect().top + window.pageYOffset - 90;
      window.scrollTo({ top: topOffset, behavior: 'smooth' });
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      const upgraded = await signInWithGoogle();
      setUser(upgraded);
    } catch (err) {
      console.warn('[Auth] Google sign in notice:', err);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutCurrentUser();
    } catch (err) {
      console.warn('[Auth] Sign out notice:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#030014] text-white selection:bg-[#8C45FF] selection:text-white relative overflow-x-hidden font-sans">
      
      {/* Live Animated Neural Mesh & Aurora Background */}
      <AnimatedBackground />

      {/* Floating Capsule Navbar */}
      <Navbar
        onScrollToWorkbench={scrollToWorkbench}
        onOpenSpecs={() => setIsSpecsOpen(true)}
        isNanoReady={nanoState.available}
        user={user}
        onGoogleSignIn={handleGoogleSignIn}
      />

      {/* Main Page Container */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 flex flex-col gap-12">
        
        {/* Hero Section with Calligraphic Editorial Headline */}
        <HeroSection
          onExploreWorkbench={scrollToWorkbench}
          onOpenSpecs={() => setIsSpecsOpen(true)}
          isNanoReady={nanoState.available}
        />

        {/* 3-Pane Research Studio (Workspace) */}
        <div id="workbench" className="w-full scroll-mt-28">
          <Workspace
            user={user}
            onGoogleSignIn={handleGoogleSignIn}
            onSignOut={handleSignOut}
            onIncrementOnDevice={() => setOnDeviceCount((c) => c + 1)}
            onIncrementCloud={() => setCloudCount((c) => c + 1)}
            onOpenRemoteConfig={() => setIsRemoteConfigOpen(true)}
            onOpenDiagnostics={() => setIsSpecsOpen(true)}
          />
        </div>

      </div>

      {/* Footer */}
      <Footer />

      {/* Ambient Fact & Privacy Guarantee Ticker */}
      <AmbientFactTicker />

      {/* Detailed Telemetry & Specs Modal */}
      <DiagnosticsDrawer
        isOpen={isSpecsOpen}
        onClose={() => setIsSpecsOpen(false)}
        nanoState={nanoState}
        config={config}
        onRefresh={performDiagnostics}
        isRefreshing={isRefreshing}
      />

      {/* Remote Config Modal */}
      <RemoteConfigModal
        isOpen={isRemoteConfigOpen}
        onClose={() => setIsRemoteConfigOpen(false)}
        onDeviceRunCount={onDeviceCount}
        cloudRunCount={cloudCount}
      />

    </div>
  );
}

export default App;

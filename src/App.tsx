import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { Workspace } from './pages/Workspace';
import { HybridLifecycle } from './components/HybridLifecycle';
import { BenchmarkComparison } from './components/BenchmarkComparison';
import { IndustryUseCases } from './components/IndustryUseCases';
import { BentoFeatures } from './components/BentoFeatures';
import { TechnicalFAQ } from './components/TechnicalFAQ';
import { Footer } from './components/Footer';
import { DiagnosticsDrawer } from './components/DiagnosticsDrawer';
import { RemoteConfigModal } from './components/RemoteConfigModal';
import { AmbientFactTicker } from './components/AmbientFactTicker';
import { AnimatedBackground } from './components/AnimatedBackground';
import { checkChromeNanoAvailability, getHybridConfig, type NanoCapabilities } from './services/ai/hybridEngine';
import { initAuthListener, signInWithGoogle, type UserProfile } from './services/auth';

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
    details: 'Querying local Chrome Gemini Nano hardware acceleration...',
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSpecsOpen, setIsSpecsOpen] = useState(false);
  const [isRemoteConfigOpen, setIsRemoteConfigOpen] = useState(false);
  const [config] = useState(getHybridConfig());

  // Session Hybrid Workload counters
  const [onDeviceCount, setOnDeviceCount] = useState(3);
  const [cloudCount, setCloudCount] = useState(1);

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
      el.scrollIntoView({ behavior: 'smooth' });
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

      {/* Main Page Content */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 flex flex-col gap-12">
        
        {/* Hero Section */}
        <HeroSection
          onExploreWorkbench={scrollToWorkbench}
          onOpenSpecs={() => setIsSpecsOpen(true)}
          isNanoReady={nanoState.available}
        />

        {/* Phase 3 Full 3-Pane Research Studio */}
        <Workspace
          user={user}
          onIncrementOnDevice={() => setOnDeviceCount((c) => c + 1)}
          onIncrementCloud={() => setCloudCount((c) => c + 1)}
          onOpenRemoteConfig={() => setIsRemoteConfigOpen(true)}
        />

        {/* 4-Step End-to-End Hybrid Lifecycle */}
        <HybridLifecycle />

        {/* Rigorous Performance & Cost Benchmark Matrix */}
        <BenchmarkComparison />

        {/* Real-World Industry & Clinical Impact */}
        <IndustryUseCases />

        {/* Bento Grid Architecture Showpiece */}
        <BentoFeatures />

        {/* Judge FAQ & Technical Architecture Deep-Dive */}
        <TechnicalFAQ />

      </div>

      {/* Footer */}
      <Footer />

      {/* Ambient Fun Fact / Hybrid Insight Ticker (Subtle on scroll) */}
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

      {/* Remote Config & Hybrid Analytics Modal */}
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

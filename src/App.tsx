import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { HybridWorkbench } from './pages/HybridWorkbench';
import { BentoFeatures } from './components/BentoFeatures';
import { Footer } from './components/Footer';
import { DiagnosticsDrawer } from './components/DiagnosticsDrawer';
import { checkChromeNanoAvailability, getHybridConfig, type NanoCapabilities } from './services/ai/hybridEngine';

export function App() {
  const [nanoState, setNanoState] = useState<NanoCapabilities>({
    available: false,
    status: 'checking',
    details: 'Querying local Chrome Gemini Nano hardware acceleration...',
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSpecsOpen, setIsSpecsOpen] = useState(false);
  const [config] = useState(getHybridConfig());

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

  return (
    <div className="min-h-screen bg-[#030014] text-white selection:bg-[#8C45FF] selection:text-white relative overflow-x-hidden font-sans">
      
      {/* Background radial spotlight and grid pattern */}
      <div className="fixed inset-0 framer-grid-pattern pointer-events-none opacity-60 z-0" />
      <div className="fixed inset-0 framer-radial-glow pointer-events-none z-0" />

      {/* Floating Capsule Navbar */}
      <Navbar
        onScrollToWorkbench={scrollToWorkbench}
        onOpenSpecs={() => setIsSpecsOpen(true)}
        isNanoReady={nanoState.available}
      />

      {/* Main Page Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 flex flex-col gap-12">
        
        {/* Hero Section */}
        <HeroSection
          onExploreWorkbench={scrollToWorkbench}
          onOpenSpecs={() => setIsSpecsOpen(true)}
          isNanoReady={nanoState.available}
        />

        {/* Live Interactive Workbench Studio */}
        <HybridWorkbench />

        {/* Bento Grid Architecture Showpiece */}
        <BentoFeatures />

      </div>

      {/* Footer */}
      <Footer />

      {/* Detailed Telemetry & Specs Modal */}
      <DiagnosticsDrawer
        isOpen={isSpecsOpen}
        onClose={() => setIsSpecsOpen(false)}
        nanoState={nanoState}
        config={config}
        onRefresh={performDiagnostics}
        isRefreshing={isRefreshing}
      />

    </div>
  );
}

export default App;

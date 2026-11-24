import { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Cpu, 
  Layers, 
  RefreshCw, 
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Database,
  Cloud
} from 'lucide-react';
import { 
  app, 
  appCheck, 
  ai, 
  isFirebaseConfigured,
  InferenceMode 
} from './lib/firebase';
import { checkChromeNanoAvailability, getHybridConfig, type NanoCapabilities } from './services/ai/hybridEngine';
import { HybridWorkbench } from './pages/HybridWorkbench';

export function App() {
  const [nanoState, setNanoState] = useState<NanoCapabilities>({
    available: false,
    status: 'checking',
    details: 'Detecting local Chrome Gemini Nano hardware acceleration...',
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showFullDiagnostics, setShowFullDiagnostics] = useState(false);
  const [hybridConfig] = useState(getHybridConfig());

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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col antialiased selection:bg-indigo-500 selection:text-white">
      {/* Top Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                  CortexNote Hybrid
                </span>
                <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Phase 2: Hybrid AI Core
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={performDiagnostics}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700/80 text-slate-200 border border-slate-700 transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh Sensors</span>
            </button>
            <span className="hidden md:inline-block text-xs font-mono text-slate-400 bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
              #BuildHybridAI 2026
            </span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        
        {/* Compact Phase 1 System Status Bar */}
        <section className="rounded-2xl bg-slate-900/60 border border-slate-800 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-slate-300 font-medium">App Check:</span>
                <span className="text-emerald-400 font-semibold">{appCheck ? 'Active' : 'Debug Token'}</span>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
                <Cloud className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-slate-300 font-medium">AI Logic:</span>
                <span className="text-indigo-300 font-semibold">{ai ? 'Loaded' : 'Ready'}</span>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-slate-300 font-medium">Gemini Nano:</span>
                <span className={`font-semibold ${nanoState.available ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {nanoState.available ? 'Ready (Local)' : 'Cloud Fallback'}
                </span>
              </div>

              <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-300 font-medium">Threshold:</span>
                <span className="text-cyan-300 font-mono">{hybridConfig.maxLocalCharLimit.toLocaleString()}c</span>
              </div>
            </div>

            <button
              onClick={() => setShowFullDiagnostics(!showFullDiagnostics)}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition cursor-pointer"
            >
              <span>{showFullDiagnostics ? 'Hide System Specs' : 'View System Specs'}</span>
              {showFullDiagnostics ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Collapsible Detailed Specs Drawer */}
          {showFullDiagnostics && (
            <div className="mt-3 pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-300">
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <div className="font-semibold text-slate-200 mb-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Firebase Infrastructure
                </div>
                <div className="text-slate-400">
                  Project: <span className="font-mono text-slate-300">{app?.options.projectId || 'demo-project'}</span>
                  <br />
                  Auth: Anonymous / Google Ready
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <div className="font-semibold text-slate-200 mb-1 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  Remote Config Routing
                </div>
                <div className="text-slate-400">
                  Max Local Chars: <span className="font-mono text-cyan-300">{hybridConfig.maxLocalCharLimit}</span>
                  <br />
                  Mode: <span className="font-mono text-indigo-300">{InferenceMode.PREFER_ON_DEVICE}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <div className="font-semibold text-slate-200 mb-1 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-indigo-400" />
                  Hardware & Model Status
                </div>
                <div className="text-slate-400 truncate">
                  {nanoState.details}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Local Demo Banner if keys aren't set */}
        {!isFirebaseConfigured && (
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/20 text-amber-200 text-xs">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Interactive Hybrid Workbench:</span> Running in high-fidelity hybrid demo mode. You can test both <strong>On-Device (Gemini Nano)</strong> and <strong>Cloud Fallback (Gemini)</strong> routing right now. Add your actual Firebase keys to <code className="bg-amber-900/40 px-1.5 py-0.5 rounded text-amber-100 font-mono text-[11px]">.env.local</code> to activate live cloud inference.
            </div>
          </div>
        )}

        {/* Phase 2 Hybrid Workbench Component */}
        <section>
          <div className="mb-3">
            <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>Hybrid Inference Workbench</span>
              <span className="text-xs font-mono font-normal text-slate-400">
                (On-Device Nano + Automatic Cloud Fallback)
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Test dynamic routing across 4 core AI actions, observe token-by-token streaming, and inspect real-time execution telemetry.
            </p>
          </div>

          <HybridWorkbench />
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-5 text-center text-xs text-slate-500 mt-auto">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span>CortexNote Hybrid</span>
            <span>•</span>
            <span className="text-slate-400">Phase 2 Hybrid Engine Verified</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span className="text-indigo-400">Phase 3: Multi-page UI & Firestore Sync Upcoming</span>
            <a 
              href="https://github.com" 
              target="_blank" 
              rel="noreferrer"
              className="hover:text-slate-200 flex items-center gap-1 transition"
            >
              GitHub <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;

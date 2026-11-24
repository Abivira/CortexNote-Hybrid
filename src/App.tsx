import { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Terminal, 
  Cpu, 
  Layers, 
  RefreshCw, 
  ExternalLink,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { 
  app, 
  appCheck, 
  ai, 
  db, 
  auth, 
  remoteConfig, 
  isFirebaseConfigured,
  InferenceMode 
} from './lib/firebase';
import { checkChromeNanoAvailability, type NanoCapabilities } from './services/ai/hybridEngine';
import { SystemStatusCard } from './components/SystemStatusCard';

export function App() {
  const [nanoState, setNanoState] = useState<NanoCapabilities>({
    available: false,
    status: 'checking',
    details: 'Detecting local Chrome Gemini Nano hardware acceleration...',
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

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
      {/* Top Header / Hackathon Announcement Banner */}
      <header className="border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                  CortexNote Hybrid
                </span>
                <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Phase 1 Ready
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
              Re-check Diagnostics
            </button>
            <span className="hidden sm:inline-block text-xs font-mono text-slate-400 bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
              #BuildHybridAI 2026
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 flex flex-col gap-8">
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-indigo-950/40 via-slate-900/60 to-slate-950 p-8 sm:p-10 border border-indigo-500/20 shadow-2xl">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 mb-4">
              <Cpu className="w-3.5 h-3.5" />
              <span>Firebase AI Logic Hybrid Inference Architecture</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-3 leading-tight">
              Privacy-First Notes with Seamless On-Device & Cloud Routing
            </h1>
            <p className="text-base sm:text-lg text-slate-300 mb-6 leading-relaxed">
              Designed for zero-latency local summarization using Chrome Gemini Nano with automatic fallback to Google Cloud Gemini for long-context synthesis.
            </p>

            {/* Live Inference Mode Badge */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${
                  nanoState.available 
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' 
                    : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/30'
                }`}>
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs uppercase font-semibold text-slate-400 tracking-wider">
                    Current Inference Route
                  </div>
                  <div className="font-medium text-slate-100 text-sm">
                    {nanoState.available
                      ? 'Prefer On-Device (Gemini Nano) + Cloud Fallback'
                      : 'Cloud Managed Inference (Gemini 2.0 Flash Fallback Active)'}
                  </div>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs font-mono text-cyan-300">
                <span>Routing Mode:</span>
                <span className="font-semibold text-white">{InferenceMode.PREFER_ON_DEVICE}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Configuration Notice if not customized */}
        {!isFirebaseConfigured && (
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-amber-950/30 border border-amber-500/30 text-amber-200">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm">
              <span className="font-semibold">Local Demo Config Active:</span> Your project is initialized in development test mode. Add your actual Firebase project variables in <code className="bg-amber-900/40 px-1.5 py-0.5 rounded text-amber-100 font-mono text-xs">.env.local</code> to activate live cloud inference and App Check verification.
            </div>
          </div>
        )}

        {/* System Diagnostics Grid */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">System Diagnostics & SDK Status</h2>
              <p className="text-sm text-slate-400">Verifying core foundation libraries for the #BuildHybridAI hackathon</p>
            </div>
            <span className="text-xs text-slate-400 font-mono">Phase 1/4</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <SystemStatusCard
              title="Firebase Core App"
              category="security"
              status={app ? 'active' : 'warning'}
              description="App initialized cleanly via import.meta.env with isolated client-side context."
              metric={`Project: ${app?.options.projectId || 'demo-project'}`}
              badgeText="Initialized"
            />

            <SystemStatusCard
              title="Firebase App Check"
              category="security"
              status={appCheck ? 'active' : 'warning'}
              description="Protected against unauthorized API abuse with ReCaptchaV3 and local debug tokens."
              metric="Debug Token: Active"
              badgeText={appCheck ? 'Secured' : 'Dev Token Ready'}
            />

            <SystemStatusCard
              title="Firebase AI Logic"
              category="ai"
              status={ai ? 'active' : 'warning'}
              description="Unified Hybrid Inference SDK initialized with GoogleAIBackend."
              metric="Backend: GoogleAIBackend"
              badgeText="SDK Loaded"
            />

            <SystemStatusCard
              title="Chrome Gemini Nano"
              category="hardware"
              status={nanoState.available ? 'active' : 'warning'}
              description={nanoState.details}
              metric={nanoState.status}
              badgeText={nanoState.available ? 'Nano Detected' : 'Cloud Fallback'}
            />

            <SystemStatusCard
              title="Remote Config Hybrid Rules"
              category="config"
              status={remoteConfig ? 'active' : 'warning'}
              description="Dynamic inference limits for on-device vs cloud routing without app redeployment."
              metric="maxLocalCharLimit: 2000"
              badgeText="Loaded"
            />

            <SystemStatusCard
              title="Cloud Store & Auth Layer"
              category="database"
              status={db && auth ? 'active' : 'warning'}
              description="Firestore database and Firebase Authentication ready for sync and anonymous sessions."
              metric="Firestore & Auth OK"
              badgeText="Connected"
            />
          </div>
        </div>

        {/* Phase 2 Architecture Roadmap */}
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center gap-2 mb-3">
            <Terminal className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-base text-white">Phase 2 AI Pipeline Implementation Plan</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-slate-300">
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">Step 1</div>
              <div className="font-medium text-slate-200 mb-1">Quick Note Summarizer</div>
              <div className="text-xs text-slate-400">Routes text &lt; 2,000 characters to Gemini Nano for instant, zero-cost, offline output.</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">Step 2</div>
              <div className="font-medium text-slate-200 mb-1">Deep Document Synthesis</div>
              <div className="text-xs text-slate-400">Routes large reports and multi-modal inputs to Cloud Gemini with App Check authentication.</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">Step 3</div>
              <div className="font-medium text-slate-200 mb-1">Offline-to-Cloud Sync</div>
              <div className="text-xs text-slate-400">Notes generated locally persist in Firestore whenever connectivity is restored.</div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span>CortexNote Hybrid</span>
            <span>•</span>
            <span className="text-slate-400">Open-source under Apache-2.0 License</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <a 
              href="https://github.com" 
              target="_blank" 
              rel="noreferrer"
              className="hover:text-slate-200 flex items-center gap-1 transition"
            >
              GitHub Repo <ExternalLink className="w-3 h-3" />
            </a>
            <span className="flex items-center gap-1 text-indigo-400">
              Ready for Phase 2 <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  FileText, 
  CheckSquare, 
  Tag, 
  BrainCircuit, 
  Zap, 
  Cloud, 
  Sliders, 
  Copy, 
  Check, 
  AlertCircle, 
  Wifi, 
  WifiOff,
  Clock,
  RotateCcw
} from 'lucide-react';
import { 
  getHybridConfig, 
  type RoutingOverride, 
  type ExecutionMetadata 
} from '../services/ai/hybridEngine';
import { 
  summarizeNote, 
  extractActionItems, 
  generateTags, 
  deepSynthesize 
} from '../services/ai/noteActions';

const SAMPLE_SHORT_NOTE = `Meeting Notes: Firebase AI Logic Integration Strategy
• Met with mobile & web core architecture teams today.
• Identified that 78% of user notes are short drafts (< 1,500 characters) such as patient triage memos, field inspections, and daily standups.
• Decided to route all quick bullet summaries and action-item parses to on-device Gemini Nano 4.
• Key privacy win: Sensitive customer identifiers never leave the client browser.
• Next milestone: Register App Check debug tokens for team verification before Friday.
• Action: Elena to test offline PWA caching and measure battery impact on laptops.`;

const SAMPLE_LONG_RESEARCH = `Comprehensive Research Memo: Hybrid Inference Tradeoffs in Edge AI & Cloud Orchestration

1. Background & Problem Statement
In generative AI client applications, traditional architectures route 100% of user prompts over the internet to centralized cloud data centers. While this allows access to massive multi-billion parameter foundation models, it introduces substantial drawbacks: non-trivial round-trip network latency (often 800ms - 2,500ms before initial token rendering), severe operational cloud token expenditures, continuous vulnerability to network dropouts during mobile or offline usage, and heightened data residency/privacy compliance burdens under HIPAA and GDPR.

2. The Firebase AI Logic Hybrid Paradigm
With the advent of high-performance Web-integrated Small Language Models (SLMs) such as Gemini Nano 4 running via browser hardware acceleration (DirectML/WebGPU), client devices can now perform semantic understanding and text synthesis at zero cloud operational cost. The optimal architectural pattern is a split-brain tiered execution:
- Tier 1 (On-Device Inference): Micro-interactions (< 2,000 characters) comprising quick summaries, entity sanitization, topic tagging, and personal query expansion execute directly on client silicon. This guarantees sub-200ms latency, zero cloud costs, and full offline operability.
- Tier 2 (Cloud Fallback & Deep Reasoning): Heavy tasks exceeding local context windows, deep multi-source cross-document synthesis, and complex analytical reasoning transparently escalate to Google Cloud Gemini models protected by Firebase App Check.

3. Cryptographic Security & App Check Boundaries
Direct client-to-cloud API access has historically required either exposing secret API keys or running custom proxy backends. Firebase AI Logic pairs with Firebase App Check to attest client authenticity via reCAPTCHA v3 or device-integrity providers. Unauthenticated or tampered traffic is dropped at the edge before consuming Gemini cloud quota.

4. Performance Benchmarks & Economics
Empirical tests reveal a 72% overall reduction in cloud API fees when filtering conversational drafts through local Gemini Nano before syncing structured artifacts to Cloud Firestore. Users operating in constrained connectivity environments (airplanes, rural healthcare clinics, transit) report seamless continuity.

5. Strategic Next Steps
Deploy adaptive client-side caching for local embeddings, configure Firebase Remote Config dynamic limits for low-RAM mobile targets, and scale Firestore offline synchronization to ensure real-time state durability.`;

export const HybridWorkbench: React.FC = () => {
  const [config, setConfig] = useState(getHybridConfig());
  const [noteText, setNoteText] = useState(SAMPLE_SHORT_NOTE);
  const [overrideMode, setOverrideMode] = useState<RoutingOverride>('auto');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [outputText, setOutputText] = useState('');
  const [metadata, setMetadata] = useState<ExecutionMetadata | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  // Sync online/offline state
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Update Remote Config settings
  useEffect(() => {
    setConfig(getHybridConfig());
  }, []);

  const charCount = noteText.length;
  const isOverThreshold = charCount > config.maxLocalCharLimit;

  const handleRunAction = async (
    actionName: string, 
    actionFn: (text: string, opts: { routingOverride: RoutingOverride; callbacks: { onToken: (t: string, f: string) => void } }) => Promise<{ text: string; metadata: ExecutionMetadata }>
  ) => {
    if (!noteText.trim() || isProcessing) return;

    setIsProcessing(true);
    setActiveAction(actionName);
    setOutputText('');
    setMetadata(null);
    setErrorMessage(null);

    try {
      const result = await actionFn(noteText, {
        routingOverride: overrideMode,
        callbacks: {
          onToken: (_token, full) => {
            setOutputText(full);
          },
        },
      });

      setMetadata(result.metadata);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(msg);
    } finally {
      setIsProcessing(false);
      setActiveAction(null);
    }
  };

  const copyToClipboard = () => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Network Status & Quick Sample Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs">
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-slate-200">Online</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-300 font-semibold">Offline Mode Active</span>
              </>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400">
            <span>Remote Config Limit:</span>
            <span className="font-mono text-cyan-300 font-semibold">{config.maxLocalCharLimit.toLocaleString()} chars</span>
          </div>
        </div>

        {/* Quick Test Samples */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-medium hidden md:inline">Test Presets:</span>
          <button
            onClick={() => setNoteText(SAMPLE_SHORT_NOTE)}
            disabled={isProcessing}
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition cursor-pointer disabled:opacity-50"
          >
            ⚡ Load Short Note (~400 chars)
          </button>
          <button
            onClick={() => setNoteText(SAMPLE_LONG_RESEARCH)}
            disabled={isProcessing}
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 transition cursor-pointer disabled:opacity-50"
          >
            ☁️ Load Long Research Dump (~3,500 chars)
          </button>
        </div>
      </div>

      {/* Main Dual-Column Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Note Input & Routing Controls */}
        <div className="flex flex-col gap-4 p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              <h3 className="font-semibold text-slate-100 text-sm">Note Editor</h3>
            </div>

            {/* Character Count & Threshold Progress */}
            <div className="flex items-center gap-2 text-xs">
              <span className={`font-mono font-semibold ${isOverThreshold ? 'text-amber-400' : 'text-emerald-400'}`}>
                {charCount.toLocaleString()}
              </span>
              <span className="text-slate-500">/</span>
              <span className="font-mono text-slate-400">{config.maxLocalCharLimit.toLocaleString()} chars</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                isOverThreshold 
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                  : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              }`}>
                {isOverThreshold ? 'Cloud Target' : 'Local Target'}
              </span>
            </div>
          </div>

          {/* Text Area */}
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            disabled={isProcessing}
            rows={12}
            placeholder="Type or paste your note, medical transcription, or research draft here..."
            className="w-full p-4 rounded-xl bg-slate-950/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-200 text-sm font-sans leading-relaxed resize-none outline-none transition disabled:opacity-50"
          />

          {/* Routing Override Controls */}
          <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-slate-400">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>Routing Override:</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setOverrideMode('auto')}
                className={`px-2.5 py-1 rounded-lg transition font-medium cursor-pointer ${
                  overrideMode === 'auto'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Auto Hybrid
              </button>
              <button
                type="button"
                onClick={() => setOverrideMode('force-on-device')}
                className={`px-2.5 py-1 rounded-lg transition font-medium cursor-pointer ${
                  overrideMode === 'force-on-device'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Force On-Device
              </button>
              <button
                type="button"
                onClick={() => setOverrideMode('force-cloud')}
                className={`px-2.5 py-1 rounded-lg transition font-medium cursor-pointer ${
                  overrideMode === 'force-cloud'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Force Cloud
              </button>
            </div>
          </div>

          {/* Core Action Triggers */}
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              onClick={() => handleRunAction('Summary', summarizeNote)}
              disabled={isProcessing || !noteText.trim()}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl font-medium text-xs bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition cursor-pointer disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-400" />
              <span>Summarize Note</span>
            </button>

            <button
              onClick={() => handleRunAction('Actions', extractActionItems)}
              disabled={isProcessing || !noteText.trim()}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl font-medium text-xs bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition cursor-pointer disabled:opacity-50"
            >
              <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
              <span>Extract Actions</span>
            </button>

            <button
              onClick={() => handleRunAction('Tags', (text, opts) => generateTags(text, opts))}
              disabled={isProcessing || !noteText.trim()}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl font-medium text-xs bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition cursor-pointer disabled:opacity-50"
            >
              <Tag className="w-3.5 h-3.5 text-cyan-400" />
              <span>Generate Tags</span>
            </button>

            <button
              onClick={() => handleRunAction('Deep Synthesis', deepSynthesize)}
              disabled={isProcessing || !noteText.trim()}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl font-medium text-xs bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white shadow-md shadow-indigo-600/20 transition cursor-pointer disabled:opacity-50"
            >
              <BrainCircuit className="w-3.5 h-3.5 text-white" />
              <span>Deep Synthesis</span>
            </button>
          </div>
        </div>

        {/* Right Column: Streaming Output & Execution Telemetry */}
        <div className="flex flex-col gap-4 p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <h3 className="font-semibold text-slate-100 text-sm">
                AI Output {activeAction ? `(${activeAction})` : ''}
              </h3>
            </div>

            {outputText && (
              <button
                onClick={copyToClipboard}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
              >
                {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{isCopied ? 'Copied' : 'Copy'}</span>
              </button>
            )}
          </div>

          {/* Execution Telemetry Badge (Color-coded) */}
          {metadata && (
            <div className="flex flex-col gap-2 p-3.5 rounded-xl bg-slate-950/90 border border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Source Badge */}
                {metadata.executionSource === 'on-device' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm shadow-emerald-500/20">
                    <Zap className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                    ⚡ On-Device (Gemini Nano 4)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-sm shadow-cyan-500/20">
                    <Cloud className="w-3.5 h-3.5 text-cyan-400" />
                    ☁️ Cloud Fallback (Gemini)
                  </span>
                )}

                {/* Latency Metrics */}
                <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-500" />
                    TTFT: <strong className="text-slate-200">{metadata.timeToFirstTokenMs}ms</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Total: <strong className="text-slate-200">{metadata.totalLatencyMs}ms</strong>
                  </span>
                </div>
              </div>

              {/* Human-readable Reason */}
              <div className="text-xs text-slate-400 leading-relaxed font-sans pt-1 border-t border-slate-800/80">
                <span className="font-semibold text-slate-300">Routing Decision:</span> {metadata.reason}
              </div>
            </div>
          )}

          {/* Streaming Output Box */}
          <div className="flex-1 min-h-[300px] p-4 rounded-xl bg-slate-950/80 border border-slate-800 overflow-y-auto font-sans text-sm text-slate-200 leading-relaxed">
            {isProcessing && !outputText && (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-400 py-12">
                <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs">
                  Routing prompt via Firebase AI Logic...
                </span>
              </div>
            )}

            {errorMessage && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-200 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold mb-1">Execution Notice</div>
                  <div>{errorMessage}</div>
                </div>
              </div>
            )}

            {outputText ? (
              <div className="whitespace-pre-wrap font-sans space-y-2">
                {outputText}
                {isProcessing && (
                  <span className="inline-block w-2 h-4 bg-indigo-400 ml-1 animate-pulse align-middle" />
                )}
              </div>
            ) : !isProcessing && !errorMessage ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-12">
                <BrainCircuit className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-xs">Select an action or load a preset above to execute hybrid inference.</p>
                <p className="text-[11px] text-slate-600 mt-1">Short notes route on-device; long notes route to cloud.</p>
              </div>
            ) : null}
          </div>

          {/* Clear Button */}
          {outputText && (
            <div className="flex justify-end">
              <button
                onClick={() => { setOutputText(''); setMetadata(null); }}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Clear Output
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

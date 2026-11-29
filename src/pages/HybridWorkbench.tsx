import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  FileText, 
  CheckSquare, 
  Tag, 
  BrainCircuit, 
  Zap, 
  Cloud, 
  Copy, 
  Check, 
  AlertCircle, 
  RotateCcw,
  Clock,
  Layers,
  ArrowRight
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
• Key privacy win: In Local-only mode, sensitive customer identifiers never leave the client browser.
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

  useEffect(() => {
    setConfig(getHybridConfig());
  }, []);

  const charCount = noteText.length;
  const isOverThreshold = charCount > config.maxLocalCharLimit;
  const percentage = Math.min(100, Math.round((charCount / config.maxLocalCharLimit) * 100));

  const handleRunAction = async (
    actionName: string, 
    actionFn: (text: string, opts: { routingOverride: RoutingOverride; cloudApproved?: boolean; callbacks: { onToken: (t: string, f: string) => void } }) => Promise<{ text: string; metadata: ExecutionMetadata }>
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
        cloudApproved: true,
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
    <div id="workbench" className="w-full relative">
      {/* Background ambient spotlight */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#8C45FF]/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Main Glassmorphic Container (Framer AI Startup Style) */}
      <div className="relative z-10 rounded-3xl border border-white/10 bg-[#08080C]/90 backdrop-blur-2xl p-5 sm:p-8 shadow-[0_30px_100px_rgba(0,0,0,0.85)]">
        
        {/* Top Workbench Control Bar */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-6 mb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#8C45FF] animate-pulse" />
              <h3 className="text-xl font-exchange tracking-wide text-white">
                Hybrid Intelligence Terminal
              </h3>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/[0.06] text-white/60 border border-white/10">
                Live Engine
              </span>
            </div>
            <p className="text-xs text-white/50">
              On-device execution below {config.maxLocalCharLimit.toLocaleString()} characters with automatic Google Cloud Gemini escalation.
            </p>
          </div>

          {/* Test Presets & Network State */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 border border-white/10 text-xs">
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-amber-400 animate-ping'}`} />
              <span className="text-white/80 font-medium">{isOnline ? 'Network Active' : 'Offline Mode'}</span>
            </div>

            <button
              onClick={() => setNoteText(SAMPLE_SHORT_NOTE)}
              disabled={isProcessing}
              className="framer-btn-secondary px-3 py-1.5 rounded-full text-xs font-medium text-white/90 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>Load Short Note (~400c)</span>
            </button>

            <button
              onClick={() => setNoteText(SAMPLE_LONG_RESEARCH)}
              disabled={isProcessing}
              className="framer-btn-secondary px-3 py-1.5 rounded-full text-xs font-medium text-white/90 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Cloud className="w-3.5 h-3.5 text-cyan-400" />
              <span>Load Long Research (~3,500c)</span>
            </button>
          </div>
        </div>

        {/* Dual-Column Interactive Studio */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Left Column: Note Input & Dynamic Routing */}
          <div className="flex flex-col gap-4 p-5 rounded-2xl bg-white/[0.02] border border-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/70">
                <FileText className="w-4 h-4 text-[#8C45FF]" />
                <span>Note Workspace</span>
              </div>

              {/* Progress & Target Indicator */}
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className={`font-bold ${isOverThreshold ? 'text-cyan-400' : 'text-emerald-400'}`}>
                  {charCount.toLocaleString()}
                </span>
                <span className="text-white/30">/</span>
                <span className="text-white/50">{config.maxLocalCharLimit.toLocaleString()}c</span>
                <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden ml-1">
                  <div 
                    className={`h-full transition-all duration-300 ${isOverThreshold ? 'bg-cyan-400' : 'bg-emerald-400'}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Note Textarea */}
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              disabled={isProcessing}
              rows={11}
              placeholder="Paste research, meeting minutes, patient triage drafts, or code..."
              className="w-full p-4 rounded-xl bg-black/60 border border-white/10 focus:border-[#8C45FF] focus:ring-1 focus:ring-[#8C45FF] text-white text-base leading-relaxed resize-none outline-none transition placeholder:text-white/20 disabled:opacity-50"
            />

            {/* Segmented Mode Override Control */}
            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
              <span className="text-white/50 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                Execution Mode
              </span>

              <div className="flex items-center bg-black/60 p-1 rounded-full border border-white/10 text-xs">
                {(['auto', 'on-device-ai', 'local-only'] as RoutingOverride[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setOverrideMode(mode)}
                    className={`px-3 py-1 rounded-full font-medium transition cursor-pointer capitalize text-[11px] ${
                      overrideMode === mode
                        ? 'bg-gradient-to-r from-[#8C45FF] to-[#D438FF] text-white shadow-sm'
                        : 'text-white/50 hover:text-white'
                    }`}
                  >
                    {mode === 'auto' ? 'Auto Hybrid' : mode === 'on-device-ai' ? 'On-Device' : 'Local Only'}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons Matrix */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                onClick={() => handleRunAction('Summary', summarizeNote)}
                disabled={isProcessing || !noteText.trim()}
                className="framer-btn-secondary py-2.5 px-3 rounded-xl font-medium text-xs text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>Summarize Note</span>
              </button>

              <button
                onClick={() => handleRunAction('Actions', extractActionItems)}
                disabled={isProcessing || !noteText.trim()}
                className="framer-btn-secondary py-2.5 px-3 rounded-xl font-medium text-xs text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
              >
                <CheckSquare className="w-3.5 h-3.5 text-purple-400" />
                <span>Extract Actions</span>
              </button>

              <button
                onClick={() => handleRunAction('Tags', (text, opts) => generateTags(text, opts))}
                disabled={isProcessing || !noteText.trim()}
                className="framer-btn-secondary py-2.5 px-3 rounded-xl font-medium text-xs text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
              >
                <Tag className="w-3.5 h-3.5 text-cyan-400" />
                <span>Generate Tags</span>
              </button>

              <button
                onClick={() => handleRunAction('Deep Synthesis', deepSynthesize)}
                disabled={isProcessing || !noteText.trim()}
                className="framer-btn-primary py-2.5 px-3 rounded-xl font-medium text-xs text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 shadow-lg"
              >
                <BrainCircuit className="w-3.5 h-3.5 text-white" />
                <span>Deep Synthesis</span>
                <ArrowRight className="w-3 h-3 text-white/70" />
              </button>
            </div>
          </div>

          {/* Right Column: AI Output & Live Telemetry Glass */}
          <div className="flex flex-col gap-4 p-5 rounded-2xl bg-white/[0.02] border border-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/70">
                <Sparkles className="w-4 h-4 text-[#D438FF]" />
                <span>Output Stream {activeAction ? `• ${activeAction}` : ''}</span>
              </div>

              {outputText && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={copyToClipboard}
                    className="framer-btn-secondary px-2.5 py-1 rounded-lg text-xs font-medium text-white/80 flex items-center gap-1.5 cursor-pointer"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    onClick={() => { setOutputText(''); setMetadata(null); }}
                    disabled={isProcessing}
                    className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer"
                    title="Clear Output"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Execution Telemetry Badge Bar */}
            {metadata && (
              <div className="p-3.5 rounded-xl bg-black/60 border border-white/10 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {metadata.executionSource === 'on-device' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                      <Zap className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                      ⚡ On-Device (Gemini Nano 4)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#8C45FF]/20 text-purple-200 border border-[#8C45FF]/40 shadow-[0_0_15px_rgba(140,69,255,0.3)]">
                      <Cloud className="w-3.5 h-3.5 text-[#D438FF]" />
                      ☁️ Cloud Fallback (Gemini)
                    </span>
                  )}

                  <div className="flex items-center gap-3 text-xs text-white/60 font-mono">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-white/40" />
                      TTFT: <strong className="text-white">{metadata.timeToFirstTokenMs}ms</strong>
                    </span>
                    <span className="text-white/20">•</span>
                    <span>
                      Total: <strong className="text-white">{metadata.totalLatencyMs}ms</strong>
                    </span>
                  </div>
                </div>

                <div className="text-xs text-white/60 leading-relaxed pt-1 border-t border-white/5">
                  <span className="text-white/40 font-mono uppercase text-[10px]">Decision:</span> {metadata.reason}
                </div>
              </div>
            )}

            {/* Terminal Window */}
            <div className="flex-1 min-h-[300px] p-4 rounded-xl bg-black/70 border border-white/10 overflow-y-auto text-base text-white/90 leading-relaxed">
              {isProcessing && !outputText && (
                <div className="h-full flex flex-col items-center justify-center gap-3 text-white/60 py-16">
                  <div className="w-7 h-7 border-2 border-[#8C45FF] border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-mono text-purple-300">
                    Executing hybrid prompt routing...
                  </span>
                </div>
              )}

              {errorMessage && (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-200 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold mb-1">Execution Notice</div>
                    <div>{errorMessage}</div>
                  </div>
                </div>
              )}

              {outputText ? (
                <div className="whitespace-pre-wrap text-white/90">
                  {outputText}
                  {isProcessing && (
                    <span className="inline-block w-2 h-4 bg-[#8C45FF] ml-1 animate-pulse align-middle" />
                  )}
                </div>
              ) : !isProcessing && !errorMessage ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-white/40 py-16">
                  <div className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-center mb-3 text-white/40">
                    <Sparkles className="w-5 h-5 text-purple-400" />
                  </div>
                  <p className="text-xs font-medium text-white/70">Terminal Ready</p>
                  <p className="text-[11px] text-white/40 mt-1 max-w-xs">
                    Choose an AI action on the left to stream real-time local or cloud intelligence.
                  </p>
                </div>
              ) : null}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};

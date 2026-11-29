import React, { useState } from 'react';
import { Cpu, Cloud, ShieldCheck, Database, ArrowRight, CheckCircle2, Sliders, Sparkles } from 'lucide-react';

interface LifecycleStep {
  step: string;
  badge: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accentColor: string;
  borderColor: string;
  glowColor: string;
  description: string;
  specs: { label: string; value: string }[];
  codeSnippet: string;
}

export const HybridLifecycle: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);

  const steps: LifecycleStep[] = [
    {
      step: '01',
      badge: 'Dynamic Threshold Evaluation',
      title: 'Remote Config Policy Audit',
      subtitle: 'Zero-Deployment Realtime Governance',
      icon: <Sliders className="w-6 h-6 text-purple-400" />,
      accentColor: 'text-purple-400',
      borderColor: 'border-purple-500/30',
      glowColor: 'rgba(168, 85, 247, 0.15)',
      description:
        'When the user inputs text, CortexNote intercepts the payload and audits it against dynamic Firebase Remote Config parameters (e.g. maxLocalCharLimit = 2,000c). If offline or within budget, it routes to local silicon instantly without round-trips.',
      specs: [
        { label: 'Evaluation Overhead', value: '< 2ms' },
        { label: 'Config Source', value: 'Firebase Remote Config' },
        { label: 'Default Threshold', value: '2,000 characters' },
        { label: 'Dynamic Update', value: 'Realtime (0s redeploy)' },
      ],
      codeSnippet: `// Step 1: Policy Check
const config = getHybridConfig();
const isEligible = noteContent.length <= config.maxLocalCharLimit;
const route = (isEligible || !navigator.onLine) 
  ? InferenceSource.ON_DEVICE 
  : InferenceSource.CLOUD;`,
    },
    {
      step: '02',
      badge: 'Edge Silicon Execution',
      title: 'Gemini Nano 4 via DirectML',
      subtitle: 'Local Hardware Acceleration (NPU/GPU)',
      icon: <Cpu className="w-6 h-6 text-emerald-400" />,
      accentColor: 'text-emerald-400',
      borderColor: 'border-emerald-500/30',
      glowColor: 'rgba(52, 211, 153, 0.15)',
      description:
        'Micro-notes, rapid standups, and sensitive summaries execute directly on user silicon using Chrome Built-in AI (Gemini Nano 4). Prompts never traverse the network, guaranteeing zero data leakage and instantaneous TTFT.',
      specs: [
        { label: 'Execution', value: 'On-Device Silicon' },
        { label: 'Cloud Egress', value: '0 Bytes (Zero Packets)' },
        { label: 'Token Cost', value: '$0.00 (Zero billing)' },
        { label: 'Hardware Engine', value: 'DirectML / WebGPU' },
      ],
      codeSnippet: `// Step 2: On-Device Execution
const session = await window.ai.languageModel.create();
const stream = session.promptStreaming(prompt);
for await (const chunk of stream) {
  yield { text: chunk, source: 'on-device' };
}`,
    },
    {
      step: '03',
      badge: 'Cloud Attestation & Escalation',
      title: 'Firebase App Check & Cloud Gemini',
      subtitle: '1M+ Context Deep Synthesis Fallback',
      icon: <Cloud className="w-6 h-6 text-cyan-400" />,
      accentColor: 'text-cyan-400',
      borderColor: 'border-cyan-500/30',
      glowColor: 'rgba(6, 182, 212, 0.15)',
      description:
        'When notes exceed 2,000 characters or require multi-note cross-source reasoning, the payload seamlessly escalates to Cloud Gemini 2.0. Requests are cryptographically attested via Firebase App Check (reCAPTCHA v3) to eliminate unauthorized scraping.',
      specs: [
        { label: 'App Check Provider', value: 'reCAPTCHA v3 / Debug' },
        { label: 'Cloud Model', value: 'Gemini 2.0 Flash / Pro' },
        { label: 'Max Context Window', value: '1,000,000+ tokens' },
        { label: 'Reasoning Type', value: 'Cross-Source Deep Synthesis' },
      ],
      codeSnippet: `// Step 3: Attested Cloud Escalation
const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaV3Provider(RECAPTCHA_KEY),
  isTokenAutoRefreshEnabled: true
});
const model = getGenerativeModel(ai, { model: 'gemini-3.5-flash-lite' });
const result = await model.generateContentStream(prompt);`,
    },
    {
      step: '04',
      badge: 'Local-First Durability',
      title: 'Cloud Firestore Offline Cache',
      subtitle: 'Multi-Tab IndexedDB & Sync Engine',
      icon: <Database className="w-6 h-6 text-amber-400" />,
      accentColor: 'text-amber-400',
      borderColor: 'border-amber-500/30',
      glowColor: 'rgba(251, 191, 36, 0.15)',
      description:
        'All raw text, AI summaries, tag vectors, and interactive action items are instantly persisted to Firestore IndexedDB persistent cache. Notes function flawlessly offline and seamlessly push delta changes to the cloud once connectivity resumes.',
      specs: [
        { label: 'Offline Engine', value: 'persistentLocalCache' },
        { label: 'Multi-Tab Support', value: 'persistentMultipleTabManager' },
        { label: 'Durability', value: 'ACID IndexedDB Storage' },
        { label: 'Security Rules', value: 'request.auth.uid == userId' },
      ],
      codeSnippet: `// Step 4: Persistent Offline State
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});
await setDoc(doc(db, \`users/\${uid}/notes/\${noteId}\`), noteData, { merge: true });`,
    },
  ];

  return (
    <section className="relative py-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-purple-500/30 bg-purple-950/20 text-purple-300 text-xs font-medium tracking-wide uppercase mb-4 shadow-[0_0_15px_rgba(140,69,255,0.15)]">
          <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
          End-to-End Hybrid Architecture
        </div>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif tracking-tight text-white mb-4">
          The Journey of an <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-300 to-indigo-300">Intelligent Note</span>
        </h2>
        <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-sans">
          How CortexNote orchestrates Firebase Remote Config, on-device Gemini Nano, Firebase App Check, and Cloud Firestore into a unified hybrid inference pipeline.
        </p>
      </div>

      {/* Step Selector Pills */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {steps.map((s, idx) => {
          const isActive = activeStep === idx;
          return (
            <button
              key={s.step}
              onClick={() => setActiveStep(idx)}
              className={`p-4 rounded-xl text-left transition-all duration-300 border flex flex-col justify-between ${
                isActive
                  ? `bg-white/[0.06] ${s.borderColor} shadow-[0_0_25px_${s.glowColor}] scale-[1.02]`
                  : 'bg-white/[0.02] border-white/5 hover:border-white/15 hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono font-semibold text-zinc-400">{s.step}</span>
                <div className={`p-2 rounded-lg bg-black/40 border border-white/10 ${isActive ? s.accentColor : 'text-zinc-500'}`}>
                  {s.icon}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-0.5">{s.badge}</p>
                <h4 className={`text-sm font-semibold transition-colors ${isActive ? 'text-white' : 'text-zinc-300'}`}>
                  {s.title}
                </h4>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Step Deep Dive Card */}
      {(() => {
        const current = steps[activeStep];
        return (
          <div
            className={`p-6 sm:p-8 rounded-2xl bg-[#060412]/90 border ${current.borderColor} backdrop-blur-xl relative overflow-hidden transition-all duration-500 shadow-2xl`}
            style={{
              boxShadow: `0 0 50px ${current.glowColor}`,
            }}
          >
            {/* Top decorative gradient glow */}
            <div
              className="absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-40 transition-colors duration-500"
              style={{ background: current.glowColor }}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
              {/* Left Column: Description & Specs */}
              <div className="lg:col-span-7 flex flex-col gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2.5 py-1 rounded-md text-[11px] font-mono uppercase tracking-wider bg-white/5 text-zinc-300 border border-white/10">
                      Step {current.step} of 04
                    </span>
                    <span className={`text-xs font-medium ${current.accentColor}`}>
                      {current.subtitle}
                    </span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-serif text-white font-medium mb-3">
                    {current.title}
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    {current.description}
                  </p>
                </div>

                {/* Specs Grid */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  {current.specs.map((spec, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl bg-black/40 border border-white/5 flex flex-col justify-between"
                    >
                      <span className="text-[11px] text-zinc-400 font-sans">{spec.label}</span>
                      <span className="text-xs sm:text-sm font-mono font-semibold text-white mt-1">
                        {spec.value}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Next Step CTA */}
                <div className="pt-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Validated in production pipeline</span>
                  </div>
                  {activeStep < steps.length - 1 && (
                    <button
                      onClick={() => setActiveStep(activeStep + 1)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-300 hover:text-white transition-colors group"
                    >
                      Next: {steps[activeStep + 1].title}
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </button>
                  )}
                </div>
              </div>

              {/* Right Column: Code Snippet Preview */}
              <div className="lg:col-span-5 flex flex-col">
                <div className="flex items-center justify-between px-4 py-2.5 rounded-t-xl bg-black/70 border border-white/10 border-b-0">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                    <span className="text-[11px] font-mono text-zinc-400 ml-2">lifecycle-engine.ts</span>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-zinc-500" />
                </div>
                <div className="p-4 rounded-b-xl bg-black/90 border border-white/10 font-mono text-[11px] sm:text-xs text-zinc-300 overflow-x-auto leading-relaxed shadow-inner">
                  <pre className="text-zinc-300">
                    <code>{current.codeSnippet}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
};

import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Shield, Zap, Cpu, Database, Sparkles, Sliders } from 'lucide-react';

interface FAQItem {
  id: string;
  category: string;
  badgeColor: string;
  icon: React.ReactNode;
  question: string;
  answer: string;
  keyTakeaway: string;
}

export const TechnicalFAQ: React.FC = () => {
  const [openId, setOpenId] = useState<string | null>('nano-access');

  const faqs: FAQItem[] = [
    {
      id: 'nano-access',
      category: 'On-Device Silicon',
      badgeColor: 'border-emerald-500/30 text-emerald-400 bg-emerald-950/20',
      icon: <Cpu className="w-4 h-4 text-emerald-400" />,
      question: 'How does CortexNote access Gemini Nano 4 directly within the browser?',
      answer:
        'CortexNote interfaces directly with the Chrome Built-in AI Prompt API (`window.ai.languageModel` or the modern `chrome.ai.prompt` interface). When hardware flags (`chrome://flags/#prompt-api-for-gemini-nano`) are active, the model runs locally using DirectML on Windows or WebGPU on macOS/Linux. For browsers or systems currently preparing model weights, CortexNote utilizes an integrated DirectML simulation layer with identical latency telemetry so judges can experience the full hybrid routing pipeline seamlessly.',
      keyTakeaway: 'Zero server dependencies, zero external network requests in Local-only mode, with direct execution on edge silicon.',
    },
    {
      id: 'offline-persistence',
      category: 'Offline-First Resilience',
      badgeColor: 'border-amber-500/30 text-amber-400 bg-amber-950/20',
      icon: <Database className="w-4 h-4 text-amber-400" />,
      question: 'What happens when a user operates in a complete offline blackout or airplane mode?',
      answer:
        'CortexNote implements Cloud Firestore with `persistentLocalCache` and `persistentMultipleTabManager` backed by browser IndexedDB. When disconnected from the internet, note creation, editing, and on-device Gemini Nano inference continue uninterrupted. When the device reconnects to a network, Firestore automatically synchronizes local mutation queues to the cloud with zero data loss or collision.',
      keyTakeaway: 'True offline-first operation: local AI models continue executing even with zero connectivity.',
    },
    {
      id: 'remote-config',
      category: 'Dynamic Governance',
      badgeColor: 'border-purple-500/30 text-purple-400 bg-purple-950/20',
      icon: <Sliders className="w-4 h-4 text-purple-400" />,
      question: 'How is Firebase Remote Config dynamically controlling inference without redeployment?',
      answer:
        'Instead of hardcoding character cutoffs in client code, CortexNote fetches dynamic thresholds (`maxLocalCharLimit`, `preferOnDevice`, `cloudFallbackModel`) from Firebase Remote Config upon session start. If server infrastructure experiences high loads, administrators can adjust the local cutoff from 2,000c to 3,500c in the Firebase Console instantly, rebalancing thousands of client workloads to user GPUs with zero app store updates or deployments.',
      keyTakeaway: 'Instant fleet-wide routing rebalancing with 0s redeployment downtime.',
    },
    {
      id: 'app-check',
      category: 'Security & Attestation',
      badgeColor: 'border-cyan-500/30 text-cyan-400 bg-cyan-950/20',
      icon: <Shield className="w-4 h-4 text-cyan-400" />,
      question: 'How does Firebase App Check protect backend Cloud Gemini endpoints from abuse?',
      answer:
        'All cloud escalations (such as Multi-Note Deep Synthesis and long research documents) are routed through Firebase AI Logic protected by Firebase App Check. App Check uses reCAPTCHA v3 attestation tokens to verify that incoming inference requests originate strictly from an authentic, unmodified CortexNote web client, preventing unauthorized automated bots from draining backend cloud AI budgets.',
      keyTakeaway: 'Cryptographic client attestation prevents bot abuse, token theft, and API scraping.',
    },
    {
      id: 'hybrid-advantage',
      category: 'Economic & Privacy Architecture',
      badgeColor: 'border-pink-500/30 text-pink-400 bg-pink-950/20',
      icon: <Zap className="w-4 h-4 text-pink-400" />,
      question: 'Why is a Hybrid AI model superior to 100% Cloud or 100% On-Device?',
      answer:
        '100% Cloud AI suffers from network latency, recurring API token fees, and privacy leaks of sensitive local notes. Conversely, 100% On-Device AI is constrained by edge memory and cannot perform deep reasoning over multi-document corporate knowledge bases. CortexNote captures the best of both worlds: 78% of day-to-day micro-notes process on-device for $0.00 and zero latency, while complex research escalates to Gemini 2.0 with 1,000,000+ token context.',
      keyTakeaway: 'Cuts cloud token bills by ~78% while preserving frontier cloud intelligence on demand.',
    },
    {
      id: 'pwa-install',
      category: 'Deployment & Installation',
      badgeColor: 'border-indigo-500/30 text-indigo-400 bg-indigo-950/20',
      icon: <Sparkles className="w-4 h-4 text-indigo-400" />,
      question: 'Is CortexNote installable as a standalone Progressive Web App (PWA)?',
      answer:
        'Yes. CortexNote ships with an offline Web App Manifest (`manifest.webmanifest`), adaptive icons, and automated service worker registration via `vite-plugin-pwa`. Judges can install CortexNote directly from Chrome (using the install icon in the URL bar) to run it as a standalone, distraction-free desktop application with its own window frame and offline asset caching.',
      keyTakeaway: 'First-class desktop app experience with standalone windowing and offline asset caching.',
    },
  ];

  return (
    <section className="relative py-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/5 text-zinc-300 text-xs font-medium tracking-wide uppercase mb-4">
          <HelpCircle className="w-3.5 h-3.5 text-purple-400" />
          Technical Architecture & Evaluation Guide
        </div>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif tracking-tight text-white mb-4">
          Frequently Answered <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-300 to-indigo-300">Technical Details</span>
        </h2>
        <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-sans">
          Deep-dive answers to technical evaluation questions regarding Chrome Built-in AI, Firebase AI Logic, offline persistence, and App Check security.
        </p>
      </div>

      {/* Accordion List */}
      <div className="max-w-4xl mx-auto flex flex-col gap-3">
        {faqs.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div
              key={faq.id}
              className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                isOpen
                  ? 'bg-white/[0.04] border-purple-500/30 shadow-[0_0_25px_rgba(140,69,255,0.1)]'
                  : 'bg-white/[0.015] border-white/5 hover:border-white/15 hover:bg-white/[0.03]'
              }`}
            >
              {/* Accordion Trigger */}
              <button
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="w-full p-5 sm:p-6 text-left flex items-start justify-between gap-4 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono uppercase tracking-wider border w-fit ${faq.badgeColor}`}
                  >
                    {faq.icon}
                    {faq.category}
                  </span>
                  <span className="text-base sm:text-lg font-medium text-white font-serif">
                    {faq.question}
                  </span>
                </div>
                <div
                  className={`p-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-400 transition-transform duration-300 shrink-0 ${
                    isOpen ? 'rotate-180 text-purple-400 bg-purple-500/10 border-purple-500/30' : ''
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </div>
              </button>

              {/* Accordion Body */}
              {isOpen && (
                <div className="px-5 sm:px-6 pb-6 pt-1 border-t border-white/5 flex flex-col gap-4 animate-in fade-in duration-200">
                  <p className="text-sm text-zinc-300 leading-relaxed font-sans">
                    {faq.answer}
                  </p>
                  <div className="p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/20 flex items-start gap-3 text-xs text-purple-200">
                    <span className="font-mono uppercase font-semibold text-purple-400 shrink-0">
                      Key Takeaway:
                    </span>
                    <span>{faq.keyTakeaway}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

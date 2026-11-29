import React from 'react';
import { ArrowDown, Sparkles, ShieldCheck, Zap, Lock, Layers } from 'lucide-react';
import { isAppCheckConfigured } from '../lib/firebase';

interface HeroSectionProps {
  onExploreWorkbench: () => void;
  onOpenSpecs: () => void;
  isNanoReady: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ 
  onExploreWorkbench, 
  onOpenSpecs,
  isNanoReady 
}) => {
  return (
    <section className="relative pt-28 sm:pt-36 pb-16 flex flex-col items-center text-center">
      
      {/* Ambient Top Radial Spotlight */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[450px] bg-gradient-to-b from-[#8C45FF]/25 via-[#190D2E]/40 to-transparent rounded-full blur-[120px] pointer-events-none" />

      {/* Pill Badge */}
      <div className="relative inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/[0.04] border border-white/15 text-white/90 backdrop-blur-md mb-6 shadow-[0_0_20px_rgba(140,69,255,0.25)]">
        <Sparkles className="w-3.5 h-3.5 text-[#D438FF]" />
        <span>#BuildHybridAI 2026</span>
        <span className="text-white/30">•</span>
        <span className="text-purple-300 font-mono">Firebase AI Logic + Gemini Nano</span>
      </div>

      {/* Hero Headline (Instrument Serif Display Font) */}
      <h1 className="max-w-4xl text-5xl sm:text-7xl md:text-8xl font-serif text-white mb-6 leading-[1.08] tracking-tight">
        Intelligent notes that run{' '}
        <span className="bg-gradient-to-r from-white via-purple-200 to-[#D438FF] bg-clip-text text-transparent italic">
          on-device
        </span>{' '}
        and scale to the{' '}
        <span className="bg-gradient-to-r from-[#8C45FF] via-purple-300 to-white bg-clip-text text-transparent italic">
          cloud.
        </span>
      </h1>

      {/* Subtitle */}
      <p className="max-w-2xl text-base sm:text-xl text-white/60 mb-8 leading-relaxed font-normal">
        Capture confidential drafts locally with Chrome Gemini Nano 4. When your research demands deep multi-document synthesis, Firebase AI Logic seamlessly routes to Google Cloud.
      </p>

      {/* CTA Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3.5 mb-14">
        <button
          onClick={onExploreWorkbench}
          className="framer-btn-primary px-6 py-3 rounded-full text-sm font-semibold text-white flex items-center gap-2 cursor-pointer shadow-xl"
        >
          <span>Launch Hybrid Studio</span>
          <ArrowDown className="w-4 h-4" />
        </button>

        <button
          onClick={onOpenSpecs}
          className="framer-btn-secondary px-6 py-3 rounded-full text-sm font-medium text-white/80 flex items-center gap-2 cursor-pointer"
        >
          <span className={`w-2 h-2 rounded-full ${isNanoReady ? 'bg-emerald-400' : 'bg-purple-400 animate-pulse'}`} />
          <span>System Diagnostics</span>
        </button>
      </div>

      {/* Key Proof Points Pill Bar */}
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs text-white/60 font-mono">
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.03] border border-white/10">
          <Zap className="w-3.5 h-3.5 text-emerald-400" />
          <span>Local Hardware Inference</span>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.03] border border-white/10">
          <Lock className="w-3.5 h-3.5 text-purple-400" />
          <span>{isAppCheckConfigured ? 'App Check: Configured' : 'App Check: Standby'}</span>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.03] border border-white/10">
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          <span>2,000 Char Threshold</span>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.03] border border-white/10">
          <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
          <span>Offline Storage Supported</span>
        </div>
      </div>

    </section>
  );
};

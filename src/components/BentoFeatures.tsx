import React from 'react';
import { Zap, ShieldCheck, Sliders, Cpu, CloudRain, Lock } from 'lucide-react';

export const BentoFeatures: React.FC = () => {
  return (
    <section id="bento" className="w-full py-16 relative">
      {/* Dynamic ambient purple glow for Bento Section */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[750px] h-[550px] bg-gradient-to-r from-[#8C45FF]/20 via-[#D438FF]/15 to-[#4A208A]/25 rounded-full blur-[140px] pointer-events-none" />
      <div className="text-center max-w-2xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-white/[0.05] border border-white/10 text-purple-300 mb-3">
          <Cpu className="w-3.5 h-3.5 text-[#8C45FF]" />
          <span>Next-Generation Hybrid AI Architecture</span>
        </div>
        <h2 className="text-3xl sm:text-5xl md:text-6xl font-exchange text-white mb-4">
          Engineered for speed, privacy, and limitless context.
        </h2>
        <p className="text-sm sm:text-base text-white/60 leading-relaxed">
          Why choose between on-device latency and cloud intelligence? CortexNote automatically runs micro-tasks locally and scales complex synthesis to Google Cloud.
        </p>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Card 1 (Span 2) - On-Device Silcon Engine */}
        <div className="md:col-span-2 framer-purple-card rounded-3xl p-6 sm:p-8 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#8C45FF]/15 rounded-full blur-[90px] pointer-events-none" />
          
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-2xl bg-[#8C45FF]/20 border border-[#8C45FF]/40 flex items-center justify-center mb-6 text-[#D438FF] shadow-[0_0_20px_rgba(140,69,255,0.4)]">
              <Zap className="w-5 h-5 text-white" />
            </div>

            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-3">
              ⚡ Local DirectML / WebGPU
            </div>
            
            <h3 className="text-2xl sm:text-3xl font-exchange text-white mb-2">
              On-Device Gemini Nano 4
            </h3>
            <p className="text-sm text-white/60 max-w-lg mb-6 leading-relaxed">
              Processes sensitive clinical, legal, or personal drafts inside your browser sandbox. Zero tokens transmitted over the wire, 100% offline immunity, and sub-180ms time-to-first-token.
            </p>

            <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-2 text-white/70">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>Local Execution Latency:</span>
                <span className="text-emerald-300 font-bold">&lt; 180ms</span>
              </div>
              <div className="text-white/40">
                Hardware: Chrome DirectML / NPU
              </div>
            </div>
          </div>
        </div>

        {/* Card 2 - App Check Security Perimeter */}
        <div className="framer-purple-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
          <div className="w-10 h-10 rounded-2xl bg-[#371866] border border-[#4A208A] flex items-center justify-center mb-6 text-purple-300">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>

          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20 mb-3">
            <Lock className="w-3 h-3" /> App Check Attestation
          </div>

          <h3 className="text-xl sm:text-2xl font-exchange text-white mb-2">
            Zero-Trust Cloud Gate
          </h3>
          <p className="text-xs text-white/60 leading-relaxed mb-4">
            Protected by reCAPTCHA v3 cryptographic tokens and Firebase App Check. Abuse and replay attacks are dropped before reaching Gemini cloud quota.
          </p>

          <div className="mt-auto pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-white/50">
            <span>Debug Tokens</span>
            <span className="text-emerald-400 font-mono">Active for Judging</span>
          </div>
        </div>

        {/* Card 3 - Remote Config Dynamic Balancing */}
        <div className="framer-purple-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
          <div className="w-10 h-10 rounded-2xl bg-[#371866] border border-[#4A208A] flex items-center justify-center mb-6 text-purple-300">
            <Sliders className="w-5 h-5 text-white" />
          </div>

          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 mb-3">
            Firebase Remote Config
          </div>

          <h3 className="text-xl sm:text-2xl font-exchange text-white mb-2">
            Dynamic Threshold Routing
          </h3>
          <p className="text-xs text-white/60 leading-relaxed mb-4">
            Control the 2,000 character cutoff and fallback models on the fly from the Firebase Console without shipping app updates.
          </p>

          <div className="p-2.5 rounded-xl bg-black/40 border border-white/10 text-[11px] font-mono text-cyan-300 flex justify-between">
            <span>maxLocalCharLimit</span>
            <span>2,000 chars</span>
          </div>
        </div>

        {/* Card 4 (Span 2) - Cloud Deep Synthesis & Multi-Document */}
        <div className="md:col-span-2 framer-purple-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#D438FF]/10 rounded-full blur-[100px] pointer-events-none" />
          
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-2xl bg-[#D438FF]/20 border border-[#D438FF]/40 flex items-center justify-center mb-6 text-white shadow-[0_0_20px_rgba(212,56,255,0.4)]">
              <CloudRain className="w-5 h-5 text-white" />
            </div>

            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 mb-3">
              Google Cloud Gemini 2.0
            </div>

            <h3 className="text-2xl sm:text-3xl font-exchange text-white mb-2">
              Deep Multi-Document Synthesis
            </h3>
            <p className="text-sm text-white/60 max-w-xl mb-6 leading-relaxed">
              When documents exceed the on-device memory envelope or demand cross-source research, Firebase AI Logic seamlessly routes tasks to Google Cloud Gemini with automated streaming.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-black/40 border border-white/10">
                <div className="text-white/40 text-[10px] uppercase font-mono">Tokens</div>
                <div className="font-bold text-white text-sm">1M+ Context</div>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/10">
                <div className="text-white/40 text-[10px] uppercase font-mono">Backend</div>
                <div className="font-bold text-white text-sm">Google AI Logic</div>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/10">
                <div className="text-white/40 text-[10px] uppercase font-mono">Stream Type</div>
                <div className="font-bold text-white text-sm">Chunk-by-Chunk</div>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/10">
                <div className="text-white/40 text-[10px] uppercase font-mono">Storage</div>
                <div className="font-bold text-white text-sm">Firestore Ready</div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};

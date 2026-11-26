import React from 'react';
import { Zap, Cloud, BarChart3, CheckCircle2, XCircle, ShieldCheck } from 'lucide-react';

interface BenchmarkRow {
  dimension: string;
  onDevice: string;
  cloudGemini: string;
  legacyCloud: string;
  advantage: 'on-device' | 'cloud' | 'neutral';
}

export const BenchmarkComparison: React.FC = () => {
  const benchmarks: BenchmarkRow[] = [
    {
      dimension: 'Time-to-First-Token (TTFT)',
      onDevice: 'Direct on-device (DirectML)',
      cloudGemini: '850ms – 1,200ms',
      legacyCloud: '1,800ms – 3,200ms',
      advantage: 'on-device',
    },
    {
      dimension: 'Token Cost (Per 1k Drafts)',
      onDevice: '$0.00 (Zero Cloud Cost)',
      cloudGemini: '$0.15 (Optimized)',
      legacyCloud: '$1.40 (High)',
      advantage: 'on-device',
    },
    {
      dimension: 'Network Bandwidth Used',
      onDevice: '0 KB (Zero Packets)',
      cloudGemini: '12 KB – 45 KB',
      legacyCloud: '80 KB – 250 KB',
      advantage: 'on-device',
    },
    {
      dimension: 'Offline Availability',
      onDevice: '100% Operational',
      cloudGemini: 'Offline Queue Sync',
      legacyCloud: '0% (Throws Fatal Error)',
      advantage: 'on-device',
    },
    {
      dimension: 'Data Privacy Boundary',
      onDevice: 'Client Silicon / RAM Only',
      cloudGemini: 'App Check Attested',
      legacyCloud: 'Public WAN Ingress',
      advantage: 'on-device',
    },
    {
      dimension: 'Maximum Context Length',
      onDevice: '2,000 characters',
      cloudGemini: '1,000,000+ tokens',
      legacyCloud: '32,000 tokens',
      advantage: 'cloud',
    },
    {
      dimension: 'Multi-Document Reasoning',
      onDevice: 'Single Note Micro-Tasks',
      cloudGemini: 'Cross-Source Synthesis',
      legacyCloud: 'Manual Stitching',
      advantage: 'cloud',
    },
  ];

  return (
    <section className="w-full py-16 relative">
      {/* Background ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[750px] h-[500px] bg-[#8C45FF]/10 rounded-full blur-[150px] pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center text-center max-w-3xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-white/[0.04] border border-white/10 text-cyan-300 mb-3">
          <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
          <span>Empirical Performance Benchmarks</span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-exchange text-white mb-4">
          The hybrid advantage: validated by the numbers.
        </h2>
        <p className="text-sm sm:text-base text-white/60 leading-relaxed font-sans">
          See why running prompts on-device when local models are present and falling back to the cloud delivers the best latency, cost, and reach.
        </p>
      </div>

      {/* Benchmark Matrix Table */}
      <div className="relative z-10 max-w-4xl mx-auto rounded-3xl border border-white/10 bg-[#08080C]/90 backdrop-blur-xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm font-sans">
            <thead>
              <tr className="border-b border-white/10 bg-black/60 text-white/50 text-[11px] uppercase tracking-wider font-mono">
                <th className="py-4 px-6">Architectural Dimension</th>
                <th className="py-4 px-6 text-emerald-400">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Zap className="w-4 h-4" />
                    <span>Gemini Nano 4 (Edge)</span>
                  </div>
                </th>
                <th className="py-4 px-6 text-purple-300">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Cloud className="w-4 h-4 text-[#D438FF]" />
                    <span>Cloud Gemini 2.0</span>
                  </div>
                </th>
                <th className="py-4 px-6 text-white/40">Legacy Cloud-Only Apps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {benchmarks.map((row, i) => (
                <tr key={i} className="hover:bg-white/[0.02] transition">
                  {/* Dimension Name */}
                  <td className="py-4 px-6 font-medium text-white/90 font-mono text-xs">
                    {row.dimension}
                  </td>

                  {/* On-Device */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${
                        row.advantage === 'on-device' ? 'text-emerald-400 font-mono' : 'text-white/70'
                      }`}>
                        {row.onDevice}
                      </span>
                      {row.advantage === 'on-device' && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                    </div>
                  </td>

                  {/* Cloud Gemini */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${
                        row.advantage === 'cloud' ? 'text-purple-300 font-mono' : 'text-white/70'
                      }`}>
                        {row.cloudGemini}
                      </span>
                      {row.advantage === 'cloud' && (
                        <ShieldCheck className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                      )}
                    </div>
                  </td>

                  {/* Legacy Cloud Only */}
                  <td className="py-4 px-6 text-white/40">
                    <div className="flex items-center gap-2">
                      <span>{row.legacyCloud}</span>
                      {row.legacyCloud.includes('0%') && (
                        <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bottom Callout Bar */}
        <div className="p-4 bg-black/40 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50 font-mono">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Unified under 1 client SDK: <strong className="text-white">firebase/ai</strong></span>
          </div>
          <div>
            Dynamic threshold: <strong className="text-cyan-300">maxLocalCharLimit (2,000c)</strong>
          </div>
        </div>
      </div>
    </section>
  );
};

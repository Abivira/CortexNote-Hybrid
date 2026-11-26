import React, { useState } from 'react';
import { Stethoscope, Scale, Plane, GraduationCap, ShieldCheck, Zap, Lock, Database } from 'lucide-react';

interface UseCase {
  id: string;
  icon: React.ReactNode;
  category: string;
  badge: string;
  title: string;
  problem: string;
  solution: string;
  statNumber: string;
  statLabel: string;
}

export const IndustryUseCases: React.FC = () => {
  const [activeCaseId, setActiveCaseId] = useState('clinical');

  const useCases: UseCase[] = [
    {
      id: 'clinical',
      icon: <Stethoscope className="w-5 h-5 text-emerald-400" />,
      category: 'Healthcare & Clinical Care',
      badge: 'HIPAA & PHI Protected',
      title: 'Private Patient Triage & Clinical Intake',
      problem: 'Physicians spend 3+ hours daily on clinical documentation. Uploading raw patient intake transcripts to public cloud LLMs violates HIPAA and exposes Protected Health Information (PHI).',
      solution: 'Gemini Nano 4 processes patient vitals, diagnosis bullet points, and dosage plans directly inside browser RAM. Data never traverses the wire, guaranteeing zero external leakage.',
      statNumber: '100%',
      statLabel: 'Data Residency Guarantee',
    },
    {
      id: 'legal',
      icon: <Scale className="w-5 h-5 text-purple-400" />,
      category: 'Legal & Executive M&A',
      badge: 'Zero Token Leakage',
      title: 'Confidential M&A and Clause Extraction',
      problem: 'Corporate counsel and private equity partners negotiate multi-million dollar term sheets containing trade secrets that cannot be stored on third-party cloud prompt logs.',
      solution: 'Rapid deal notes and sensitive clause summaries execute on-device. When non-confidential public regulatory filings require cross-document reasoning, requests escalate to Google Cloud.',
      statNumber: '0 B',
      statLabel: 'Private Tokens Sent to Cloud',
    },
    {
      id: 'field',
      icon: <Plane className="w-5 h-5 text-cyan-400" />,
      category: 'Aviation & Field Engineering',
      badge: 'Air-Gapped Ready',
      title: 'Zero-Connectivity Inspection Logs',
      problem: 'Commercial flight crews, offshore marine engineers, and mining inspectors operate in air-gapped zones where cloud-dependent AI tools freeze and fail.',
      solution: 'CortexNote runs full summarization, action item extraction, and auto-tagging at 35,000 feet in airplane mode. Notes persist to IndexedDB and sync to Firestore once connection restores.',
      statNumber: '100%',
      statLabel: 'Offline Operation Capability',
    },
    {
      id: 'research',
      icon: <GraduationCap className="w-5 h-5 text-amber-400" />,
      category: 'Academic & Data Science',
      badge: 'Cost Optimized',
      title: 'Multi-Paper Deep Research Synthesis',
      problem: 'Researchers capture hundreds of daily micro-notes alongside massive research paper corpora, rapidly burning through costly cloud token limits.',
      solution: 'Quick reading notes distill locally on client silicon. Multi-paper synthesis automatically engages Google Cloud Gemini 2.0 with 1M+ context via Firebase AI Logic.',
      statNumber: '72%',
      statLabel: 'Cloud Inference Cost Savings',
    },
  ];

  const activeCase = useCases.find((c) => c.id === activeCaseId) || useCases[0];

  return (
    <section className="w-full py-16 relative">
      {/* Background ambient lighting */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-[#8C45FF]/15 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center text-center max-w-3xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-white/[0.04] border border-white/10 text-purple-300 mb-3">
          <ShieldCheck className="w-3.5 h-3.5 text-[#D438FF]" />
          <span>Real-World Impact & Target Personas</span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-exchange text-white mb-4">
          Solving genuine privacy & latency barriers at scale.
        </h2>
        <p className="text-sm sm:text-base text-white/60 leading-relaxed font-sans">
          Hybrid inference isn't just an optimization—it is the prerequisite for using generative AI in confidential, highly regulated, and connectivity-constrained industries.
        </p>
      </div>

      {/* Interactive Tabs & Showcase Card */}
      <div className="relative z-10 max-w-4xl mx-auto">
        
        {/* Category Selector Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {useCases.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveCaseId(item.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition cursor-pointer ${
                activeCaseId === item.id
                  ? 'framer-btn-primary text-white shadow-lg'
                  : 'framer-btn-secondary text-white/60 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.category}</span>
            </button>
          ))}
        </div>

        {/* Active Showcase Card */}
        <div className="framer-purple-card rounded-3xl p-6 sm:p-10 border border-white/10 relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Left Content (8 cols) */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono text-cyan-300 bg-cyan-950/40 border border-cyan-800/40 w-fit">
                <Lock className="w-3 h-3" />
                <span>{activeCase.badge}</span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-exchange text-white">
                {activeCase.title}
              </h3>

              <div className="flex flex-col gap-3 text-xs sm:text-sm leading-relaxed text-white/70 font-sans">
                <div className="p-3.5 rounded-2xl bg-black/40 border border-white/5">
                  <span className="text-rose-400 font-semibold font-mono text-xs block mb-1">
                    The Problem:
                  </span>
                  {activeCase.problem}
                </div>

                <div className="p-3.5 rounded-2xl bg-black/40 border border-white/5">
                  <span className="text-emerald-400 font-semibold font-mono text-xs block mb-1">
                    The Hybrid Solution:
                  </span>
                  {activeCase.solution}
                </div>
              </div>
            </div>

            {/* Right Metric Stat Card (4 cols) */}
            <div className="lg:col-span-4 p-6 rounded-2xl bg-black/60 border border-white/10 flex flex-col items-center justify-center text-center shadow-xl">
              <div className="w-12 h-12 rounded-2xl bg-[#8C45FF]/20 border border-[#8C45FF]/40 flex items-center justify-center text-[#D438FF] mb-3">
                <Zap className="w-6 h-6 text-white" />
              </div>

              <div className="text-4xl sm:text-5xl font-extrabold font-mono text-white mb-1">
                {activeCase.statNumber}
              </div>

              <div className="text-xs text-white/50 font-sans mb-4">
                {activeCase.statLabel}
              </div>

              <div className="w-full pt-3 border-t border-white/10 flex items-center justify-center gap-1.5 text-[11px] font-mono text-purple-300">
                <Database className="w-3 h-3 text-emerald-400" />
                <span>Firebase AI Logic Routing</span>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};

import React, { useState, useEffect } from 'react';
import { Sparkles, ChevronRight, X } from 'lucide-react';

const HYBRID_FACTS = [
  "💡 Did you know? Running Gemini Nano on-device consumes 0 cloud tokens and requires zero network bandwidth.",
  "⚡ Hardware acceleration: Direct on-device inference runs directly on client hardware with zero network round-trip delay.",
  "🔒 Privacy guarantee: In Local-only mode, notes and drafts remain strictly in local browser storage.",
  "✈️ Offline resilience: CortexNote maintains full local editing and on-device summarization without an active Wi-Fi connection.",
  "☁️ Hybrid synergy: Firebase AI Logic automatically routes from local Gemini Nano to Cloud Gemini for deep research.",
  "🛡️ Zero-trust edge: Firebase App Check cryptographically attests client integrity before touching cloud quota.",
  "📉 Cloud economics: Shifting daily short drafts to Gemini Nano avoids unnecessary cloud API billing for micro-interactions."
];

export const AmbientFactTicker: React.FC = () => {
  const [factIndex, setFactIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [fade, setFade] = useState(true);

  // Rotate fact gently on scroll (debounced)
  useEffect(() => {
    let lastScrollY = window.scrollY;
    let timeout: ReturnType<typeof setTimeout>;

    const handleScroll = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (Math.abs(window.scrollY - lastScrollY) > 180) {
          lastScrollY = window.scrollY;
          setFade(false);
          setTimeout(() => {
            setFactIndex((prev) => (prev + 1) % HYBRID_FACTS.length);
            setFade(true);
          }, 200);
        }
      }, 150);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(timeout);
    };
  }, []);

  // Also auto-rotate every 14 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setFactIndex((prev) => (prev + 1) % HYBRID_FACTS.length);
        setFade(true);
      }, 200);
    }, 14000);
    return () => clearInterval(interval);
  }, []);

  if (!isVisible) return null;

  return (
    <aside 
      aria-label="Hybrid AI Fact"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-xl w-[92%] sm:w-auto pointer-events-auto"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-2 rounded-full border border-white/15 bg-black/80 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.8)] text-xs text-white/80">
        
        <div className="flex items-center gap-2 overflow-hidden">
          <Sparkles className="w-3.5 h-3.5 text-[#D438FF] shrink-0" />
          <span 
            className={`font-medium tracking-tight truncate transition-opacity duration-300 ${
              fade ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {HYBRID_FACTS[factIndex]}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 pl-2 border-l border-white/10 text-white/40">
          <button
            onClick={() => {
              setFade(false);
              setTimeout(() => {
                setFactIndex((prev) => (prev + 1) % HYBRID_FACTS.length);
                setFade(true);
              }, 150);
            }}
            className="hover:text-white p-0.5 rounded transition cursor-pointer"
            title="Next Fun Fact"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsVisible(false)}
            className="hover:text-white p-0.5 rounded transition cursor-pointer"
            title="Dismiss Ticker"
          >
            <X className="w-3 h-3" />
          </button>
        </div>

      </div>
    </aside>
  );
};

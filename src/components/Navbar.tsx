import React from 'react';
import { Sparkles, ArrowUpRight, User, LogIn, Check } from 'lucide-react';
import { type UserProfile } from '../services/auth';

const GithubIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

interface NavbarProps {
  onScrollToWorkbench: () => void;
  onOpenSpecs: () => void;
  isNanoReady: boolean;
  user: UserProfile;
  onGoogleSignIn: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  onScrollToWorkbench, 
  onOpenSpecs,
  isNanoReady,
  user,
  onGoogleSignIn,
}) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-4 pt-4 sm:pt-6 pointer-events-none">
      <nav className="max-w-5xl mx-auto rounded-full border border-white/15 bg-black/70 backdrop-blur-2xl px-4 sm:px-6 py-2.5 flex items-center justify-between shadow-[0_10px_35px_rgba(0,0,0,0.8)] pointer-events-auto">
        {/* Logo & Squircle */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-b from-[#8C45FF] to-[#4A208A] shadow-[0_0_15px_rgba(140,69,255,0.6)]">
            <Sparkles className="w-4 h-4 text-white" />
            <div className="absolute inset-0 rounded-xl border border-white/40" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-exchange text-lg tracking-wide text-white">
              CortexNote
            </span>
            <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full bg-white/[0.08] text-white/70 border border-white/10">
              Hybrid AI
            </span>
          </div>
        </div>

        {/* Center Links (Framer Style) */}
        <div className="hidden md:flex items-center gap-5 text-xs font-medium text-white/70">
          <button 
            onClick={onScrollToWorkbench}
            className="hover:text-white transition cursor-pointer"
          >
            Workspace
          </button>
          <button 
            onClick={onOpenSpecs}
            className="hover:text-white transition cursor-pointer flex items-center gap-1.5"
          >
            <span>Telemetry</span>
            <span className={`w-1.5 h-1.5 rounded-full ${isNanoReady ? 'bg-emerald-400' : 'bg-purple-400 animate-pulse'}`} />
          </button>
          <a 
            href="#bento" 
            className="hover:text-white transition"
          >
            Capabilities
          </a>
        </div>

        {/* Right Section: Auth Badge & CTA */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* User Auth Profile Badge */}
          {user.isAnonymous ? (
            <button
              onClick={onGoogleSignIn}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] text-white/80 border border-white/10 transition cursor-pointer"
              title="Click to upgrade to Google Account sync"
            >
              <User className="w-3 h-3 text-purple-400" />
              <span className="hidden sm:inline">Guest</span>
              <span className="text-[10px] text-purple-300 font-mono flex items-center gap-0.5 border-l border-white/10 pl-1.5">
                <LogIn className="w-2.5 h-2.5" /> Link Google
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="truncate max-w-[100px]">{user.displayName || 'Google User'}</span>
            </div>
          )}

          <a 
            href="https://github.com/Abivira/CortexNote-Hybrid" 
            target="_blank" 
            rel="noreferrer"
            className="p-2 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition"
            title="GitHub Repository"
          >
            <GithubIcon className="w-4 h-4" />
          </a>

          <button
            onClick={onScrollToWorkbench}
            className="framer-btn-primary px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold text-white flex items-center gap-1 cursor-pointer"
          >
            <span>Open Studio</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </nav>
    </header>
  );
};

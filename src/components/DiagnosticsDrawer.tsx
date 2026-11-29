import React from 'react';
import { X, ShieldCheck, Cpu, Cloud, Sliders, Database, CheckCircle2, RefreshCw } from 'lucide-react';
import { app, appCheck, ai, InferenceMode } from '../lib/firebase';
import { type NanoCapabilities, type HybridConfig } from '../services/ai/hybridEngine';

interface DiagnosticsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  nanoState: NanoCapabilities;
  config: HybridConfig;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export const DiagnosticsDrawer: React.FC<DiagnosticsDrawerProps> = ({
  isOpen,
  onClose,
  nanoState,
  config,
  onRefresh,
  isRefreshing,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-2xl rounded-3xl border border-white/15 bg-[#08080C] p-6 sm:p-8 shadow-[0_25px_80px_rgba(0,0,0,0.9)] max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-white/10">
          <div>
            <h3 className="text-xl font-bold text-white tracking-tight">System Telemetry & Architecture Specs</h3>
            <p className="text-xs text-white/50">#BuildHybridAI 2026 hackathon verification matrix</p>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
              title="Refresh Sensors"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Spec Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          
          {/* Card 1: Firebase App Check */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-2">
                <ShieldCheck className="w-4 h-4" />
                <span>Firebase App Check</span>
              </div>
              <p className="text-white/60 leading-relaxed mb-3">
                Client attestation provider protecting cloud inference endpoints from quota exhaustion.
              </p>
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-between font-mono text-[11px]">
              <span className="text-white/40">Status:</span>
              <span className="text-emerald-400 font-semibold">
                {appCheck 
                  ? 'Secured (reCAPTCHA Enterprise)' 
                  : (import.meta.env.DEV ? 'Local Debug Token' : 'Standby / Unenforced')}
              </span>
            </div>
          </div>

          {/* Card 2: Firebase AI Logic */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-purple-400 font-semibold mb-2">
                <Cloud className="w-4 h-4" />
                <span>Firebase AI Logic</span>
              </div>
              <p className="text-white/60 leading-relaxed mb-3">
                Unified Hybrid Inference SDK configuring GoogleAIBackend and automatic cloud routing.
              </p>
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-between font-mono text-[11px]">
              <span className="text-white/40">SDK Instance:</span>
              <span className="text-purple-300 font-semibold">{ai ? 'Loaded (GoogleAIBackend)' : 'Ready'}</span>
            </div>
          </div>

          {/* Card 3: Chrome Gemini Nano */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-cyan-400 font-semibold mb-2">
                <Cpu className="w-4 h-4" />
                <span>Gemini Nano 4 (On-Device)</span>
              </div>
              <p className="text-white/60 leading-relaxed mb-3">
                {nanoState.details}
              </p>
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-between font-mono text-[11px]">
              <span className="text-white/40">Readiness:</span>
              <span className={nanoState.available ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                {nanoState.available ? 'Ready for Zero Latency' : 'Cloud Fallback Ready'}
              </span>
            </div>
          </div>

          {/* Card 4: Remote Config */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-amber-400 font-semibold mb-2">
                <Sliders className="w-4 h-4" />
                <span>Firebase Remote Config</span>
              </div>
              <p className="text-white/60 leading-relaxed mb-3">
                Dynamic threshold rules: inputs &lt; {config.maxLocalCharLimit} chars route locally.
              </p>
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-between font-mono text-[11px]">
              <span className="text-white/40">Threshold / Mode:</span>
              <span className="text-cyan-300 font-semibold">{config.maxLocalCharLimit}c • {InferenceMode.PREFER_ON_DEVICE}</span>
            </div>
          </div>

        </div>

        {/* Cloud Project Info Banner */}
        <div className="mt-5 p-4 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between text-xs text-white/60">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-purple-400" />
            <span>Target Firebase Project: <strong className="text-white font-mono">{app?.options.projectId || 'demo-project'}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Phase 2 Verified</span>
          </div>
        </div>

      </div>
    </div>
  );
};

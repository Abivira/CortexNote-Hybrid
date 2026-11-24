import React, { useState } from 'react';
import { X, Sliders, RefreshCw, Zap, Cloud, CheckCircle2, Database } from 'lucide-react';
import { getHybridConfig, type HybridConfig } from '../services/ai/hybridEngine';
import { remoteConfig } from '../lib/firebase';
import { fetchAndActivate } from 'firebase/remote-config';

interface RemoteConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDeviceRunCount: number;
  cloudRunCount: number;
}

export const RemoteConfigModal: React.FC<RemoteConfigModalProps> = ({
  isOpen,
  onClose,
  onDeviceRunCount,
  cloudRunCount,
}) => {
  const [config, setConfig] = useState<HybridConfig>(getHybridConfig());
  const [isFetching, setIsFetching] = useState(false);
  const [fetchStatus, setFetchStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFetchLatest = async () => {
    setIsFetching(true);
    setFetchStatus(null);
    try {
      if (remoteConfig) {
        await fetchAndActivate(remoteConfig);
        setConfig(getHybridConfig());
        setFetchStatus('Successfully activated live Remote Config rules from Firebase!');
      } else {
        setConfig(getHybridConfig());
        setFetchStatus('Loaded current dynamic client thresholds (Development mode).');
      }
    } catch (err) {
      setFetchStatus(`Fetch note: Using active parameters (${err instanceof Error ? err.message : String(err)})`);
    } finally {
      setIsFetching(false);
    }
  };

  const totalRuns = onDeviceRunCount + cloudRunCount;
  const onDevicePercent = totalRuns > 0 ? Math.round((onDeviceRunCount / totalRuns) * 100) : 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-xl rounded-3xl border border-white/15 bg-[#08080C] p-6 sm:p-8 shadow-[0_25px_80px_rgba(0,0,0,0.9)]">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#8C45FF]/20 border border-[#8C45FF]/40 flex items-center justify-center text-[#D438FF]">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                Remote Config & Hybrid Analytics
              </h3>
              <p className="text-xs text-white/50">
                Dynamic threshold routing & session telemetry
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Session Hybrid Analytics Counters */}
        <div className="mb-6 p-4 rounded-2xl bg-white/[0.03] border border-white/10">
          <div className="text-xs font-semibold text-white/70 uppercase tracking-wider mb-3">
            Session Workload Distribution
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs mb-3">
            <div className="p-3 rounded-xl bg-black/50 border border-emerald-500/20">
              <div className="flex items-center gap-1.5 text-emerald-400 font-semibold mb-1">
                <Zap className="w-3.5 h-3.5" />
                <span>On-Device (Nano 4)</span>
              </div>
              <div className="text-2xl font-bold text-white font-mono">{onDeviceRunCount}</div>
              <div className="text-[10px] text-white/40 mt-0.5">Zero cloud token cost</div>
            </div>

            <div className="p-3 rounded-xl bg-black/50 border border-purple-500/20">
              <div className="flex items-center gap-1.5 text-purple-300 font-semibold mb-1">
                <Cloud className="w-3.5 h-3.5" />
                <span>Cloud Fallback</span>
              </div>
              <div className="text-2xl font-bold text-white font-mono">{cloudRunCount}</div>
              <div className="text-[10px] text-white/40 mt-0.5">Deep context synthesis</div>
            </div>
          </div>

          {/* Efficiency Bar */}
          <div className="flex items-center justify-between text-[11px] text-white/60 mb-1">
            <span>On-Device Privacy Ratio</span>
            <span className="font-mono text-emerald-300 font-semibold">{onDevicePercent}% Local</span>
          </div>
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-emerald-500 to-[#8C45FF] transition-all duration-500" 
              style={{ width: `${onDevicePercent}%` }}
            />
          </div>
        </div>

        {/* Active Remote Config Rules */}
        <div className="flex flex-col gap-2.5 mb-6 text-xs font-mono">
          <div className="p-3 rounded-xl bg-black/60 border border-white/10 flex items-center justify-between">
            <span className="text-white/60">maxLocalCharLimit:</span>
            <span className="text-cyan-300 font-bold">{config.maxLocalCharLimit.toLocaleString()} characters</span>
          </div>

          <div className="p-3 rounded-xl bg-black/60 border border-white/10 flex items-center justify-between">
            <span className="text-white/60">preferOnDevice:</span>
            <span className="text-emerald-400 font-bold">{String(config.preferOnDevice)}</span>
          </div>

          <div className="p-3 rounded-xl bg-black/60 border border-white/10 flex items-center justify-between">
            <span className="text-white/60">cloudFallbackModel:</span>
            <span className="text-purple-300 font-bold">{config.cloudFallbackModel}</span>
          </div>
        </div>

        {fetchStatus && (
          <div className="mb-4 p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{fetchStatus}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <div className="flex items-center gap-1.5 text-[11px] text-white/40">
            <Database className="w-3.5 h-3.5" />
            <span>Updates dynamically without app redeploy</span>
          </div>

          <button
            onClick={handleFetchLatest}
            disabled={isFetching}
            className="framer-btn-primary px-4 py-2 rounded-full text-xs font-semibold text-white flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Fetch Latest Config</span>
          </button>
        </div>

      </div>
    </div>
  );
};

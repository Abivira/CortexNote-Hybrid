import React from 'react';
import { CheckCircle2, AlertCircle, Clock, ShieldCheck, Cpu, Cloud, Database, Sliders } from 'lucide-react';

interface StatusCardProps {
  title: string;
  category: 'security' | 'ai' | 'hardware' | 'config' | 'database';
  status: 'active' | 'warning' | 'pending';
  description: string;
  metric?: string;
  badgeText?: string;
}

export const SystemStatusCard: React.FC<StatusCardProps> = ({
  title,
  category,
  status,
  description,
  metric,
  badgeText,
}) => {
  const getIcon = () => {
    switch (category) {
      case 'security':
        return <ShieldCheck className="w-5 h-5 text-emerald-400" />;
      case 'ai':
        return <Cloud className="w-5 h-5 text-indigo-400" />;
      case 'hardware':
        return <Cpu className="w-5 h-5 text-cyan-400" />;
      case 'config':
        return <Sliders className="w-5 h-5 text-amber-400" />;
      case 'database':
        return <Database className="w-5 h-5 text-blue-400" />;
    }
  };

  const getStatusBadge = () => {
    if (status === 'active') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {badgeText || 'Initialized'}
        </span>
      );
    }
    if (status === 'warning') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <AlertCircle className="w-3.5 h-3.5" />
          {badgeText || 'Fallback Mode'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-500/10 text-slate-400 border border-slate-500/20">
        <Clock className="w-3.5 h-3.5 animate-spin" />
        {badgeText || 'Checking...'}
      </span>
    );
  };

  return (
    <div className="flex flex-col justify-between p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md hover:border-slate-700/80 transition-all duration-300 shadow-lg shadow-black/20">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/50">
            {getIcon()}
          </div>
          {getStatusBadge()}
        </div>
        <h3 className="font-semibold text-slate-100 text-base mb-1">{title}</h3>
        <p className="text-sm text-slate-400 leading-relaxed">{description}</p>
      </div>

      {metric && (
        <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
          <span>Configured Parameter</span>
          <span className="font-mono text-cyan-300 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-800/30">
            {metric}
          </span>
        </div>
      )}
    </div>
  );
};

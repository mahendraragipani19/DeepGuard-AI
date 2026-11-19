import React from 'react';

interface StatusBadgeProps {
  status: 'real' | 'manipulated' | 'suspicious' | 'safe' | 'analyzing' | 'offline' | 'online';
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label, size = 'md' }) => {
  const styles = {
    real: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    safe: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    manipulated: 'bg-rose-500/10 text-rose-400 border-rose-500/30 shadow-crimson-glow',
    suspicious: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    analyzing: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30 animate-pulse',
    online: 'bg-teal-500/10 text-teal-300 border-teal-500/30',
    offline: 'bg-slate-700/30 text-slate-400 border-slate-700',
  };

  const dots = {
    real: 'bg-emerald-400',
    safe: 'bg-emerald-400',
    manipulated: 'bg-rose-400',
    suspicious: 'bg-amber-400',
    analyzing: 'bg-cyan-400 animate-ping',
    online: 'bg-teal-400',
    offline: 'bg-slate-500',
  };

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3.5 py-1.5 font-medium',
  };

  const displayLabel = label || status.toUpperCase();

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono tracking-wider transition-all ${
        styles[status]
      } ${sizeClasses[size]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} />
      {displayLabel}
    </span>
  );
};

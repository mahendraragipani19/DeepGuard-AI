import React from 'react';
import { ShieldAlert, Activity, Cpu } from 'lucide-react';
import { ServiceHealth } from '../../types';

interface NavbarProps {
  health: ServiceHealth | null;
  activeTab: string;
}

export const Navbar: React.FC<NavbarProps> = ({ health, activeTab }) => {
  const isHealthy = health?.services.gateway.status === 'healthy';
  const isAiConnected = health?.services.aiService.status === 'connected';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-cyan-500/10 bg-navy-950/80 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-lg bg-navy-850 border border-cyan-500/30 text-cyan-400 shadow-cyan-glow">
            <ShieldAlert className="h-6 w-6" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-lg font-bold tracking-wider text-slate-100">
                DEEP<span className="text-cyan-400">GUARD</span>
              </span>
              <span className="rounded bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-mono font-medium text-cyan-400 border border-cyan-500/20">
                v1.0-MCA
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Deepfake Detection and Explainable AI
            </p>
          </div>
        </div>

        {/* Center Breadcrumb */}
        <div className="hidden md:flex items-center gap-2 text-xs font-mono text-slate-400">
          <span className="text-slate-600">SYS://</span>
          <span className="text-cyan-400 uppercase tracking-widest">{activeTab.replace('-', ' ')}</span>
        </div>

        {/* Status Indicators & Quick Actions */}
        <div className="flex items-center gap-4">
          {/* AI Engine Status */}
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-800 bg-navy-850/80 px-3 py-1 text-xs font-mono">
            <Cpu className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-slate-300">AI Service:</span>
            <span
              className={`flex items-center gap-1 font-semibold ${
                isAiConnected ? 'text-teal-400' : 'text-amber-400'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isAiConnected ? 'bg-teal-400' : 'bg-amber-400 animate-pulse'
                }`}
              />
              {isAiConnected ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>

          {/* Gateway Status */}
          <div className="flex items-center gap-2 rounded-full border border-slate-800 bg-navy-850/80 px-3 py-1 text-xs font-mono">
            <Activity className="h-3.5 w-3.5 text-blue-400" />
            <span className="text-slate-300">Gateway:</span>
            <span
              className={`font-semibold ${
                isHealthy ? 'text-teal-400' : 'text-rose-400'
              }`}
            >
              {isHealthy ? 'ONLINE' : 'DOWN'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

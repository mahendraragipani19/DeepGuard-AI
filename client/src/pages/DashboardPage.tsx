import React, { useState, useEffect } from 'react';
import {
  Activity, Image, Video, Camera, Shield,
  AlertCircle, Database, Cpu
} from 'lucide-react';
import { checkSystemHealth, fetchScanHistory } from '../services/api';
import { ServiceHealth, ScanRecord } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';

interface DashboardPageProps {
  onNavigate?: (tab: string) => void;
  health?: ServiceHealth | null;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate, health: propHealth }) => {
  const [health, setHealth]   = useState<ServiceHealth | null>(propHealth || null);
  const [scans, setScans]     = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [h, s] = await Promise.allSettled([
          checkSystemHealth(),
          fetchScanHistory(),
        ]);
        if (h.status === 'fulfilled') setHealth(h.value);
        if (s.status === 'fulfilled') setScans((s.value as any).records ?? s.value ?? []);
      } catch {
        setError('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const counts = {
    images:      scans.filter(s => s.media_type === 'image').length,
    videos:      scans.filter(s => s.media_type === 'video').length,
    webcam:      scans.filter(s => s.media_type === 'webcam').length,
    manipulated: scans.filter(s => s.predicted_class === 'manipulated').length,
  };

  const aiStatus  = health?.services?.aiService?.status;
  const dbStatus  = health?.services?.database?.status;

  const StatCard = ({ icon: Icon, label, value, color }: any) => (
    <div className="glass-panel rounded-xl p-5 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="h-5 w-5 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-100 font-mono">{loading ? '—' : value}</p>
        <p className="text-xs text-slate-400 font-mono">{label}</p>
      </div>
    </div>
  );

  const StatusDot = ({ status }: { status: string }) => (
    <span className={`inline-block w-2 h-2 rounded-full mr-2 ${
      status === 'connected' || status === 'healthy' ? 'bg-green-400' :
      status === 'disconnected' || status === 'error' ? 'bg-red-400' : 'bg-amber-400'
    }`} />
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-xl font-bold font-mono tracking-wider text-slate-100 flex items-center gap-2">
          <Activity className="h-5 w-5 text-cyan-400" />
          <span>CONTROL CENTER & DETECTION HUB</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">Live telemetry, active inference counts, and recent forensic analysis activity.</p>
      </div>

      {error && (
        <div className="glass-panel rounded-lg p-4 border border-amber-500/30 flex items-center gap-3">
          <AlertCircle className="h-4 w-4 text-amber-400 flex-shrink-0" />
          <p className="text-xs text-amber-300">{error}</p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Image}   label="Images Analyzed"     value={counts.images}      color="bg-blue-600" />
        <StatCard icon={Video}   label="Videos Analyzed"     value={counts.videos}      color="bg-violet-600" />
        <StatCard icon={Camera}  label="Webcam Sessions"     value={counts.webcam}      color="bg-teal-600" />
        <StatCard icon={Shield}  label="Manipulated Detected" value={counts.manipulated} color="bg-red-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Scans */}
        <div className="lg:col-span-2 glass-panel rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-mono font-bold text-slate-300 uppercase tracking-wider">Recent Forensic Scans</h2>
          {loading ? (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-10 bg-slate-800/60 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : scans.length === 0 ? (
            <div className="text-center py-8">
              <Shield className="h-8 w-8 text-slate-600 mx-auto mb-2" />
              <p className="text-sm text-slate-500">No scans logged yet. Upload media to begin classification.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-500 font-mono border-b border-slate-800">
                    <th className="text-left pb-2">Time</th>
                    <th className="text-left pb-2">Filename</th>
                    <th className="text-left pb-2">Media</th>
                    <th className="text-left pb-2">Verdict</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {scans.slice(0, 6).map(scan => (
                    <tr key={scan._id} className="text-slate-300">
                      <td className="py-2 font-mono text-slate-500">
                        {new Date(scan.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-2 max-w-[140px] truncate">{scan.filename}</td>
                      <td className="py-2">
                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 font-mono uppercase">{scan.media_type}</span>
                      </td>
                      <td className="py-2">
                        <StatusBadge status={scan.predicted_class} label={scan.predicted_class} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {scans.length > 0 && onNavigate && (
            <button
              onClick={() => onNavigate('scan-history')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-mono"
            >
              View complete scan audit log →
            </button>
          )}
        </div>

        {/* System Status */}
        <div className="glass-panel rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-mono font-bold text-slate-300 uppercase tracking-wider">System Infrastructure</h2>

          {loading ? (
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => <div key={i} className="h-12 bg-slate-800/60 rounded-lg animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-slate-900/50 rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-mono text-slate-400 flex items-center">
                    <Cpu className="h-3 w-3 mr-1 text-purple-400" /> AI SERVICE
                  </span>
                  <span className={`text-xs font-mono font-semibold ${aiStatus === 'connected' ? 'text-green-400' : 'text-red-400'}`}>
                    <StatusDot status={aiStatus || ''} />{aiStatus || 'offline'}
                  </span>
                </div>
                {health?.services?.aiService?.details?.device && (
                  <p className="text-[11px] font-mono text-slate-500">Device: {health.services.aiService.details.device.toUpperCase()}</p>
                )}
                {health?.services?.aiService?.details?.active_model && (
                  <p className="text-[11px] font-mono text-slate-500 truncate">Model: {health.services.aiService.details.active_model}</p>
                )}
              </div>

              <div className="bg-slate-900/50 rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-mono text-slate-400 flex items-center">
                    <Database className="h-3 w-3 mr-1 text-teal-400" /> DATABASE
                  </span>
                  <span className={`text-xs font-mono font-semibold ${dbStatus === 'connected' ? 'text-green-400' : 'text-amber-400'}`}>
                    <StatusDot status={dbStatus || ''} />{dbStatus || 'offline'}
                  </span>
                </div>
                {health?.services?.database?.target && (
                  <p className="text-[11px] font-mono text-slate-500">{health.services.database.target}</p>
                )}
              </div>
            </div>
          )}

          {/* Quick actions */}
          {onNavigate && (
            <div className="border-t border-slate-800 pt-3 space-y-2">
              <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Quick Launch</p>
              {[
                { label: 'Analyze Static Image', path: 'image-analysis',  icon: Image },
                { label: 'Analyze Video Timeline', path: 'video-analysis',  icon: Video },
                { label: 'Real-time Webcam', path: 'webcam-analysis', icon: Camera },
              ].map(({ label, path, icon: Icon }) => (
                <button
                  key={path}
                  onClick={() => onNavigate(path)}
                  className="w-full flex items-center gap-2 text-xs font-mono text-slate-300 hover:text-cyan-400 bg-slate-900/50 hover:bg-slate-800 rounded-lg px-3 py-2 transition-all"
                >
                  <Icon className="h-3.5 w-3.5 text-cyan-400" /> {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

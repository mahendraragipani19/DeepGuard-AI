import React, { useState, useEffect } from 'react';
import { ShieldCheck, RefreshCw, Cpu, Database, Server, CheckCircle2, XCircle, AlertTriangle, HardDrive, Terminal } from 'lucide-react';
import { checkSystemHealth, fetchModelsList } from '../services/api';
import { ServiceHealth, ModelInfo } from '../types';

export const SystemHealthPage: React.FC = () => {
  const [health, setHealth] = useState<ServiceHealth | null>(null);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchHealth = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [hRes, mRes] = await Promise.allSettled([
        checkSystemHealth(),
        fetchModelsList(),
      ]);
      if (hRes.status === 'fulfilled') {
        setHealth(hRes.value);
      }
      if (mRes.status === 'fulfilled') {
        setModels(mRes.value || []);
      }
      setLastUpdated(new Date());
    } catch {
      setErrorMessage('Unable to reach backend gateway on port 5000.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const aiService = health?.services?.aiService;
  const dbService = health?.services?.database;
  const sysInfo = aiService?.details?.system_info;

  const StatusIcon = ({ status }: { status?: string }) => {
    if (status === 'connected' || status === 'healthy' || status === 'ok') {
      return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
    }
    if (status === 'disconnected' || status === 'error' || status === 'unreachable') {
      return <XCircle className="h-4 w-4 text-red-400" />;
    }
    return <AlertTriangle className="h-4 w-4 text-amber-400" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold font-mono tracking-wider text-slate-100 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-cyan-400" />
            <span>INFRASTRUCTURE HEALTH & ENVIRONMENT DIAGNOSTICS</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time status monitoring of Express gateway, FastAPI computer vision inference microservice, and MongoDB.
          </p>
        </div>
        <button
          onClick={fetchHealth}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-xs font-mono text-cyan-400 hover:text-cyan-300 transition-colors self-start md:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Status</span>
        </button>
      </div>

      {errorMessage && (
        <div className="glass-panel rounded-lg p-3 border border-red-500/30 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-400 flex-shrink-0" />
          <p className="text-xs text-red-300 font-mono">{errorMessage}</p>
        </div>
      )}

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Node Gateway */}
        <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-200 font-mono text-sm font-semibold">
              <Server className="h-4 w-4 text-cyan-400" />
              <span>Backend Gateway</span>
            </div>
            <StatusIcon status={health?.services?.gateway?.status} />
          </div>
          <div className="space-y-1.5 text-xs font-mono text-slate-400">
            <div className="flex justify-between">
              <span>Status:</span>
              <span className="text-emerald-400 font-semibold">{health?.services?.gateway?.status || 'Unknown'}</span>
            </div>
            <div className="flex justify-between">
              <span>Port:</span>
              <span className="text-slate-200">{health?.services?.gateway?.port || 5000}</span>
            </div>
            <div className="flex justify-between">
              <span>Environment:</span>
              <span className="text-slate-200">{health?.environment || 'development'}</span>
            </div>
            <div className="flex justify-between">
              <span>Uptime:</span>
              <span className="text-slate-200">{health?.uptimeSeconds ? `${health.uptimeSeconds}s` : '—'}</span>
            </div>
          </div>
        </div>

        {/* AI Service */}
        <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-200 font-mono text-sm font-semibold">
              <Cpu className="h-4 w-4 text-purple-400" />
              <span>AI Inference Service</span>
            </div>
            <StatusIcon status={aiService?.status} />
          </div>
          <div className="space-y-1.5 text-xs font-mono text-slate-400">
            <div className="flex justify-between">
              <span>Status:</span>
              <span className={`font-semibold ${aiService?.status === 'connected' ? 'text-emerald-400' : 'text-red-400'}`}>
                {aiService?.status || 'Offline'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Target:</span>
              <span className="text-slate-200 truncate max-w-[140px]">{aiService?.url || 'http://localhost:8000'}</span>
            </div>
            <div className="flex justify-between">
              <span>Hardware Device:</span>
              <span className="text-cyan-400 uppercase font-semibold">{aiService?.details?.device || 'cpu'}</span>
            </div>
            <div className="flex justify-between">
              <span>Active Model:</span>
              <span className="text-slate-200">{aiService?.details?.active_model || 'None (no checkpoint)'}</span>
            </div>
          </div>
        </div>

        {/* MongoDB */}
        <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-200 font-mono text-sm font-semibold">
              <Database className="h-4 w-4 text-teal-400" />
              <span>Database Storage</span>
            </div>
            <StatusIcon status={dbService?.status} />
          </div>
          <div className="space-y-1.5 text-xs font-mono text-slate-400">
            <div className="flex justify-between">
              <span>Status:</span>
              <span className={`font-semibold ${dbService?.status === 'connected' ? 'text-emerald-400' : 'text-amber-400'}`}>
                {dbService?.status || 'disconnected'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Database Engine:</span>
              <span className="text-slate-200">{dbService?.target || 'Local MongoDB 8.0'}</span>
            </div>
            <div className="flex justify-between">
              <span>Audit Persistence:</span>
              <span className="text-slate-200">{dbService?.status === 'connected' ? 'Active' : 'Offline / In-Memory'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Model Checkpoint Inventory */}
      <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-4">
        <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-cyan-400" />
          <span>Local Model Checkpoint Inventory</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {models.length > 0 ? (
            models.map((m) => (
              <div key={m.model_name} className="bg-slate-900/60 rounded-lg p-4 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-xs font-bold text-slate-200">{m.model_name}</h3>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${m.checkpoint_exists ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30'}`}>
                    {m.checkpoint_exists ? 'Checkpoint Ready' : 'Checkpoint Missing'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">{m.description}</p>
                <div className="text-[10px] font-mono text-slate-500 truncate">
                  Path: {m.checkpoint_path}
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-2 py-4 text-center text-xs text-slate-500 font-mono">
              Model inventory unavailable. Ensure AI service is running on port 8000.
            </div>
          )}
        </div>
      </div>

      {/* System Hardware Diagnostics */}
      {sysInfo && (
        <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-3">
          <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Terminal className="h-4 w-4 text-cyan-400" />
            <span>Python & Host Diagnostics</span>
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
            <div className="bg-slate-900/40 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 block text-[10px]">Python Runtime</span>
              <span className="text-slate-200 font-semibold">{sysInfo.python_version}</span>
            </div>
            <div className="bg-slate-900/40 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 block text-[10px]">Host Architecture</span>
              <span className="text-slate-200 font-semibold truncate block">{sysInfo.platform}</span>
            </div>
            <div className="bg-slate-900/40 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 block text-[10px]">Logical CPU Cores</span>
              <span className="text-slate-200 font-semibold">{sysInfo.cpu_count}</span>
            </div>
            <div className="bg-slate-900/40 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 block text-[10px]">CUDA GPU Acceleration</span>
              <span className={sysInfo.cuda_available ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
                {sysInfo.cuda_available ? 'Enabled' : 'Disabled (CPU Mode)'}
              </span>
            </div>
          </div>
        </div>
      )}

      <p className="text-[11px] font-mono text-slate-500 text-right">
        Auto-refreshes every 30 seconds · Last synchronized: {lastUpdated.toLocaleTimeString()}
      </p>
    </div>
  );
};

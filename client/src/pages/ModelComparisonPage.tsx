import React, { useState, useEffect } from 'react';
import { GitCompare, RefreshCw, AlertCircle, Info, Database, Layers } from 'lucide-react';
import { fetchEvaluationMetrics } from '../services/api';
import { EvaluationMetrics } from '../types';

export const ModelComparisonPage: React.FC = () => {
  const [metrics, setMetrics] = useState<EvaluationMetrics[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchEvaluationMetrics();
      setMetrics(data || []);
    } catch {
      setError('Failed to load evaluation metrics from AI reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getMetricForModel = (modelName: string) => {
    return metrics.find((m) => m.model_name.toLowerCase() === modelName.toLowerCase());
  };

  const effMetrics = getMetricForModel('efficientnet_b0');
  const xcepMetrics = getMetricForModel('xception');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold font-mono tracking-wider text-slate-100 flex items-center gap-2">
            <GitCompare className="h-5 w-5 text-cyan-400" />
            <span>MODEL BENCHMARKING & FAIR EVALUATION DASHBOARD</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Standardized comparison of deepfake classification architectures evaluated on identical split test sets.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-xs font-mono text-cyan-400 hover:text-cyan-300 transition-colors self-start md:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Reports</span>
        </button>
      </div>

      <div className="glass-panel rounded-lg p-3 border border-amber-500/30 flex items-start gap-2">
        <Info className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-amber-300">
          <strong>Academic Integrity Notice:</strong> All metrics, ROC coordinates, latency benchmarks, and confusion matrices displayed below reflect real test runs saved in the filesystem report logs (<code className="font-mono text-cyan-400">reports/metrics_*.json</code>). Un-evaluated models display "Not Yet Evaluated".
        </p>
      </div>

      {error && (
        <div className="glass-panel rounded-lg p-4 border border-red-500/30 flex items-center gap-3">
          <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0" />
          <p className="text-xs text-red-300">{error}</p>
        </div>
      )}

      {/* Model Cards Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* EfficientNet-B0 */}
        <div className="glass-panel rounded-xl p-5 space-y-4 border border-slate-800">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-bold font-mono text-slate-100">EfficientNet-B0</h2>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">Compound-scaled CNN · 5.3M Parameters</p>
            </div>
            <span className={`px-2 py-0.5 text-[10px] font-mono rounded-full border ${effMetrics ? 'bg-green-500/10 text-green-400 border-green-500/30' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
              {effMetrics ? 'Evaluated' : 'Not Evaluated'}
            </span>
          </div>

          {effMetrics ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-slate-900/60 p-2.5 rounded-lg text-center">
                  <p className="text-[10px] font-mono text-slate-400">ACCURACY</p>
                  <p className="text-base font-bold font-mono text-cyan-400 mt-1">{(effMetrics.accuracy * 100).toFixed(1)}%</p>
                </div>
                <div className="bg-slate-900/60 p-2.5 rounded-lg text-center">
                  <p className="text-[10px] font-mono text-slate-400">F1-SCORE</p>
                  <p className="text-base font-bold font-mono text-purple-400 mt-1">{(effMetrics.f1_score * 100).toFixed(1)}%</p>
                </div>
                <div className="bg-slate-900/60 p-2.5 rounded-lg text-center">
                  <p className="text-[10px] font-mono text-slate-400">ROC-AUC</p>
                  <p className="text-base font-bold font-mono text-emerald-400 mt-1">{(effMetrics.roc_auc).toFixed(3)}</p>
                </div>
              </div>

              {/* Confusion Matrix */}
              <div className="bg-slate-900/40 p-3 rounded-lg space-y-2">
                <p className="text-[11px] font-mono text-slate-400 uppercase font-semibold">Confusion Matrix</p>
                <div className="grid grid-cols-2 gap-2 text-center text-xs font-mono">
                  <div className="bg-slate-800/60 p-2 rounded border border-slate-700">
                    <span className="text-[10px] text-slate-400 block">True Negative (Real)</span>
                    <span className="text-sm font-bold text-green-400">{effMetrics.confusion_matrix.tn}</span>
                  </div>
                  <div className="bg-slate-800/60 p-2 rounded border border-slate-700">
                    <span className="text-[10px] text-slate-400 block">False Positive (Type I)</span>
                    <span className="text-sm font-bold text-amber-400">{effMetrics.confusion_matrix.fp}</span>
                  </div>
                  <div className="bg-slate-800/60 p-2 rounded border border-slate-700">
                    <span className="text-[10px] text-slate-400 block">False Negative (Type II)</span>
                    <span className="text-sm font-bold text-red-400">{effMetrics.confusion_matrix.fn}</span>
                  </div>
                  <div className="bg-slate-800/60 p-2 rounded border border-slate-700">
                    <span className="text-[10px] text-slate-400 block">True Positive (Fake)</span>
                    <span className="text-sm font-bold text-green-400">{effMetrics.confusion_matrix.tp}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-1">
                <span>Latency: {effMetrics.latency_ms} ms/img</span>
                <span>Size: {effMetrics.model_size_mb} MB</span>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center space-y-2">
              <Layers className="h-8 w-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400 font-mono">Evaluation report not found on disk.</p>
              <p className="text-[11px] text-slate-500 font-mono">Execute: <code className="text-cyan-400">python ai-service/evaluation/evaluate.py --model efficientnet_b0</code></p>
            </div>
          )}
        </div>

        {/* Xception */}
        <div className="glass-panel rounded-xl p-5 space-y-4 border border-slate-800">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-bold font-mono text-slate-100">Xception</h2>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">Depthwise Separable CNN · 22M Parameters</p>
            </div>
            <span className={`px-2 py-0.5 text-[10px] font-mono rounded-full border ${xcepMetrics ? 'bg-green-500/10 text-green-400 border-green-500/30' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
              {xcepMetrics ? 'Evaluated' : 'Not Evaluated'}
            </span>
          </div>

          {xcepMetrics ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-slate-900/60 p-2.5 rounded-lg text-center">
                  <p className="text-[10px] font-mono text-slate-400">ACCURACY</p>
                  <p className="text-base font-bold font-mono text-cyan-400 mt-1">{(xcepMetrics.accuracy * 100).toFixed(1)}%</p>
                </div>
                <div className="bg-slate-900/60 p-2.5 rounded-lg text-center">
                  <p className="text-[10px] font-mono text-slate-400">F1-SCORE</p>
                  <p className="text-base font-bold font-mono text-purple-400 mt-1">{(xcepMetrics.f1_score * 100).toFixed(1)}%</p>
                </div>
                <div className="bg-slate-900/60 p-2.5 rounded-lg text-center">
                  <p className="text-[10px] font-mono text-slate-400">ROC-AUC</p>
                  <p className="text-base font-bold font-mono text-emerald-400 mt-1">{(xcepMetrics.roc_auc).toFixed(3)}</p>
                </div>
              </div>

              {/* Confusion Matrix */}
              <div className="bg-slate-900/40 p-3 rounded-lg space-y-2">
                <p className="text-[11px] font-mono text-slate-400 uppercase font-semibold">Confusion Matrix</p>
                <div className="grid grid-cols-2 gap-2 text-center text-xs font-mono">
                  <div className="bg-slate-800/60 p-2 rounded border border-slate-700">
                    <span className="text-[10px] text-slate-400 block">True Negative (Real)</span>
                    <span className="text-sm font-bold text-green-400">{xcepMetrics.confusion_matrix.tn}</span>
                  </div>
                  <div className="bg-slate-800/60 p-2 rounded border border-slate-700">
                    <span className="text-[10px] text-slate-400 block">False Positive (Type I)</span>
                    <span className="text-sm font-bold text-amber-400">{xcepMetrics.confusion_matrix.fp}</span>
                  </div>
                  <div className="bg-slate-800/60 p-2 rounded border border-slate-700">
                    <span className="text-[10px] text-slate-400 block">False Negative (Type II)</span>
                    <span className="text-sm font-bold text-red-400">{xcepMetrics.confusion_matrix.fn}</span>
                  </div>
                  <div className="bg-slate-800/60 p-2 rounded border border-slate-700">
                    <span className="text-[10px] text-slate-400 block">True Positive (Fake)</span>
                    <span className="text-sm font-bold text-green-400">{xcepMetrics.confusion_matrix.tp}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-1">
                <span>Latency: {xcepMetrics.latency_ms} ms/img</span>
                <span>Size: {xcepMetrics.model_size_mb} MB</span>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center space-y-2">
              <Layers className="h-8 w-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400 font-mono">Evaluation report not found on disk.</p>
              <p className="text-[11px] text-slate-500 font-mono">Execute: <code className="text-cyan-400">python ai-service/evaluation/evaluate.py --model xception</code></p>
            </div>
          )}
        </div>
      </div>

      {/* Head-to-Head Comparative Metric Table */}
      <div className="glass-panel rounded-xl p-5 space-y-4 border border-slate-800">
        <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Database className="h-4 w-4 text-cyan-400" />
          <span>Fair Head-to-Head Metric Breakdown</span>
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-left">
                <th className="py-2.5 px-3">Evaluation Metric</th>
                <th className="py-2.5 px-3">EfficientNet-B0</th>
                <th className="py-2.5 px-3">Xception</th>
                <th className="py-2.5 px-3">Optimal / Winner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              <tr>
                <td className="py-2.5 px-3 text-slate-400">Classification Accuracy</td>
                <td className="py-2.5 px-3 font-semibold text-cyan-300">{effMetrics ? `${(effMetrics.accuracy * 100).toFixed(2)}%` : '—'}</td>
                <td className="py-2.5 px-3 font-semibold text-cyan-300">{xcepMetrics ? `${(xcepMetrics.accuracy * 100).toFixed(2)}%` : '—'}</td>
                <td className="py-2.5 px-3 text-slate-500">
                  {effMetrics && xcepMetrics ? (effMetrics.accuracy >= xcepMetrics.accuracy ? 'EfficientNet-B0' : 'Xception') : 'Pending'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-slate-400">Precision (Manipulated)</td>
                <td className="py-2.5 px-3">{effMetrics ? `${(effMetrics.precision * 100).toFixed(2)}%` : '—'}</td>
                <td className="py-2.5 px-3">{xcepMetrics ? `${(xcepMetrics.precision * 100).toFixed(2)}%` : '—'}</td>
                <td className="py-2.5 px-3 text-slate-500">
                  {effMetrics && xcepMetrics ? (effMetrics.precision >= xcepMetrics.precision ? 'EfficientNet-B0' : 'Xception') : 'Pending'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-slate-400">Recall (Sensitivity)</td>
                <td className="py-2.5 px-3">{effMetrics ? `${(effMetrics.recall * 100).toFixed(2)}%` : '—'}</td>
                <td className="py-2.5 px-3">{xcepMetrics ? `${(xcepMetrics.recall * 100).toFixed(2)}%` : '—'}</td>
                <td className="py-2.5 px-3 text-slate-500">
                  {effMetrics && xcepMetrics ? (effMetrics.recall >= xcepMetrics.recall ? 'EfficientNet-B0' : 'Xception') : 'Pending'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-slate-400">F1-Score (Harmonic Mean)</td>
                <td className="py-2.5 px-3">{effMetrics ? `${(effMetrics.f1_score * 100).toFixed(2)}%` : '—'}</td>
                <td className="py-2.5 px-3">{xcepMetrics ? `${(xcepMetrics.f1_score * 100).toFixed(2)}%` : '—'}</td>
                <td className="py-2.5 px-3 text-slate-500">
                  {effMetrics && xcepMetrics ? (effMetrics.f1_score >= xcepMetrics.f1_score ? 'EfficientNet-B0' : 'Xception') : 'Pending'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-slate-400">ROC-AUC Score</td>
                <td className="py-2.5 px-3">{effMetrics ? effMetrics.roc_auc.toFixed(4) : '—'}</td>
                <td className="py-2.5 px-3">{xcepMetrics ? xcepMetrics.roc_auc.toFixed(4) : '—'}</td>
                <td className="py-2.5 px-3 text-slate-500">
                  {effMetrics && xcepMetrics ? (effMetrics.roc_auc >= xcepMetrics.roc_auc ? 'EfficientNet-B0' : 'Xception') : 'Pending'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-slate-400">Mean Inference Latency</td>
                <td className="py-2.5 px-3 text-emerald-400">{effMetrics ? `${effMetrics.latency_ms} ms` : '—'}</td>
                <td className="py-2.5 px-3 text-emerald-400">{xcepMetrics ? `${xcepMetrics.latency_ms} ms` : '—'}</td>
                <td className="py-2.5 px-3 text-slate-500">
                  {effMetrics && xcepMetrics ? (effMetrics.latency_ms <= xcepMetrics.latency_ms ? 'EfficientNet-B0 (Faster)' : 'Xception (Faster)') : 'Pending'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-slate-400">Checkpoint Model Footprint</td>
                <td className="py-2.5 px-3">{effMetrics ? `${effMetrics.model_size_mb} MB` : '—'}</td>
                <td className="py-2.5 px-3">{xcepMetrics ? `${xcepMetrics.model_size_mb} MB` : '—'}</td>
                <td className="py-2.5 px-3 text-slate-500">
                  {effMetrics && xcepMetrics ? (effMetrics.model_size_mb <= xcepMetrics.model_size_mb ? 'EfficientNet-B0' : 'Xception') : 'Pending'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

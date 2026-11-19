import React, { useState, useEffect } from 'react';
import { History, Trash2, Filter, Image, Video, Camera, AlertCircle, X } from 'lucide-react';
import { fetchScanHistory, deleteScanRecord } from '../services/api';
import { ScanRecord } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';

export const ScanHistoryPage: React.FC = () => {
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'image' | 'video' | 'webcam'>('all');
  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data: any = await fetchScanHistory();
      const records = Array.isArray(data) ? data : (data?.records || []);
      setScans(records);
    } catch {
      setError('Failed to fetch scan history. Ensure MongoDB is active.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this scan entry from audit history?')) return;
    setIsDeleting(id);
    try {
      await deleteScanRecord(id);
      setScans((prev) => prev.filter((s) => s._id !== id));
      if (selectedScan?._id === id) {
        setSelectedScan(null);
      }
    } catch {
      alert('Failed to delete scan record.');
    } finally {
      setIsDeleting(null);
    }
  };

  const filteredScans = scans.filter((s) => {
    if (filterType === 'all') return true;
    return s.media_type === filterType;
  });

  const getMediaIcon = (type: string) => {
    switch (type) {
      case 'video': return <Video className="h-4 w-4 text-violet-400" />;
      case 'webcam': return <Camera className="h-4 w-4 text-teal-400" />;
      default: return <Image className="h-4 w-4 text-blue-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold font-mono tracking-wider text-slate-100 flex items-center gap-2">
            <History className="h-5 w-5 text-cyan-400" />
            <span>SECURITY AUDIT & SCAN HISTORY</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Persisted metadata records of analyzed media, classification estimates, and inference metrics.
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-2 bg-slate-900/60 p-1 rounded-lg border border-slate-800 self-start md:self-auto">
          <Filter className="h-3.5 w-3.5 text-slate-400 ml-2" />
          {(['all', 'image', 'video', 'webcam'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1 rounded text-xs font-mono capitalize transition-all ${
                filterType === t
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="glass-panel rounded-lg p-4 border border-amber-500/30 flex items-center gap-3">
          <AlertCircle className="h-4 w-4 text-amber-400 flex-shrink-0" />
          <p className="text-xs text-amber-300">{error}</p>
        </div>
      )}

      {/* History Table */}
      <div className="glass-panel rounded-xl overflow-hidden border border-slate-800">
        {loading ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-mono text-slate-400">Loading audit records from database...</p>
          </div>
        ) : filteredScans.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <History className="h-10 w-10 text-slate-600 mx-auto" />
            <p className="text-sm font-mono text-slate-400">No recorded scans match the selected filter.</p>
            <p className="text-xs text-slate-500 font-mono">Run an image, video, or webcam analysis to populate records.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/40 text-slate-400">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Media</th>
                  <th className="py-3 px-4">Filename / Source</th>
                  <th className="py-3 px-4">Classification</th>
                  <th className="py-3 px-4">Manipulated %</th>
                  <th className="py-3 px-4">Model</th>
                  <th className="py-3 px-4">Latency</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {filteredScans.map((scan) => (
                  <tr
                    key={scan._id}
                    onClick={() => setSelectedScan(scan)}
                    className="hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 text-slate-400">
                      {new Date(scan.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'medium' })}
                    </td>
                    <td className="py-3 px-4">
                      <span className="flex items-center gap-1.5 uppercase font-semibold text-[11px]">
                        {getMediaIcon(scan.media_type)}
                        <span>{scan.media_type}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 max-w-[180px] truncate font-medium text-slate-200">
                      {scan.filename}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={scan.predicted_class} label={scan.predicted_class} />
                    </td>
                    <td className="py-3 px-4 font-semibold text-red-400">
                      {(scan.manipulated_probability * 100).toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-slate-400">{scan.model_name}</td>
                    <td className="py-3 px-4 text-slate-500">{scan.processing_time_ms ? `${scan.processing_time_ms.toFixed(0)} ms` : '—'}</td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleDelete(scan._id, e)}
                        disabled={isDeleting === scan._id}
                        className="p-1.5 hover:bg-red-500/20 text-slate-400 hover:text-red-400 rounded transition-colors"
                        title="Delete audit entry"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedScan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="glass-panel rounded-xl max-w-lg w-full p-6 space-y-4 border border-slate-700 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                {getMediaIcon(selectedScan.media_type)}
                <h3 className="font-mono text-sm font-bold text-slate-100 uppercase">
                  Scan Forensic Record Details
                </h3>
              </div>
              <button
                onClick={() => setSelectedScan(null)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <div className="grid grid-cols-2 gap-3 bg-slate-900/60 p-3 rounded-lg">
                <div>
                  <span className="text-slate-500 block">Record ID</span>
                  <span className="text-slate-300 truncate block">{selectedScan._id}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Timestamp</span>
                  <span className="text-slate-300">{new Date(selectedScan.created_at).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Filename</span>
                  <span className="text-slate-300 truncate block">{selectedScan.filename}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Media Type</span>
                  <span className="text-slate-300 uppercase">{selectedScan.media_type}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-900/60 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Predicted Class:</span>
                  <StatusBadge status={selectedScan.predicted_class} label={selectedScan.predicted_class.toUpperCase()} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Manipulated Probability:</span>
                  <span className="text-red-400 font-bold">{(selectedScan.manipulated_probability * 100).toFixed(2)}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Real Probability:</span>
                  <span className="text-green-400 font-bold">{(selectedScan.real_probability * 100).toFixed(2)}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Inference Architecture:</span>
                  <span className="text-cyan-400">{selectedScan.model_name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Processing Time:</span>
                  <span className="text-slate-300">{selectedScan.processing_time_ms ? `${selectedScan.processing_time_ms.toFixed(0)} ms` : 'N/A'}</span>
                </div>
              </div>

              {selectedScan.aggregation_rule && (
                <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <span className="text-[10px] text-blue-400 uppercase font-semibold block mb-1">Video Aggregation Rule</span>
                  <p className="text-slate-300 text-[11px]">{selectedScan.aggregation_rule}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setSelectedScan(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

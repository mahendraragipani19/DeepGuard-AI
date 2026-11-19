import React, { useState, useRef } from 'react';
import { Video, Upload, AlertCircle, ChevronDown, X, Shield, AlertTriangle, Info } from 'lucide-react';
import { detectVideoFile } from '../services/api';
import { VideoDetectionResult } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';

const MAX_SIZE = 100 * 1024 * 1024;
const ALLOWED  = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/avi'];

export const VideoAnalysisPage: React.FC = () => {
  const fileRef = useRef<HTMLInputElement>(null);

  const [file, setFile]           = useState<File | null>(null);
  const [model, setModel]         = useState('efficientnet_b0');
  const [interval, setInterval_]  = useState(1.0);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult]       = useState<VideoDetectionResult | null>(null);
  const [error, setError]         = useState<string | null>(null);

  const handleFile = (f: File) => {
    setResult(null); setError(null);
    if (!ALLOWED.includes(f.type)) { setError('Unsupported format. Use MP4, MOV, or AVI.'); return; }
    if (f.size > MAX_SIZE) { setError('File exceeds 100 MB limit.'); return; }
    setFile(f);
  };

  const analyze = async () => {
    if (!file) return;
    setAnalyzing(true); setError(null); setResult(null);
    try {
      setResult(await detectVideoFile(file, interval, model));
    } catch (err: any) {
      const d = err?.response?.data;
      if (err?.response?.status === 503) {
        setError('Model not ready. Train the model first — see README.');
      } else {
        setError(typeof d === 'string' ? d : d?.detail || d?.message || 'Analysis failed.');
      }
    } finally { setAnalyzing(false); }
  };

  const fakeColor = (p: number) =>
    p >= 0.7 ? 'bg-red-500' : p >= 0.5 ? 'bg-amber-500' : 'bg-green-500';

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-xl font-bold font-mono tracking-wider text-slate-100 flex items-center gap-2">
          <Video className="h-5 w-5 text-cyan-400" />
          <span>VIDEO FRAME ANALYZER</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Frame-by-frame video deepfake analysis with configurable OpenCV temporal sampling.
        </p>
      </div>

      {/* Upload + Config */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div
            className="glass-panel rounded-xl p-6 border-2 border-dashed border-slate-700 hover:border-cyan-500/50 text-center cursor-pointer transition-all space-y-3"
            onClick={() => fileRef.current?.click()}
          >
            <input ref={fileRef} type="file" className="hidden" accept="video/mp4,video/quicktime,video/x-msvideo"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            {file ? (
              <div className="space-y-2">
                <Video className="h-8 w-8 text-cyan-400 mx-auto" />
                <p className="text-xs font-mono text-slate-200 truncate">{file.name}</p>
                <p className="text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
                <button className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 mx-auto font-mono"
                  onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); }}>
                  <X className="h-3 w-3" /> Remove
                </button>
              </div>
            ) : (
              <>
                <Upload className="h-8 w-8 text-slate-500 mx-auto" />
                <p className="text-sm text-slate-300">Click or drag video to upload</p>
                <p className="text-xs text-slate-500 font-mono">MP4 · MOV · AVI · Max 100 MB · Max 3 min</p>
              </>
            )}
          </div>

          <div className="glass-panel rounded-lg p-4 space-y-2">
            <label className="text-xs font-mono text-slate-400 uppercase">Detection Architecture</label>
            <div className="relative">
              <select value={model} onChange={(e) => setModel(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 appearance-none focus:outline-none focus:border-cyan-500">
                <option value="efficientnet_b0">EfficientNet-B0</option>
                <option value="xception">Xception</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div className="glass-panel rounded-lg p-4 space-y-2">
            <div className="flex justify-between">
              <label className="text-xs font-mono text-slate-400 uppercase">Temporal Sampling Interval</label>
              <span className="text-xs font-mono text-cyan-400">{interval.toFixed(1)}s</span>
            </div>
            <input type="range" min={0.5} max={5} step={0.5} value={interval}
              onChange={(e) => setInterval_(parseFloat(e.target.value))}
              className="w-full accent-cyan-500" />
            <p className="text-[11px] text-slate-500 font-mono">Samples 1 frame every {interval.toFixed(1)} seconds of playback</p>
          </div>

          <button onClick={analyze} disabled={!file || analyzing}
            className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-sm font-bold text-white font-mono tracking-wider transition-all flex items-center justify-center gap-2">
            {analyzing
              ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> ANALYZING TIMELINE...</>
              : <><Video className="h-4 w-4" /> ANALYZE VIDEO</>}
          </button>

          {error && (
            <div className="glass-panel rounded-lg p-4 border border-red-500/30 flex items-start gap-3">
              <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-red-300">{error}</p>
            </div>
          )}
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-4">
          {!result && !analyzing && (
            <div className="glass-panel rounded-xl p-8 text-center space-y-3">
              <Shield className="h-10 w-10 text-slate-700 mx-auto" />
              <p className="text-slate-500 text-sm">Upload a video to inspect extracted temporal frame predictions.</p>
            </div>
          )}
          {analyzing && (
            <div className="glass-panel rounded-xl p-8 text-center space-y-3">
              <div className="w-10 h-10 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-cyan-400 text-sm font-mono">Sampling frames and running inference...</p>
              <p className="text-slate-500 text-xs font-mono">Longer videos on CPU may require a short duration</p>
            </div>
          )}
          {result && (
            <div className="space-y-4">
              {/* Verdict */}
              <div className="glass-panel rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-mono font-bold text-slate-300 uppercase">Aggregated Video Verdict</h2>
                  <StatusBadge status={result.video_predicted_class} label={result.video_predicted_class.toUpperCase()} />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  {[
                    { label: 'Duration',    value: `${result.duration_sec.toFixed(1)}s` },
                    { label: 'Frames Sampled', value: result.total_frames_sampled },
                    { label: 'Flagged Frames', value: result.flagged_frames_count },
                    { label: 'Elapsed',     value: `${result.processing_time_ms.toFixed(0)} ms` },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-slate-900/50 rounded-lg p-2">
                      <p className="text-slate-500 font-mono text-[10px]">{label.toUpperCase()}</p>
                      <p className="text-slate-200 font-mono mt-0.5">{value}</p>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400 font-mono">Aggregated Fake Score (95th percentile)</span>
                    <span className="font-mono text-slate-200">{(result.video_fake_probability * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-700 ${fakeColor(result.video_fake_probability)}`}
                      style={{ width: `${result.video_fake_probability * 100}%` }} />
                  </div>
                </div>

                <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <Info className="h-4 w-4 text-blue-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-300">{result.aggregation_rule}</p>
                </div>
              </div>

              {/* Frame timeline */}
              <div className="glass-panel rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-mono font-bold text-slate-300 uppercase">Frame Timeline</h3>
                <div className="flex flex-wrap gap-1">
                  {result.frames.map((f) => (
                    <div key={f.frame_index}
                      title={`${f.timestamp_sec.toFixed(1)}s: ${(f.manipulated_probability * 100).toFixed(0)}% fake`}
                      className={`w-3 h-6 rounded-sm cursor-help transition-all hover:scale-150 ${
                        f.status === 'failed' ? 'bg-slate-600' :
                        f.manipulated_probability >= 0.7 ? 'bg-red-500' :
                        f.manipulated_probability >= 0.5 ? 'bg-amber-500' : 'bg-green-500'
                      }`} />
                  ))}
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500 font-mono">
                  <span className="flex items-center gap-1"><span className="w-3 h-3 bg-green-500 rounded-sm inline-block"/> Real</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 bg-amber-500 rounded-sm inline-block"/> Borderline</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 bg-red-500 rounded-sm inline-block"/> Manipulated</span>
                </div>
              </div>

              {/* Frame thumbnails */}
              {result.frames.some(f => f.thumbnail_base64) && (
                <div className="glass-panel rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-mono font-bold text-slate-300 uppercase">Sampled Frame Thumbnails</h3>
                  <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                    {result.frames.filter(f => f.thumbnail_base64).slice(0, 24).map((f) => (
                      <div key={f.frame_index} className="relative group">
                        <img
                          src={`data:image/jpeg;base64,${f.thumbnail_base64}`}
                          alt={`Frame at ${f.timestamp_sec}s`}
                          className={`w-full rounded border-2 ${
                            f.manipulated_probability >= 0.5 ? 'border-red-500/60' : 'border-green-500/30'
                          }`}
                        />
                        <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-[9px] text-center font-mono text-white px-0.5 rounded-b opacity-0 group-hover:opacity-100 transition-opacity">
                          {f.timestamp_sec.toFixed(1)}s
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                <AlertTriangle className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-300">
                  Video-level verdict is derived via statistical percentile aggregation. It does not constitute legal proof of authenticity.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

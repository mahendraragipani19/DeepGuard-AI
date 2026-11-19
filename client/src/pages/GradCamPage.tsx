import React, { useState, useRef, useCallback } from 'react';
import { Eye, Upload, AlertCircle, ChevronDown, X, AlertTriangle, Info } from 'lucide-react';
import { requestGradCamExplanation } from '../services/api';
import { GradCamResult } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 15 * 1024 * 1024;

type View = 'original' | 'heatmap' | 'overlay';

export const GradCamPage: React.FC = () => {
  const fileRef = useRef<HTMLInputElement>(null);

  const [file, setFile]           = useState<File | null>(null);
  const [preview, setPreview]     = useState<string | null>(null);
  const [model, setModel]         = useState('efficientnet_b0');
  const [targetClass, setTargetClass] = useState<'manipulated' | 'real'>('manipulated');
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState<GradCamResult | null>(null);
  const [error, setError]         = useState<string | null>(null);
  const [view, setView]           = useState<View>('overlay');
  const [dragging, setDragging]   = useState(false);

  const handleFile = useCallback((f: File) => {
    setResult(null); setError(null);
    if (!ALLOWED.includes(f.type)) { setError('Unsupported type. Use JPEG, PNG, or WEBP.'); return; }
    if (f.size > MAX_SIZE) { setError('File exceeds 15 MB.'); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }, []);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const generate = async () => {
    if (!file) return;
    setLoading(true); setError(null); setResult(null);
    try {
      setResult(await requestGradCamExplanation(file, undefined, model));
    } catch (err: any) {
      const d = err?.response?.data;
      if (err?.response?.status === 503) setError('Model not ready. Train the model first.');
      else setError(d?.detail || d?.message || 'Grad-CAM generation failed.');
    } finally { setLoading(false); }
  };

  const getViewSrc = (): string | null => {
    if (!result) return null;
    if (view === 'original') return `data:image/png;base64,${result.original_image_base64}`;
    if (view === 'heatmap')  return `data:image/png;base64,${result.heatmap_base64}`;
    return `data:image/png;base64,${result.overlay_base64}`;
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-xl font-bold font-mono tracking-wider text-slate-100 flex items-center gap-2">
          <Eye className="h-5 w-5 text-purple-400" /> GRAD-CAM EXPLAINABILITY
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Visualise which image regions influenced the model's decision.
        </p>
      </div>

      <div className="glass-panel rounded-lg p-3 border border-amber-500/30 flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-amber-300">
          Grad-CAM highlights receptive fields influencing the model's decision.
          It indicates decision <strong>salience</strong>, NOT forensic proof of pixel manipulation.
          Heatmaps can be misleading — always interpret critically.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload + Config */}
        <div className="space-y-4">
          <div
            className={`glass-panel rounded-xl p-6 border-2 border-dashed transition-all text-center cursor-pointer space-y-3
              ${dragging ? 'border-purple-400 bg-purple-500/5' : 'border-slate-700 hover:border-purple-500/50'}`}
            onClick={() => fileRef.current?.click()}
            onDrop={onDrop}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
          >
            <input ref={fileRef} type="file" className="hidden" accept="image/jpeg,image/png,image/webp"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            {preview ? (
              <div className="relative inline-block">
                <img src={preview} alt="Preview" className="max-h-40 mx-auto rounded-lg object-contain" />
                <button className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1"
                  onClick={(e) => { e.stopPropagation(); setFile(null); setPreview(null); setResult(null); }}>
                  <X className="h-3 w-3 text-white" />
                </button>
              </div>
            ) : (
              <>
                <Upload className="h-8 w-8 text-slate-500 mx-auto" />
                <p className="text-sm text-slate-300">Drag & drop or click</p>
                <p className="text-xs text-slate-500 font-mono">PNG · JPG · WEBP · Max 15 MB</p>
              </>
            )}
          </div>

          <div className="glass-panel rounded-lg p-4 space-y-2">
            <label className="text-xs font-mono text-slate-400 uppercase">Model</label>
            <div className="relative">
              <select value={model} onChange={(e) => setModel(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 appearance-none focus:outline-none focus:border-purple-500">
                <option value="efficientnet_b0">EfficientNet-B0 · layer: features.8</option>
                <option value="xception">Xception · layer: exit_flow</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div className="glass-panel rounded-lg p-4 space-y-2">
            <label className="text-xs font-mono text-slate-400 uppercase">Explain Class</label>
            <div className="flex gap-2">
              {(['manipulated', 'real'] as const).map((cls) => (
                <button key={cls} onClick={() => setTargetClass(cls)}
                  className={`flex-1 py-1.5 text-xs font-mono rounded-lg border transition-all ${
                    targetClass === cls
                      ? cls === 'manipulated'
                        ? 'border-red-500 bg-red-500/20 text-red-300'
                        : 'border-green-500 bg-green-500/20 text-green-300'
                      : 'border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}>
                  {cls}
                </button>
              ))}
            </div>
          </div>

          <button onClick={generate} disabled={!file || loading}
            className="w-full py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-sm font-bold text-white font-mono tracking-wider transition-all flex items-center justify-center gap-2">
            {loading
              ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> GENERATING...</>
              : <><Eye className="h-4 w-4" /> GENERATE GRAD-CAM</>}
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
          {!result && !loading && (
            <div className="glass-panel rounded-xl p-8 text-center space-y-3">
              <Eye className="h-10 w-10 text-slate-700 mx-auto" />
              <p className="text-slate-500 text-sm">Upload an image and generate a Grad-CAM explanation.</p>
            </div>
          )}
          {loading && (
            <div className="glass-panel rounded-xl p-8 text-center space-y-3">
              <div className="w-10 h-10 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-purple-400 text-sm font-mono">Generating heatmap...</p>
            </div>
          )}
          {result && (
            <div className="space-y-4">
              {/* Prediction summary */}
              <div className="glass-panel rounded-xl p-4 flex items-center gap-4 flex-wrap">
                <div>
                  <p className="text-xs text-slate-500 font-mono">PREDICTION</p>
                  <StatusBadge status={result.predicted_class} label={result.predicted_class.toUpperCase()} />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-mono">REAL PROB</p>
                  <p className="text-sm font-mono text-green-400">{(result.real_probability * 100).toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-mono">FAKE PROB</p>
                  <p className="text-sm font-mono text-red-400">{(result.manipulated_probability * 100).toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-mono">MODEL</p>
                  <p className="text-sm font-mono text-slate-200">{result.model_name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-mono">LAYER</p>
                  <p className="text-sm font-mono text-slate-200">{result.target_layer}</p>
                </div>
              </div>

              {/* View toggle */}
              <div className="flex gap-2">
                {(['original', 'heatmap', 'overlay'] as View[]).map((v) => (
                  <button key={v} onClick={() => setView(v)}
                    className={`px-4 py-1.5 text-xs font-mono rounded-lg border transition-all ${
                      view === v
                        ? 'border-purple-500 bg-purple-500/20 text-purple-300'
                        : 'border-slate-700 text-slate-400 hover:border-slate-600'
                    }`}>
                    {v.charAt(0).toUpperCase() + v.slice(1)}
                  </button>
                ))}
              </div>

              {/* Image display */}
              <div className="glass-panel rounded-xl p-4">
                <img
                  src={getViewSrc() || ''}
                  alt={`Grad-CAM ${view}`}
                  className="w-full max-h-96 object-contain rounded-lg"
                />
                <p className="text-xs text-slate-500 font-mono text-center mt-2 capitalize">
                  {view} view — explaining class: <span className="text-purple-400">{targetClass}</span>
                </p>
              </div>

              <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <Info className="h-4 w-4 text-blue-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-300">{result.explanation_note}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

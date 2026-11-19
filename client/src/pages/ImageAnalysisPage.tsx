import React, { useState, useRef, useCallback } from 'react';
import { Image, Upload, AlertCircle, Clock, Cpu, ChevronDown, X, Eye, Shield, AlertTriangle } from 'lucide-react';
import { detectImageFile } from '../services/api';
import { ImageDetectionResult } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';

const MAX_SIZE = 15 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

interface ImageAnalysisPageProps {
  onNavigate?: (tab: string) => void;
}

export const ImageAnalysisPage: React.FC<ImageAnalysisPageProps> = ({ onNavigate }) => {
  const fileRef  = useRef<HTMLInputElement>(null);

  const [file, setFile]           = useState<File | null>(null);
  const [preview, setPreview]     = useState<string | null>(null);
  const [model, setModel]         = useState('efficientnet_b0');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult]       = useState<ImageDetectionResult | null>(null);
  const [error, setError]         = useState<string | null>(null);
  const [dragging, setDragging]   = useState(false);

  const handleFile = useCallback((f: File) => {
    setResult(null); setError(null);
    if (!ALLOWED.includes(f.type)) { setError('Unsupported type. Use JPEG, PNG, or WEBP.'); return; }
    if (f.size > MAX_SIZE) { setError('File exceeds 15 MB limit.'); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }, []);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const analyze = async () => {
    if (!file) return;
    setAnalyzing(true); setError(null); setResult(null);
    try {
      setResult(await detectImageFile(file, model));
    } catch (err: any) {
      const d = err?.response?.data;
      if (err?.response?.status === 503) {
        setError('Model checkpoint not found. Train the model first using training scripts.');
      } else {
        setError(d?.message || d?.detail || 'Analysis failed. Verify the AI inference service is running.');
      }
    } finally { setAnalyzing(false); }
  };

  const clear = () => {
    setFile(null); setPreview(null); setResult(null); setError(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const ProbBar = ({ label, value, color }: { label: string; value: number; color: string }) => (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className={`font-mono ${color}`}>{label}</span>
        <span className="text-slate-300 font-mono">{(value * 100).toFixed(1)}%</span>
      </div>
      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color === 'text-green-400' ? 'bg-green-500' : 'bg-red-500'}`}
          style={{ width: `${value * 100}%` }} />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-xl font-bold font-mono tracking-wider text-slate-100 flex items-center gap-2">
          <Image className="h-5 w-5 text-cyan-400" />
          <span>IMAGE FORENSIC INSPECTOR</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Upload static facial portraits or captures for deepfake artifact estimation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload */}
        <div className="space-y-4">
          <div
            className={`glass-panel rounded-xl p-8 border-2 border-dashed transition-all text-center cursor-pointer space-y-4
              ${dragging ? 'border-cyan-400 bg-cyan-500/5' : 'border-slate-700 hover:border-cyan-500/50'}`}
            onClick={() => fileRef.current?.click()}
            onDrop={onDrop}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
          >
            <input ref={fileRef} type="file" className="hidden" accept="image/jpeg,image/png,image/webp"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            {preview ? (
              <div className="relative inline-block">
                <img src={preview} alt="Preview" className="max-h-48 mx-auto rounded-lg object-contain" />
                <button className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1"
                  onClick={(e) => { e.stopPropagation(); clear(); }}>
                  <X className="h-3 w-3 text-white" />
                </button>
              </div>
            ) : (
              <>
                <div className="mx-auto w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center text-cyan-400 border border-cyan-500/30">
                  <Upload className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-200">Drag & drop or click to browse</h3>
                  <p className="text-xs text-slate-500 mt-1 font-mono">PNG · JPG · WEBP · Max 15 MB</p>
                </div>
              </>
            )}
          </div>

          {file && (
            <div className="glass-panel rounded-lg p-3">
              <p className="text-xs font-mono text-slate-200 truncate">{file.name}</p>
              <p className="text-xs text-slate-500 font-mono">{(file.size / 1024).toFixed(1)} KB · {file.type}</p>
            </div>
          )}

          <div className="glass-panel rounded-lg p-4 space-y-2">
            <label className="text-xs font-mono text-slate-400 uppercase">Detection Architecture</label>
            <div className="relative">
              <select value={model} onChange={(e) => setModel(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 appearance-none focus:outline-none focus:border-cyan-500">
                <option value="efficientnet_b0">EfficientNet-B0 · 5.3M params (Recommended)</option>
                <option value="xception">Xception · ~22M params</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <button onClick={analyze} disabled={!file || analyzing}
            className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-sm font-bold text-white font-mono tracking-wider transition-all flex items-center justify-center gap-2">
            {analyzing
              ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> ANALYZING ARTIFACTS...</>
              : <><Cpu className="h-4 w-4" /> ANALYZE IMAGE</>}
          </button>

          {error && (
            <div className="glass-panel rounded-lg p-4 border border-red-500/30 flex items-start gap-3">
              <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-red-300">{error}</p>
            </div>
          )}
        </div>

        {/* Results */}
        <div className="space-y-4">
          {!result && !analyzing && (
            <div className="glass-panel rounded-xl p-8 text-center space-y-3">
              <Shield className="h-10 w-10 text-slate-700 mx-auto" />
              <p className="text-slate-500 text-sm">Classification probabilities and latency will render here.</p>
            </div>
          )}
          {analyzing && (
            <div className="glass-panel rounded-xl p-8 text-center space-y-3">
              <div className="w-10 h-10 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-cyan-400 text-sm font-mono">Running neural forward pass...</p>
              <p className="text-slate-500 text-xs font-mono">CPU inference cold start may take 10–15s</p>
            </div>
          )}
          {result && (
            <div className="space-y-4">
              <div className="glass-panel rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-mono font-bold text-slate-300 uppercase">Classification Verdict</h2>
                  <StatusBadge status={result.predicted_class} label={result.predicted_class.toUpperCase()} />
                </div>
                <div className="space-y-3">
                  <ProbBar label="Authentic (Real)" value={result.real_probability} color="text-green-400" />
                  <ProbBar label="Manipulated (Deepfake)" value={result.manipulated_probability} color="text-red-400" />
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-900/50 rounded-lg p-2">
                    <p className="text-slate-500 font-mono">ARCHITECTURE</p>
                    <p className="text-slate-200 font-mono mt-0.5 truncate">{result.model_name}</p>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-2">
                    <p className="text-slate-500 font-mono">LATENCY</p>
                    <p className="text-slate-200 font-mono mt-0.5 flex items-center gap-1">
                      <Clock className="h-3 w-3" />{result.processing_time_ms.toFixed(0)} ms
                    </p>
                  </div>
                </div>
                {result.uncertainty_warning && (
                  <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                    <AlertTriangle className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-300">{result.uncertainty_warning}</p>
                  </div>
                )}
                <p className="text-xs text-slate-500 border-t border-slate-800 pt-3">{result.calibrated_note}</p>
              </div>

              {onNavigate && (
                <button
                  onClick={() => onNavigate('gradcam')}
                  className="w-full py-2.5 border border-purple-500/50 hover:border-purple-400 bg-purple-500/10 hover:bg-purple-500/20 rounded-lg text-sm font-mono text-purple-300 transition-all flex items-center justify-center gap-2"
                >
                  <Eye className="h-4 w-4" /> GENERATE GRAD-CAM EXPLANATION
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

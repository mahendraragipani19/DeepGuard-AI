import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Play, Square, AlertCircle, ChevronDown, Info, AlertTriangle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';
import { analyzeWebcamFrame } from '../services/api';
import { ImageDetectionResult } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';

interface FrameSample {
  index: number;
  timestamp: string;
  manipulated_probability: number;
  real_probability: number;
  predicted_class: 'real' | 'manipulated';
}

export const WebcamAnalysisPage: React.FC = () => {
  const videoRef    = useRef<HTMLVideoElement>(null);
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const streamRef   = useRef<MediaStream | null>(null);
  const timerRef    = useRef<ReturnType<typeof setInterval> | null>(null);
  const inFlightRef = useRef(false);

  const [running, setRunning]   = useState(false);
  const [model, setModel]       = useState('efficientnet_b0');
  const [interval, setInterval_] = useState(2);
  const [samples, setSamples]   = useState<FrameSample[]>([]);
  const [latest, setLatest]     = useState<FrameSample | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const [svcError, setSvcError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setRunning(false);
    inFlightRef.current = false;
  }, []);

  useEffect(() => { return () => stopCamera(); }, [stopCamera]);

  const captureAndAnalyze = useCallback(async () => {
    if (inFlightRef.current) return;
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    inFlightRef.current = true;
    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) { inFlightRef.current = false; return; }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(async (blob) => {
      if (!blob) { inFlightRef.current = false; return; }
      try {
        setSvcError(null);
        const res: ImageDetectionResult = await analyzeWebcamFrame(blob, model);
        const sample: FrameSample = {
          index:                   Date.now(),
          timestamp:               new Date().toLocaleTimeString(),
          manipulated_probability: res.manipulated_probability,
          real_probability:        res.real_probability,
          predicted_class:         res.predicted_class,
        };
        setLatest(sample);
        setSamples(prev => [...prev.slice(-19), sample]);
      } catch (err: any) {
        if (err?.response?.status === 503) {
          setSvcError('Model checkpoint not ready — train the model first.');
        } else {
          setSvcError('Sampled frame inference failed. Ensure the AI service is active.');
        }
      } finally {
        inFlightRef.current = false;
      }
    }, 'image/jpeg', 0.85);
  }, [model]);

  const startCamera = async () => {
    setCamError(null); setSvcError(null); setSamples([]);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; }
      setRunning(true);
    } catch (err: any) {
      setCamError(
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow camera access in your browser settings.'
          : `Camera initialization error: ${err.message}`
      );
    }
  };

  useEffect(() => {
    if (!running) return;
    timerRef.current = setInterval(captureAndAnalyze, interval * 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [running, interval, captureAndAnalyze]);

  const chartData = samples.map((s, i) => ({
    i: i + 1,
    fake: parseFloat((s.manipulated_probability * 100).toFixed(1)),
  }));

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-xl font-bold font-mono tracking-wider text-slate-100 flex items-center gap-2">
          <Camera className="h-5 w-5 text-cyan-400" />
          <span>REAL-TIME WEBCAM MONITOR</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">Sampled-frame analysis only — not full-stream analysis.</p>
      </div>

      <div className="glass-panel rounded-lg p-3 border border-blue-500/30 flex items-start gap-2">
        <Info className="h-4 w-4 text-blue-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-blue-300">
          Privacy: Frames are sent to your <strong>local backend only</strong> and are <strong>not stored permanently</strong>.
          Webcam data never leaves your machine.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Camera + Controls */}
        <div className="space-y-4">
          <div className="glass-panel rounded-xl overflow-hidden bg-slate-950">
            <video ref={videoRef} autoPlay muted playsInline
              className="w-full aspect-video object-cover" />
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <div className="glass-panel rounded-lg p-4 space-y-2">
            <label className="text-xs font-mono text-slate-400 uppercase">Detection Architecture</label>
            <div className="relative">
              <select value={model} onChange={(e) => setModel(e.target.value)} disabled={running}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 appearance-none focus:outline-none focus:border-cyan-500 disabled:opacity-50">
                <option value="efficientnet_b0">EfficientNet-B0</option>
                <option value="xception">Xception</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div className="glass-panel rounded-lg p-4 space-y-2">
            <label className="text-xs font-mono text-slate-400 uppercase">Sample Interval</label>
            <div className="flex gap-2">
              {[1, 2, 5].map((s) => (
                <button key={s} onClick={() => setInterval_(s)} disabled={running}
                  className={`flex-1 py-1.5 text-xs font-mono rounded-lg border transition-all disabled:opacity-50 ${
                    interval === s
                      ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300'
                      : 'border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}>
                  {s}s
                </button>
              ))}
            </div>
          </div>

          {!running ? (
            <button onClick={startCamera}
              className="w-full py-3 bg-green-600 hover:bg-green-500 rounded-lg text-sm font-bold text-white font-mono tracking-wider transition-all flex items-center justify-center gap-2">
              <Play className="h-4 w-4" /> START MONITORING
            </button>
          ) : (
            <button onClick={stopCamera}
              className="w-full py-3 bg-red-600 hover:bg-red-500 rounded-lg text-sm font-bold text-white font-mono tracking-wider transition-all flex items-center justify-center gap-2">
              <Square className="h-4 w-4" /> STOP MONITORING
            </button>
          )}

          {camError && (
            <div className="glass-panel rounded-lg p-3 border border-red-500/30 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-300">{camError}</p>
            </div>
          )}
          {svcError && (
            <div className="glass-panel rounded-lg p-3 border border-amber-500/30 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-300">{svcError}</p>
            </div>
          )}
        </div>

        {/* Live results */}
        <div className="lg:col-span-2 space-y-4">
          {/* Current result */}
          <div className="glass-panel rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-mono font-bold text-slate-300 uppercase">Latest Sampled Frame Result</h2>
            {latest ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <StatusBadge status={latest.predicted_class} label={latest.predicted_class.toUpperCase()} />
                  <span className="text-xs text-slate-500 font-mono">{latest.timestamp}</span>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-red-400 font-mono">Manipulated</span>
                    <span className="text-slate-300 font-mono">{(latest.manipulated_probability * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-red-500 rounded-full transition-all duration-500"
                      style={{ width: `${latest.manipulated_probability * 100}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-green-400 font-mono">Real</span>
                    <span className="text-slate-300 font-mono">{(latest.real_probability * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 rounded-full transition-all duration-500"
                      style={{ width: `${latest.real_probability * 100}%` }} />
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-slate-500 text-sm text-center py-4">
                {running ? 'Waiting for first frame sample...' : 'Start monitoring to begin live inference stream.'}
              </p>
            )}
          </div>

          {/* Rolling chart */}
          <div className="glass-panel rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-mono font-bold text-slate-300 uppercase">Rolling Score (Last 20 samples)</h2>
            {chartData.length < 2 ? (
              <p className="text-slate-500 text-xs text-center py-6 font-mono">Collecting temporal frame samples...</p>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="i" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => `${v}%`} />
                  <Tooltip formatter={(v: number) => [`${v}%`, 'Fake Prob']} contentStyle={{ background: '#0f172a', border: '1px solid #1e293b' }} />
                  <ReferenceLine y={50} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Threshold', fill: '#f59e0b', fontSize: 10 }} />
                  <Line type="monotone" dataKey="fake" stroke="#ef4444" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Recent samples list */}
          {samples.length > 0 && (
            <div className="glass-panel rounded-xl p-5 space-y-2">
              <h2 className="text-sm font-mono font-bold text-slate-300 uppercase">Recent Sample Feed</h2>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {[...samples].reverse().slice(0, 8).map((s) => (
                  <div key={s.index} className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-mono">{s.timestamp}</span>
                    <StatusBadge status={s.predicted_class} label={s.predicted_class} />
                    <span className="text-slate-300 font-mono">{(s.manipulated_probability * 100).toFixed(0)}% fake</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

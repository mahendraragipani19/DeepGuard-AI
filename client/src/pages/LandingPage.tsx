import React from 'react';
import { Shield, Image, Video, Camera, Eye, ArrowRight, CheckCircle2, Lock, Cpu, Activity } from 'lucide-react';

interface LandingPageProps {
  onNavigate?: (tab: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-16 py-6">
      {/* Hero Section */}
      <div className="text-center space-y-6 max-w-3xl mx-auto pt-6">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono text-xs">
          <Shield className="h-3.5 w-3.5" />
          <span>CYBERSECURITY & DIGITAL MEDIA INTEGRITY SUITE</span>
        </div>

        <h1 className="text-4xl md:text-5xl font-black font-mono tracking-tight text-slate-100">
          DEEPGUARD <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">AI</span>
        </h1>

        <p className="text-slate-300 text-base md:text-lg font-light leading-relaxed">
          High-precision deep learning forensic suite for detecting facial manipulation, synthetic identities, and AI-generated media across images, videos, and live webcam feeds.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            onClick={() => onNavigate && onNavigate('dashboard')}
            className="px-6 py-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-bold tracking-wider transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2"
          >
            <span>LAUNCH DASHBOARD</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            onClick={() => onNavigate && onNavigate('about')}
            className="px-6 py-3 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 font-mono text-xs font-bold tracking-wider transition-all"
          >
            SYSTEM METHODOLOGY
          </button>
        </div>
      </div>

      {/* Feature Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div
          onClick={() => onNavigate && onNavigate('image-analysis')}
          className="glass-panel rounded-xl p-5 border border-slate-800 hover:border-cyan-500/50 cursor-pointer transition-all group space-y-3"
        >
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
            <Image className="h-5 w-5" />
          </div>
          <h3 className="font-mono text-sm font-bold text-slate-200">Image Forensics</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Upload static portraits or captures to compute manipulation probability maps via EfficientNet-B0 or Xception.
          </p>
        </div>

        <div
          onClick={() => onNavigate && onNavigate('video-analysis')}
          className="glass-panel rounded-xl p-5 border border-slate-800 hover:border-violet-500/50 cursor-pointer transition-all group space-y-3"
        >
          <div className="w-10 h-10 rounded-lg bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-violet-400 group-hover:scale-110 transition-transform">
            <Video className="h-5 w-5" />
          </div>
          <h3 className="font-mono text-sm font-bold text-slate-200">Video Timeline Analysis</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            OpenCV-powered frame sampling and conservative 95th-percentile heuristic aggregation for continuous video streams.
          </p>
        </div>

        <div
          onClick={() => onNavigate && onNavigate('webcam-analysis')}
          className="glass-panel rounded-xl p-5 border border-slate-800 hover:border-teal-500/50 cursor-pointer transition-all group space-y-3"
        >
          <div className="w-10 h-10 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 group-hover:scale-110 transition-transform">
            <Camera className="h-5 w-5" />
          </div>
          <h3 className="font-mono text-sm font-bold text-slate-200">Live Webcam Monitor</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Continuous sampled-frame webcam inference with rolling score visualization and local privacy preservation.
          </p>
        </div>

        <div
          onClick={() => onNavigate && onNavigate('gradcam')}
          className="glass-panel rounded-xl p-5 border border-slate-800 hover:border-purple-500/50 cursor-pointer transition-all group space-y-3"
        >
          <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
            <Eye className="h-5 w-5" />
          </div>
          <h3 className="font-mono text-sm font-bold text-slate-200">Explainable AI (Grad-CAM)</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Gradient-weighted Class Activation Mapping exposing convolutional feature regions influencing classification decisions.
          </p>
        </div>
      </div>

      {/* Tech Stack Bar */}
      <div className="glass-panel rounded-xl p-6 border border-slate-800 space-y-4">
        <h2 className="text-xs font-mono font-bold text-slate-400 uppercase text-center tracking-widest">
          BUILT WITH CUTTING-EDGE OPEN ARCHITECTURE
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-mono text-slate-300">
          <span className="flex items-center gap-1.5"><Cpu className="h-4 w-4 text-cyan-400" /> PyTorch 2.15 CPU/CUDA</span>
          <span className="flex items-center gap-1.5"><Activity className="h-4 w-4 text-emerald-400" /> FastAPI Microservice</span>
          <span className="flex items-center gap-1.5"><Shield className="h-4 w-4 text-blue-400" /> Express.js Security Gateway</span>
          <span className="flex items-center gap-1.5"><Lock className="h-4 w-4 text-purple-400" /> MongoDB Audit Store</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-cyan-400" /> Grad-CAM Gradient Hooking</span>
        </div>
      </div>

      {/* Academic Disclaimer */}
      <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 text-center max-w-2xl mx-auto space-y-1">
        <p className="text-xs font-mono text-slate-400">
          Academic MCA Project: DeepGuard AI Deepfake Detection System
        </p>
        <p className="text-[11px] text-slate-500">
          All inference outputs are statistical classification estimates, not forensic proof of tampering. No mocked or synthetic scores are ever presented.
        </p>
      </div>
    </div>
  );
};

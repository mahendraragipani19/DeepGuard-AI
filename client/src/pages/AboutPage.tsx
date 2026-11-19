import React from 'react';
import { BookOpen, Cpu, ShieldAlert, Database, Video, Eye, Info } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-8 max-w-4xl mx-auto py-4">
      {/* Header */}
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-xl font-bold font-mono tracking-wider text-slate-100 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-cyan-400" />
          <span>SYSTEM METHODOLOGY & RESEARCH SPECIFICATION</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          DeepGuard AI: Deepfake Detection Using Deep Learning Models — MCA Academic Capstone Documentation.
        </p>
      </div>

      {/* Abstract */}
      <div className="glass-panel rounded-xl p-6 border border-slate-800 space-y-3">
        <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Info className="h-4 w-4 text-cyan-400" />
          <span>Project Abstract</span>
        </h2>
        <p className="text-xs text-slate-300 leading-relaxed">
          DeepGuard AI addresses the rising societal and security threat posed by synthetic media manipulation (deepfakes).
          Built as an end-to-end full-stack computer vision application, the project delivers authentic deep learning inference across static imagery, frame-sampled videos, and live webcam feeds.
          Unlike superficial mock dashboards, DeepGuard AI utilizes genuine PyTorch neural network checkpoints, exact Grad-CAM gradient backpropagation hooks, reproducible dataset split manifests, and rigorous scikit-learn evaluation metrics.
        </p>
      </div>

      {/* Model Architectures */}
      <div className="space-y-4">
        <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Cpu className="h-4 w-4 text-cyan-400" />
          <span>Deep Learning Architectures</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-2">
            <h3 className="font-mono text-xs font-bold text-slate-100 text-cyan-300">1. EfficientNet-B0 (Baseline Architecture)</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              EfficientNet-B0 uses compound scaling to balance depth, width, and resolution. Pretrained ImageNet-1K weights are used exclusively for initial backbone feature extraction, after which the classifier head is replaced with a custom dropout-regularized binary head (real vs. manipulated) and fine-tuned on labeled deepfake facial data.
            </p>
            <div className="text-[11px] font-mono text-slate-500 pt-1">
              Parameters: ~5.3M · Grad-CAM Layer: <code className="text-slate-300">features.8</code>
            </div>
          </div>

          <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-2">
            <h3 className="font-mono text-xs font-bold text-slate-100 text-purple-300">2. Xception (Comparative Architecture)</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Xception replaces standard Inception modules with depthwise separable convolutions, decoupling cross-channel correlations from spatial correlations. The architecture consists of an Entry flow, an 8-block Middle flow, and an Exit flow with residual skip connections.
            </p>
            <div className="text-[11px] font-mono text-slate-500 pt-1">
              Parameters: ~22.8M · Grad-CAM Layer: <code className="text-slate-300">exit_flow</code>
            </div>
          </div>
        </div>
      </div>

      {/* Explainable AI (Grad-CAM) */}
      <div className="glass-panel rounded-xl p-6 border border-slate-800 space-y-3">
        <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Eye className="h-4 w-4 text-purple-400" />
          <span>Explainable AI via Grad-CAM</span>
        </h2>
        <p className="text-xs text-slate-300 leading-relaxed">
          Gradient-weighted Class Activation Mapping (Grad-CAM) computes the gradients of the target class score with respect to the feature activation maps of the final convolutional layer. By performing global average pooling over the gradients (<span className="font-mono text-cyan-400">α weights</span>), a rectified linear activation combination reveals regions in the input face that guided the model's judgment.
        </p>
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-300">
          <strong>Interpretability Caution:</strong> Grad-CAM highlights decision salience (which pixels triggered network activation), but does not prove pixel-level forgery or delineate exact manipulated boundaries.
        </div>
      </div>

      {/* Video Aggregation Rule */}
      <div className="glass-panel rounded-xl p-6 border border-slate-800 space-y-3">
        <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Video className="h-4 w-4 text-violet-400" />
          <span>Video Aggregation Heuristic</span>
        </h2>
        <p className="text-xs text-slate-300 leading-relaxed">
          Rather than classifying an entire video stream based on a single contaminated or anomalous frame, DeepGuard AI extracts frames at a configurable sampling interval (default: 1.0s) and computes individual softmax estimates.
          The video-level verdict is derived via a <strong>95th-percentile aggregation rule</strong> over all successfully processed frames with a 0.50 threshold.
        </p>
      </div>

      {/* Datasets & Reproducibility */}
      <div className="glass-panel rounded-xl p-6 border border-slate-800 space-y-3">
        <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Database className="h-4 w-4 text-emerald-400" />
          <span>Supported Datasets & Training Protocol</span>
        </h2>
        <p className="text-xs text-slate-300 leading-relaxed">
          The pipeline supports standard academic benchmarks including <strong>Celeb-DF v2</strong> and <strong>FaceForensics++</strong>.
          The automated dataset preparation script (<code className="font-mono text-cyan-400">ai-service/datasets/prepare_dataset.py</code>) validates image decodability, verifies real/manipulated directory structures, and generates an immutable split manifest (<code className="font-mono text-cyan-400">split_manifest.json</code>) with 70% Train, 15% Validation, and 15% Test partitions at fixed seed 42 to prevent identity leakage.
        </p>
      </div>

      {/* Security & Privacy */}
      <div className="glass-panel rounded-xl p-6 border border-slate-800 space-y-3">
        <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-cyan-400" />
          <span>Privacy & Security Guardrails</span>
        </h2>
        <ul className="text-xs text-slate-300 space-y-2 list-disc pl-5">
          <li><strong>Local In-Memory Processing:</strong> Uploaded media buffers are proxied in-memory directly to the FastAPI inference service. No raw user images or videos are permanently stored on disk unless explicitly logged.</li>
          <li><strong>Webcam Ephemerality:</strong> Webcam frames are sampled on a client-side canvas and dispatched ephemerally to the backend. They are discarded immediately following inference.</li>
          <li><strong>Zero Mock Inference Policy:</strong> If a model checkpoint has not been trained, the service explicitly returns an HTTP 503 <code className="font-mono text-red-400">model_not_ready</code> error rather than fabricating synthetic scores.</li>
        </ul>
      </div>
    </div>
  );
};

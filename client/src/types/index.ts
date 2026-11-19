export interface ServiceHealth {
  status: string;
  service: string;
  timestamp: string;
  uptimeSeconds: number;
  environment: string;
  services: {
    gateway: { status: string; port: number };
    aiService: {
      status: 'connected' | 'disconnected' | 'unreachable';
      url: string;
      details?: {
        status?: string;
        device?: string;
        model_loaded?: boolean;
        active_model?: string | null;
        supported_models?: string[];
        system_info?: any;
        message?: string;
      };
    };
    database: {
      status: string;
      target: string;
    };
  };
}

export interface ModelInfo {
  model_name: string;
  architecture: string;
  checkpoint_exists: boolean;
  checkpoint_path: string;
  description: string;
  parameters?: number;
  evaluation_available: boolean;
}

export interface ImageDetectionResult {
  predicted_class: 'real' | 'manipulated';
  real_probability: number;
  manipulated_probability: number;
  model_name: string;
  model_version: string;
  processing_time_ms: number;
  uncertainty_warning: string | null;
  calibrated_note: string;
}

export interface VideoFrameResult {
  frame_index: number;
  timestamp_sec: number;
  predicted_class: 'real' | 'manipulated';
  manipulated_probability: number;
  real_probability: number;
  thumbnail_base64?: string;
  status?: 'analyzed' | 'failed' | 'skipped';
  error_message?: string;
}

export interface VideoDetectionResult {
  media_type: 'video';
  filename: string;
  duration_sec: number;
  fps: number;
  total_frames_sampled: number;
  flagged_frames_count: number;
  video_fake_probability: number;
  video_predicted_class: 'real' | 'manipulated';
  aggregation_rule: string;
  processing_time_ms: number;
  frames: VideoFrameResult[];
}

export interface GradCamResult {
  status: string;
  model_name: string;
  target_layer: string;
  predicted_class: 'real' | 'manipulated';
  manipulated_probability: number;
  real_probability: number;
  original_image_base64: string;
  heatmap_base64: string;
  overlay_base64: string;
  explanation_note: string;
}

export interface ScanRecord {
  _id: string;
  media_type: 'image' | 'video' | 'webcam';
  filename: string;
  predicted_class: 'real' | 'manipulated';
  real_probability: number;
  manipulated_probability: number;
  model_name: string;
  model_version?: string;
  processing_time_ms: number;
  has_gradcam?: boolean;
  gradcam_overlay_base64?: string;
  total_frames_sampled?: number;
  flagged_frames_count?: number;
  video_fake_probability?: number;
  aggregation_rule?: string;
  created_at: string;
}

export interface EvaluationMetrics {
  model_name: string;
  architecture: string;
  dataset_name: string;
  test_samples_count: number;
  evaluation_date: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  confusion_matrix: {
    tp: number;
    fp: number;
    tn: number;
    fn: number;
  };
  latency_ms: number;
  model_size_mb: number;
  threshold_used: number;
  roc_curve?: { fpr: number[]; tpr: number[] };
  roc_curve_fpr?: number[];
  roc_curve_tpr?: number[];
}

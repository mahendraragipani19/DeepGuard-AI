import mongoose, { Document, Schema } from 'mongoose';

export interface IScanRecord extends Document {
  media_type: 'image' | 'video' | 'webcam';
  filename: string;
  predicted_class: 'real' | 'manipulated';
  real_probability: number;
  manipulated_probability: number;
  model_name: string;
  model_version?: string;
  processing_time_ms: number;
  has_gradcam: boolean;
  gradcam_overlay_base64?: string;
  total_frames_sampled?: number;
  flagged_frames_count?: number;
  video_fake_probability?: number;
  aggregation_rule?: string;
  created_at: Date;
}

const ScanRecordSchema = new Schema<IScanRecord>(
  {
    media_type: { type: String, enum: ['image', 'video', 'webcam'], required: true },
    filename: { type: String, required: true, maxlength: 255 },
    predicted_class: { type: String, enum: ['real', 'manipulated'], required: true },
    real_probability: { type: Number, required: true, min: 0, max: 1 },
    manipulated_probability: { type: Number, required: true, min: 0, max: 1 },
    model_name: { type: String, required: true, maxlength: 100 },
    model_version: { type: String, maxlength: 20 },
    processing_time_ms: { type: Number, required: true },
    has_gradcam: { type: Boolean, default: false },
    gradcam_overlay_base64: { type: String },
    total_frames_sampled: { type: Number },
    flagged_frames_count: { type: Number },
    video_fake_probability: { type: Number, min: 0, max: 1 },
    aggregation_rule: { type: String },
    created_at: { type: Date, default: Date.now },
  },
  { timestamps: false, versionKey: false }
);

ScanRecordSchema.index({ created_at: -1 });
ScanRecordSchema.index({ media_type: 1, created_at: -1 });

export const ScanRecord = mongoose.model<IScanRecord>('ScanRecord', ScanRecordSchema);

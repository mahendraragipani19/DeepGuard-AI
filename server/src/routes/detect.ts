import { Router, Request, Response, NextFunction } from 'express';
import { imageUpload, videoUpload, validateImageMagicBytes } from '../middleware/upload';
import { proxyImageDetection, proxyVideoDetection, proxyFrameDetection } from '../services/aiProxy';
import { ScanRecord } from '../models/ScanRecord';

const router = Router();

// POST /api/detect — single image
router.post(
  '/',
  imageUpload.single('image'),
  validateImageMagicBytes,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const file = req.file!;
      const modelName = (req.body.model_name as string) || 'efficientnet_b0';
      const aiRes = await proxyImageDetection(file.buffer, file.originalname, file.mimetype, modelName);
      const result = aiRes.data;

      try {
        await ScanRecord.create({
          media_type: 'image',
          filename: file.originalname.slice(0, 255),
          predicted_class: result.predicted_class,
          real_probability: result.real_probability,
          manipulated_probability: result.manipulated_probability,
          model_name: result.model_name,
          model_version: result.model_version,
          processing_time_ms: result.processing_time_ms,
          has_gradcam: false,
        });
      } catch (dbErr) {
        console.warn('[detect] DB persist failed:', dbErr);
      }

      res.status(200).json(result);
    } catch (err: any) {
      if (err?.response) { res.status(err.response.status).json(err.response.data); return; }
      next(err);
    }
  }
);

// POST /api/detect/frame — webcam frame (NOT stored by default)
router.post(
  '/frame',
  imageUpload.single('image'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const file = req.file;
      if (!file) { res.status(400).json({ error: 'No frame provided.' }); return; }
      const modelName = (req.body.model_name as string) || 'efficientnet_b0';
      const aiRes = await proxyFrameDetection(file.buffer, modelName);
      res.status(200).json(aiRes.data);
    } catch (err: any) {
      if (err?.response) { res.status(err.response.status).json(err.response.data); return; }
      next(err);
    }
  }
);

// POST /api/detect/video
router.post(
  '/video',
  videoUpload.single('video'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const file = req.file;
      if (!file) { res.status(400).json({ error: 'No video file uploaded.' }); return; }
      const modelName = (req.body.model_name as string) || 'efficientnet_b0';
      const interval  = parseFloat(req.body.sample_interval_sec) || 1.0;
      const aiRes = await proxyVideoDetection(file.buffer, file.originalname, file.mimetype, modelName, interval);
      const result = aiRes.data;

      try {
        await ScanRecord.create({
          media_type: 'video',
          filename: file.originalname.slice(0, 255),
          predicted_class: result.video_predicted_class,
          real_probability: Math.max(0, 1 - result.video_fake_probability),
          manipulated_probability: result.video_fake_probability,
          model_name: result.model_name || modelName,
          processing_time_ms: result.processing_time_ms,
          has_gradcam: false,
          total_frames_sampled: result.frames_sampled,
          flagged_frames_count: result.flagged_frames_count,
          video_fake_probability: result.video_fake_probability,
          aggregation_rule: result.aggregation_rule,
        });
      } catch (dbErr) {
        console.warn('[detect/video] DB persist failed:', dbErr);
      }

      res.status(200).json(result);
    } catch (err: any) {
      if (err?.response) { res.status(err.response.status).json(err.response.data); return; }
      next(err);
    }
  }
);

export default router;

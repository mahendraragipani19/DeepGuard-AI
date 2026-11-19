import { Router, Request, Response, NextFunction } from 'express';
import { imageUpload, validateImageMagicBytes } from '../middleware/upload';
import { proxyGradCam } from '../services/aiProxy';

const router = Router();

// POST /api/explain/gradcam
router.post(
  '/',
  imageUpload.single('image'),
  validateImageMagicBytes,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const file = req.file!;
      const modelName   = (req.body.model_name as string)   || 'efficientnet_b0';
      const targetClass = (req.body.target_class as string) || 'manipulated';
      const aiRes = await proxyGradCam(file.buffer, file.originalname, file.mimetype, modelName, targetClass);
      res.status(200).json(aiRes.data);
    } catch (err: any) {
      if (err?.response) { res.status(err.response.status).json(err.response.data); return; }
      next(err);
    }
  }
);

export default router;

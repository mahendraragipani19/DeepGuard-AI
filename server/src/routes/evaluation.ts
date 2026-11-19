import { Router, Request, Response, NextFunction } from 'express';
import { fetchEvaluationResults, fetchModelsList } from '../services/aiProxy';

const router = Router();

// GET /api/evaluation/results
router.get('/results', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const aiRes = await fetchEvaluationResults();
    res.status(200).json(aiRes.data);
  } catch (err: any) {
    if (err?.response) { res.status(err.response.status).json(err.response.data); return; }
    next(err);
  }
});

// GET /api/evaluation/models
router.get('/models', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const aiRes = await fetchModelsList();
    res.status(200).json(aiRes.data);
  } catch {
    res.status(200).json({ models: [], ai_service_status: 'offline' });
  }
});

export default router;

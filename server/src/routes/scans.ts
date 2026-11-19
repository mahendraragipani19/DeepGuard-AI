import { Router, Request, Response, NextFunction } from 'express';
import { ScanRecord } from '../models/ScanRecord';

const router = Router();

// GET /api/scans
router.get('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page      = Math.max(1, parseInt((req.query.page  as string) || '1'));
    const limit     = Math.min(100, Math.max(1, parseInt((req.query.limit as string) || '20')));
    const mediaType = req.query.media_type as string | undefined;

    const filter: Record<string, unknown> = {};
    if (mediaType && ['image', 'video', 'webcam'].includes(mediaType)) {
      filter.media_type = mediaType;
    }

    const [records, total] = await Promise.all([
      ScanRecord.find(filter)
        .sort({ created_at: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-gradcam_overlay_base64')
        .lean(),
      ScanRecord.countDocuments(filter),
    ]);

    res.status(200).json({
      records,
      pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
    });
  } catch (err) { next(err); }
});

// GET /api/scans/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const record = await ScanRecord.findById(req.params.id).lean();
    if (!record) { res.status(404).json({ error: 'Scan record not found.' }); return; }
    res.status(200).json(record);
  } catch (err) { next(err); }
});

// DELETE /api/scans/:id
router.delete('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const record = await ScanRecord.findByIdAndDelete(req.params.id);
    if (!record) { res.status(404).json({ error: 'Scan record not found.' }); return; }
    res.status(200).json({ message: 'Deleted.', id: req.params.id });
  } catch (err) { next(err); }
});

export default router;

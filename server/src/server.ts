import dns from "dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import axios from 'axios';
import { config } from './config/environment';

import detectRoutes    from './routes/detect';
import gradcamRoutes   from './routes/gradcam';
import scanRoutes      from './routes/scans';
import evaluationRoutes from './routes/evaluation';

const app = express();

// ── Security ─────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: [config.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── MongoDB ──────────────────────────────────────────────────────────────────
let dbStatus = 'disconnected';
mongoose.connect(config.mongoUri)
  .then(() => { dbStatus = 'connected'; console.log('[DeepGuard] MongoDB connected'); })
  .catch((err) => {
    dbStatus = 'error';
    console.warn('[DeepGuard] MongoDB failed:', err.message);
    console.warn('[DeepGuard] Start MongoDB: mongod --dbpath C:\\data\\db');
  });
mongoose.connection.on('disconnected', () => { dbStatus = 'disconnected'; });
mongoose.connection.on('reconnected',  () => { dbStatus = 'connected'; });

// ── Health ────────────────────────────────────────────────────────────────────
app.get('/health', async (_req: Request, res: Response) => {
  let aiStatus = 'unreachable';
  let aiDetails = null;
  try {
    const r = await axios.get(`${config.aiServiceUrl}/health`, { timeout: 30000 });
    if (r.status === 200) { aiStatus = 'connected'; aiDetails = r.data; }
  } catch {
    aiStatus = 'disconnected';
    aiDetails = { message: `AI Service offline at ${config.aiServiceUrl}` };
  }
  res.json({
    status: 'ok',
    service: 'deepguard-backend-gateway',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: config.nodeEnv,
    services: {
      gateway:  { status: 'healthy', port: config.port },
      aiService: { status: aiStatus, url: config.aiServiceUrl, details: aiDetails },
      database:  { status: dbStatus, target: config.mongoUri.includes('127.0.0.1') ? 'Local MongoDB' : 'MongoDB Atlas' },
    },
  });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/detect',        detectRoutes);
app.use('/api/explain/gradcam', gradcamRoutes);
app.use('/api/scans',         scanRoutes);
app.use('/api/evaluation',    evaluationRoutes);

// ── 404 ──────────────────────────────────────────────────────────────────────
app.use((_req: Request, res: Response) => { res.status(404).json({ error: 'Endpoint not found' }); });

// ── Error handler ─────────────────────────────────────────────────────────────
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[SERVER ERROR]:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
const server = app.listen(config.port, () => {
  console.log(`[DeepGuard Server] http://localhost:${config.port} (${config.nodeEnv})`);
});

process.on('SIGTERM', () => server.close(() => { mongoose.connection.close(); process.exit(0); }));
process.on('SIGINT',  () => server.close(() => { mongoose.connection.close(); process.exit(0); }));

export default app;

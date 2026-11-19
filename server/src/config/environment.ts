import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  aiServiceUrl: process.env.AI_SERVICE_URL || 'http://localhost:8000',
  aiServiceTimeoutMs: parseInt(process.env.AI_SERVICE_TIMEOUT_MS || '30000', 10),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/deepguard_ai',
  maxImageSizeBytes: parseInt(process.env.MAX_IMAGE_SIZE_BYTES || '15728640', 10), // 15MB
  maxVideoSizeBytes: parseInt(process.env.MAX_VIDEO_SIZE_BYTES || '104857600', 10), // 100MB
  uploadDir: path.resolve(__dirname, '../../uploads'),
};

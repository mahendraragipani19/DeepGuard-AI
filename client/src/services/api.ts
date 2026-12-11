import axios from 'axios';
import {
  ServiceHealth,
  ModelInfo,
  ImageDetectionResult,
  VideoDetectionResult,
  GradCamResult,
  ScanRecord,
  EvaluationMetrics,
} from '../types';

const API_BASE = '/api';

export const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 45000,
});

// Centralized API calls
export const checkSystemHealth = async (): Promise<ServiceHealth> => {
  const response = await axios.get<ServiceHealth>(
    'https://deepguard-ai-xjaz.onrender.com/health',
    { timeout: 30000 }
  );
  return response.data;
};
export const fetchModelsList = async (): Promise<ModelInfo[]> => {
  const response = await apiClient.get<{ models: ModelInfo[] }>('/evaluation/models');
  return response.data.models;
};

export const detectImageFile = async (
  file: File,
  modelName: string = 'efficientnet_b0'
): Promise<ImageDetectionResult> => {
  const formData = new FormData();
  formData.append('image', file);
  formData.append('model_name', modelName);

  const response = await apiClient.post<ImageDetectionResult>('/detect', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};


export const detectVideoFile = async (
  file: File,
  sampleIntervalSec: number = 1.0,
  modelName: string = 'efficientnet_b0'
): Promise<VideoDetectionResult> => {
  const formData = new FormData();
  formData.append('video', file);
  formData.append('sample_interval_sec', sampleIntervalSec.toString());
  formData.append('model_name', modelName);

  const response = await apiClient.post<VideoDetectionResult>(
    '/detect/video',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180000,
    }
  );

  return response.data;
};

export const requestGradCamExplanation = async (
  file: File,
  targetLayer?: string,
  modelName: string = 'efficientnet_b0'
): Promise<GradCamResult> => {
  const formData = new FormData();
  formData.append('image', file);
  formData.append('model_name', modelName);
  if (targetLayer) {
    formData.append('target_layer', targetLayer);
  }

  const response = await apiClient.post<GradCamResult>('/explain/gradcam', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const analyzeWebcamFrame = async (
  frameBlob: Blob,
  modelName: string = 'efficientnet_b0'
): Promise<ImageDetectionResult> => {
  const formData = new FormData();
  formData.append('image', frameBlob, 'webcam_frame.jpg');
  formData.append('model_name', modelName);

  const response = await apiClient.post<ImageDetectionResult>('/detect/frame', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 10000,
  });
  return response.data;
};

export const fetchScanHistory = async (): Promise<ScanRecord[]> => {
  const response = await apiClient.get<ScanRecord[]>('/scans');
  return response.data;
};

export const deleteScanRecord = async (id: string): Promise<void> => {
  await apiClient.delete(`/scans/${id}`);
};

export const fetchEvaluationMetrics = async (): Promise<EvaluationMetrics[]> => {
  const response = await apiClient.get<EvaluationMetrics[]>('/evaluation/results');
  return response.data;
};

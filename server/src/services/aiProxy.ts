import axios, { AxiosInstance } from 'axios';
import FormData from 'form-data';
import { config } from '../config/environment';

const aiClient: AxiosInstance = axios.create({
  baseURL: config.aiServiceUrl,
  timeout: 60_000,
});

async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err: any) {
    if (retries > 0 && err?.response?.status === 503) {
      await new Promise((r) => setTimeout(r, 2000));
      return withRetry(fn, retries - 1);
    }
    throw err;
  }
}

export async function proxyImageDetection(
  buf: Buffer, name: string, mime: string, modelName: string
) {
  const form = new FormData();
  form.append('image', buf, { filename: name, contentType: mime });
  form.append('model_name', modelName);
  return withRetry(() => aiClient.post('/predict/image', form, { headers: form.getHeaders() }));
}

export async function proxyVideoDetection(
  buf: Buffer, name: string, mime: string, modelName: string, interval: number
) {
  const form = new FormData();
  form.append('video', buf, { filename: name, contentType: mime });
  form.append('model_name', modelName);
  form.append('sample_interval_sec', interval.toString());
  return withRetry(() =>
    aiClient.post('/predict/video', form, {
      headers: form.getHeaders(),
      timeout: 120_000,
    })
  );
}

export async function proxyFrameDetection(buf: Buffer, modelName: string) {
  const form = new FormData();
  form.append('image', buf, { filename: 'webcam_frame.jpg', contentType: 'image/jpeg' });
  form.append('model_name', modelName);
  return withRetry(() =>
    aiClient.post('/predict/frame', form, { headers: form.getHeaders(), timeout: 15_000 })
  );
}

export async function proxyGradCam(
  buf: Buffer, name: string, mime: string, modelName: string, targetClass: string
) {
  const form = new FormData();
  form.append('image', buf, { filename: name, contentType: mime });
  form.append('model_name', modelName);
  form.append('target_class', targetClass);
  return withRetry(() => aiClient.post('/explain/gradcam', form, { headers: form.getHeaders() }));
}

export async function fetchEvaluationResults() {
  return aiClient.get('/evaluation/results');
}

export async function fetchModelsList() {
  return aiClient.get('/models');
}

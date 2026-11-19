# DeepGuard AI — REST API Reference

DeepGuard AI employs a decoupled microservices architecture:
- **Backend API Gateway (Express.js):** `http://localhost:5000`
- **AI Computer Vision Inference Service (FastAPI):** `http://localhost:8000`

---

## 1. Backend Gateway Endpoints (`http://localhost:5000`)

### `GET /health`
Returns system heartbeat, uptime, gateway status, database connection, and AI service reachability.

**Response (200 OK):**
```json
{
  "status": "ok",
  "service": "deepguard-backend-gateway",
  "timestamp": "2026-10-29T16:30:00.000Z",
  "uptimeSeconds": 124,
  "environment": "development",
  "services": {
    "gateway": { "status": "healthy", "port": 5000 },
    "aiService": { "status": "connected", "url": "http://localhost:8000" },
    "database": { "status": "connected", "target": "Local MongoDB 8.0" }
  }
}
```

---

### `POST /api/detect`
Upload a single image for deepfake classification.

- **Content-Type:** `multipart/form-data`
- **Fields:**
  - `image`: File (JPEG, PNG, WEBP, max 15MB)
  - `model_name`: String (`"efficientnet_b0"` | `"xception"`, default: `"efficientnet_b0"`)

**Response (200 OK):**
```json
{
  "predicted_class": "real",
  "real_probability": 0.942150,
  "manipulated_probability": 0.057850,
  "model_name": "efficientnet_b0",
  "model_version": "1.0.0",
  "processing_time_ms": 112.4,
  "uncertainty_warning": null,
  "calibrated_note": "Output is a raw softmax probability, not a calibrated confidence score."
}
```

**Error (503 Service Unavailable — Checkpoint Missing):**
```json
{
  "detail": {
    "error": "model_not_ready",
    "message": "Model 'efficientnet_b0' checkpoint not found...",
    "action": "python ai-service/training/train_efficientnet_b0.py"
  }
}
```

---

### `POST /api/detect/frame`
Classify an ephemeral webcam video frame.

- **Content-Type:** `multipart/form-data`
- **Fields:**
  - `image`: Blob / JPEG buffer
  - `model_name`: String (`"efficientnet_b0"` | `"xception"`)

---

### `POST /api/detect/video`
Frame-by-frame temporal video inspection.

- **Content-Type:** `multipart/form-data`
- **Fields:**
  - `video`: File (MP4, MOV, AVI, max 100MB, duration <= 180s)
  - `model_name`: String
  - `sample_interval_sec`: Float (e.g. `1.0`)

**Response (200 OK):**
```json
{
  "media_type": "video",
  "filename": "sample_clip.mp4",
  "duration_sec": 12.5,
  "fps": 30.0,
  "total_frames_in_video": 375,
  "frames_sampled": 13,
  "frames_analyzed": 13,
  "frames_failed": 0,
  "flagged_frames_count": 1,
  "fake_threshold_used": 0.50,
  "video_fake_probability": 0.2314,
  "video_predicted_class": "real",
  "aggregation_rule": "video_fake_probability = 95th percentile of manipulated_probability across all successfully analyzed frames...",
  "processing_time_ms": 1420.5,
  "frames": [
    {
      "frame_index": 0,
      "timestamp_sec": 0.0,
      "predicted_class": "real",
      "real_probability": 0.96,
      "manipulated_probability": 0.04,
      "thumbnail_base64": "/9j/4AAQSkZJRg...",
      "status": "analyzed"
    }
  ]
}
```

---

### `POST /api/explain/gradcam`
Generate Explainable AI Grad-CAM saliency heatmaps.

- **Content-Type:** `multipart/form-data`
- **Fields:**
  - `image`: File (JPEG, PNG, WEBP)
  - `model_name`: String
  - `target_class`: String (`"manipulated"` | `"real"`)

**Response (200 OK):**
```json
{
  "status": "success",
  "model_name": "efficientnet_b0",
  "target_layer": "features.8",
  "predicted_class": "manipulated",
  "real_probability": 0.12,
  "manipulated_probability": 0.88,
  "original_image_base64": "iVBORw0KGgo...",
  "heatmap_base64": "iVBORw0KGgo...",
  "overlay_base64": "iVBORw0KGgo...",
  "heatmap_min": 0.0,
  "heatmap_max": 4.125,
  "explanation_note": "Grad-CAM highlights receptive fields influencing the model's decision..."
}
```

---

### `GET /api/scans`
Retrieve paginated scan audit records from MongoDB.

**Query Parameters:**
- `page`: Integer (default: 1)
- `limit`: Integer (default: 20)
- `media_type`: Optional filter (`image`, `video`, `webcam`)

---

### `DELETE /api/scans/:id`
Delete a specific audit log record by MongoDB ObjectId.

---

### `GET /api/evaluation/results`
Returns real test evaluation metrics saved on disk (`reports/metrics_*.json`).

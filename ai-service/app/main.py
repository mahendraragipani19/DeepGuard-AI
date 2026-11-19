import json
import logging
import os
import platform
import sys
import tempfile
from pathlib import Path

import torch
import torch.nn.functional as F
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.config import (
    CHECKPOINTS,
    DEFAULT_MODEL,
    DEVICE,
    REPORTS_DIR,
    SUPPORTED_MODELS,
    TEMP_DIR,
)
from app.core.exceptions import GradCamError, ModelNotReadyError, VideoProcessingError
from app.core.gradcam import generate_gradcam
from app.core.inference import preprocess_image_bytes, run_inference
from app.core.model_registry import load_model
from app.core.video_processor import analyze_video
from app.schemas.detection import (
    GradCamResponse,
    ImageDetectionResponse,
    VideoDetectionResponse,
)
from app.schemas.health import ModelInfo, ModelsListResponse, ServiceHealthResponse

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="DeepGuard AI — Computer Vision Inference Service",
    description=(
        "Real-time deepfake detection, Grad-CAM explainability, "
        "and fair model evaluation. All predictions come from real model inference."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_VIDEO_TYPES = {"video/mp4", "video/quicktime", "video/x-msvideo", "video/avi"}
MAX_IMAGE_BYTES = 15 * 1024 * 1024
MAX_VIDEO_BYTES = 100 * 1024 * 1024


def _resolve_model(name: str | None) -> str:
    if not name or name not in SUPPORTED_MODELS:
        return DEFAULT_MODEL
    return name


# ─── Health & Models ──────────────────────────────────────────────────────────

@app.get("/health", response_model=ServiceHealthResponse, tags=["System"])
async def health_check():
    """Service availability, device info, and checkpoint presence."""
    ckpt = CHECKPOINTS.get(DEFAULT_MODEL)
    ckpt_exists = ckpt is not None and ckpt.exists()
    return ServiceHealthResponse(
        status="ok",
        service="deepguard-ai-inference",
        version="1.0.0",
        device=DEVICE,
        model_loaded=ckpt_exists,
        active_model=DEFAULT_MODEL if ckpt_exists else None,
        supported_models=SUPPORTED_MODELS,
        system_info={
            "python_version": sys.version.split()[0],
            "platform": platform.platform(),
            "cpu_count": os.cpu_count(),
            "cuda_available": False if DEVICE == "cpu" else True,
        },
    )


@app.get("/models", response_model=ModelsListResponse, tags=["System"])
async def list_models():
    """Supported architectures with checkpoint and evaluation availability."""
    descriptions = {
        "efficientnet_b0": (
            "EfficientNet-B0: Lightweight compound-scaled CNN, ~5.3M parameters, "
            "fine-tuned for deepfake binary classification."
        ),
        "xception": (
            "Xception: Depthwise separable convolution network, ~22M parameters, "
            "trained from scratch on deepfake data."
        ),
    }
    param_counts = {"efficientnet_b0": 5_300_000, "xception": 22_000_000}

    models = []
    for name in SUPPORTED_MODELS:
        ckpt = CHECKPOINTS[name]
        report = REPORTS_DIR / f"metrics_{name}.json"
        models.append(ModelInfo(
            model_name=name,
            architecture=name.upper(),
            checkpoint_exists=ckpt.exists(),
            checkpoint_path=str(ckpt),
            description=descriptions.get(name, "Deepfake detection model"),
            parameters=param_counts.get(name),
            evaluation_available=report.exists(),
        ))
    return ModelsListResponse(models=models)


# ─── Image Detection ─────────────────────────────────────────────────────────

@app.post("/predict/image", response_model=ImageDetectionResponse, tags=["Detection"])
async def predict_image(
    image: UploadFile = File(...),
    model_name: str = Form(DEFAULT_MODEL),
):
    """
    Analyse a single image for deepfake indicators.
    Returns raw softmax probabilities — NOT a calibrated confidence score.
    Returns HTTP 503 if the model checkpoint does not exist.
    """
    if image.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(415, f"Unsupported type '{image.content_type}'. Allowed: JPEG, PNG, WEBP")

    data = await image.read()
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(413, "Image exceeds 15 MB limit.")

    name = _resolve_model(model_name)
    try:
        model = load_model(name)
    except ModelNotReadyError as exc:
        raise HTTPException(503, {"error": "model_not_ready", "message": str(exc),
                                  "action": f"python ai-service/training/train_{name}.py"})

    try:
        tensor = preprocess_image_bytes(data)
        return run_inference(model, tensor, name)
    except ValueError as exc:
        raise HTTPException(422, f"Preprocessing failed: {exc}")


# ─── Webcam Frame Detection ───────────────────────────────────────────────────

@app.post("/predict/frame", response_model=ImageDetectionResponse, tags=["Detection"])
async def predict_frame(
    image: UploadFile = File(...),
    model_name: str = Form(DEFAULT_MODEL),
):
    """
    Analyse a single sampled webcam frame.
    SAMPLED-FRAME ANALYSIS ONLY — not full-stream analysis.
    Frames are NOT stored persistently by this service.
    """
    data = await image.read()
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(413, "Frame exceeds 15 MB limit.")

    name = _resolve_model(model_name)
    try:
        model = load_model(name)
    except ModelNotReadyError as exc:
        raise HTTPException(503, {"error": "model_not_ready", "message": str(exc)})

    try:
        tensor = preprocess_image_bytes(data)
        return run_inference(model, tensor, name)
    except ValueError as exc:
        raise HTTPException(422, f"Frame preprocessing failed: {exc}")


# ─── Video Detection ──────────────────────────────────────────────────────────

@app.post("/predict/video", response_model=VideoDetectionResponse, tags=["Detection"])
async def predict_video(
    video: UploadFile = File(...),
    model_name: str = Form(DEFAULT_MODEL),
    sample_interval_sec: float = Form(1.0),
):
    """
    Frame-by-frame video deepfake analysis.
    Video-level verdict uses 95th-percentile aggregation — see aggregation_rule in response.
    Temporary file is deleted after analysis.
    """
    if video.content_type not in ALLOWED_VIDEO_TYPES:
        raise HTTPException(415, f"Unsupported type '{video.content_type}'. Allowed: MP4, MOV, AVI")

    data = await video.read()
    if len(data) > MAX_VIDEO_BYTES:
        raise HTTPException(413, "Video exceeds 100 MB limit.")

    name = _resolve_model(model_name)
    try:
        model = load_model(name)
    except ModelNotReadyError as exc:
        raise HTTPException(503, {"error": "model_not_ready", "message": str(exc)})

    suffix = Path(video.filename or "upload.mp4").suffix or ".mp4"
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(dir=str(TEMP_DIR), suffix=suffix, delete=False) as tmp:
            tmp.write(data)
            tmp_path = tmp.name

        interval = max(0.1, min(float(sample_interval_sec), 10.0))
        result = analyze_video(
            file_path=tmp_path,
            filename=video.filename or "upload",
            model=model,
            model_name=name,
            sample_interval_sec=interval,
        )
    except VideoProcessingError as exc:
        raise HTTPException(422, str(exc))
    finally:
        if tmp_path:
            try:
                os.unlink(tmp_path)
            except Exception:
                pass

    return result


# ─── Grad-CAM Explainability ─────────────────────────────────────────────────

@app.post("/explain/gradcam", response_model=GradCamResponse, tags=["Explainability"])
async def explain_gradcam(
    image: UploadFile = File(...),
    model_name: str = Form(DEFAULT_MODEL),
    target_class: str = Form("manipulated"),
):
    """
    Generate a Grad-CAM saliency map.
    Highlights regions influencing the model's decision.
    This indicates decision SALIENCE, NOT proof of pixel manipulation.
    """
    if image.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(415, f"Unsupported type '{image.content_type}'.")

    data = await image.read()
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(413, "Image exceeds 15 MB.")

    name = _resolve_model(model_name)
    target_idx = 1 if target_class == "manipulated" else 0

    try:
        model = load_model(name)
    except ModelNotReadyError as exc:
        raise HTTPException(503, {"error": "model_not_ready", "message": str(exc)})

    # Get Grad-CAM target layer
    if hasattr(model, "get_gradcam_target_layer"):
        target_layer = model.get_gradcam_target_layer()
        layer_name = getattr(model, "GRADCAM_LAYER_NAME", "unknown")
    elif hasattr(model, "backbone") and hasattr(model.backbone, "features"):
        target_layer = model.backbone.features[8]
        layer_name = "features.8"
    else:
        raise HTTPException(422, "Model does not expose a Grad-CAM target layer.")

    # Normal inference for prediction display
    try:
        tensor = preprocess_image_bytes(data)
        with torch.no_grad():
            logits = model(tensor)
            probs  = F.softmax(logits, dim=1)
        real_prob = float(probs[0, 0].item())
        fake_prob = float(probs[0, 1].item())
        predicted_class = "real" if real_prob >= fake_prob else "manipulated"
    except Exception as exc:
        raise HTTPException(500, f"Inference failed: {exc}")

    try:
        cam_data = generate_gradcam(
            model=model,
            image_bytes=data,
            target_class_idx=target_idx,
            target_layer=target_layer,
        )
    except GradCamError as exc:
        raise HTTPException(500, f"Grad-CAM failed: {exc}")

    return GradCamResponse(
        status="success",
        model_name=name,
        target_layer=layer_name,
        predicted_class=predicted_class,
        real_probability=round(real_prob, 6),
        manipulated_probability=round(fake_prob, 6),
        original_image_base64=cam_data["original_b64"],
        heatmap_base64=cam_data["heatmap_b64"],
        overlay_base64=cam_data["overlay_b64"],
        heatmap_min=cam_data["heatmap_min"],
        heatmap_max=cam_data["heatmap_max"],
    )


# ─── Evaluation Results ───────────────────────────────────────────────────────

@app.get("/evaluation/results", tags=["Evaluation"])
async def get_all_evaluation_results():
    """
    Load evaluation metric JSON files from reports/.
    Returns empty list (not fabricated data) if no evaluations have been run.
    """
    results = []
    for name in SUPPORTED_MODELS:
        report = REPORTS_DIR / f"metrics_{name}.json"
        if report.exists():
            try:
                with open(report, encoding="utf-8") as f:
                    results.append(json.load(f))
            except Exception as exc:
                logger.error(f"Failed to read {report}: {exc}")
    return results


@app.get("/evaluation/results/{model_name}", tags=["Evaluation"])
async def get_model_evaluation(model_name: str):
    """Return evaluation metrics for a specific model. 404 if not yet evaluated."""
    if model_name not in SUPPORTED_MODELS:
        raise HTTPException(404, f"Unknown model '{model_name}'")

    report = REPORTS_DIR / f"metrics_{model_name}.json"
    if not report.exists():
        raise HTTPException(404, {
            "error": "evaluation_not_available",
            "message": f"Model '{model_name}' has not been evaluated yet.",
            "action": f"python ai-service/evaluation/evaluate.py --model {model_name}",
        })

    with open(report, encoding="utf-8") as f:
        return json.load(f)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)

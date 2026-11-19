from pydantic import BaseModel
from typing import List, Optional, Literal

# ─────────────────────────────────────────────
# Single Image / Frame Prediction
# ─────────────────────────────────────────────
class ImageDetectionResponse(BaseModel):
    predicted_class: Literal["real", "manipulated"]
    real_probability: float
    manipulated_probability: float
    model_name: str
    model_version: str
    processing_time_ms: float
    uncertainty_warning: Optional[str] = None
    calibrated_note: str = (
        "Output is a raw softmax probability, not a calibrated confidence score. "
        "Treat as an estimate only."
    )

# ─────────────────────────────────────────────
# Per-Frame Result (for Video)
# ─────────────────────────────────────────────
class FrameResult(BaseModel):
    frame_index: int
    timestamp_sec: float
    predicted_class: Literal["real", "manipulated"]
    real_probability: float
    manipulated_probability: float
    thumbnail_base64: Optional[str] = None
    status: Literal["analyzed", "failed", "skipped"] = "analyzed"
    error_message: Optional[str] = None

# ─────────────────────────────────────────────
# Video Detection Response
# ─────────────────────────────────────────────
class VideoDetectionResponse(BaseModel):
    media_type: Literal["video"] = "video"
    filename: str
    duration_sec: float
    fps: float
    total_frames_in_video: int
    frames_sampled: int
    frames_analyzed: int
    frames_failed: int
    flagged_frames_count: int
    fake_threshold_used: float
    video_fake_probability: float
    video_predicted_class: Literal["real", "manipulated"]
    aggregation_rule: str
    processing_time_ms: float
    model_name: str
    frames: List[FrameResult]

# ─────────────────────────────────────────────
# Grad-CAM Explainability Response
# ─────────────────────────────────────────────
class GradCamResponse(BaseModel):
    status: Literal["success", "error"] = "success"
    model_name: str
    target_layer: str
    predicted_class: Literal["real", "manipulated"]
    real_probability: float
    manipulated_probability: float
    original_image_base64: str
    heatmap_base64: str
    overlay_base64: str
    heatmap_min: float
    heatmap_max: float
    explanation_note: str = (
        "Grad-CAM highlights receptive fields influencing the model's decision. "
        "It indicates decision salience, NOT forensic proof of pixel alteration."
    )
    error_message: Optional[str] = None

# ─────────────────────────────────────────────
# Evaluation Metrics
# ─────────────────────────────────────────────
class ConfusionMatrix(BaseModel):
    tp: int  # True Positive  — Fake predicted as Fake
    fp: int  # False Positive — Real predicted as Fake
    tn: int  # True Negative  — Real predicted as Real
    fn: int  # False Negative — Fake predicted as Real

class EvaluationMetricsResponse(BaseModel):
    model_name: str
    architecture: str
    dataset_name: str
    test_samples_count: int
    evaluation_date: str
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    roc_auc: float
    confusion_matrix: ConfusionMatrix
    latency_ms: float
    model_size_mb: float
    threshold_used: float
    roc_curve_fpr: Optional[List[float]] = None
    roc_curve_tpr: Optional[List[float]] = None

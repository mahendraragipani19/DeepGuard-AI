"""
Video analysis: frame extraction, per-frame inference, and result aggregation.

Aggregation rule:
  video_fake_probability = 95th percentile of manipulated_probability
  across all successfully analysed frames.
  Video classification threshold: 0.50.

Temporary files are always cleaned up (try/finally in caller).
"""
import os
import time
import base64
import logging

import cv2
import numpy as np
import torch.nn as nn

from app.config import DEFAULT_SAMPLE_INTERVAL_SEC, MAX_VIDEO_DURATION_SEC, FAKE_THRESHOLD
from app.core.exceptions import VideoProcessingError
from app.core.inference import preprocess_image_bytes, run_inference
from app.schemas.detection import FrameResult, VideoDetectionResponse

logger = logging.getLogger(__name__)


def validate_video(file_path: str) -> dict:
    """Open and validate a video file. Returns metadata dict."""
    cap = cv2.VideoCapture(file_path)
    if not cap.isOpened():
        raise VideoProcessingError(f"Cannot open video file: {file_path}")

    fps          = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    cap.release()

    if fps <= 0:
        raise VideoProcessingError("Invalid FPS — video may be corrupted.")

    duration_sec = total_frames / fps
    if duration_sec > MAX_VIDEO_DURATION_SEC:
        raise VideoProcessingError(
            f"Video duration {duration_sec:.1f}s exceeds maximum "
            f"{MAX_VIDEO_DURATION_SEC}s (3 minutes)."
        )

    # Confirm at least one frame is decodable
    cap2 = cv2.VideoCapture(file_path)
    ok, _ = cap2.read()
    cap2.release()
    if not ok:
        raise VideoProcessingError(
            "Video cannot be decoded — first frame read failed."
        )

    return {"duration_sec": duration_sec, "fps": fps, "total_frames": total_frames}


def _frame_to_jpeg_bytes(bgr: np.ndarray) -> bytes:
    _, buf = cv2.imencode(".jpg", bgr, [cv2.IMWRITE_JPEG_QUALITY, 85])
    return buf.tobytes()


def _frame_to_thumb_b64(bgr: np.ndarray, size=(128, 72)) -> str:
    thumb = cv2.resize(bgr, size)
    _, buf = cv2.imencode(".jpg", thumb, [cv2.IMWRITE_JPEG_QUALITY, 70])
    return base64.b64encode(buf.tobytes()).decode("utf-8")


def analyze_video(
    file_path: str,
    filename: str,
    model: nn.Module,
    model_name: str,
    sample_interval_sec: float = DEFAULT_SAMPLE_INTERVAL_SEC,
    fake_threshold: float = FAKE_THRESHOLD,
) -> VideoDetectionResponse:
    """Sample frames from video, run inference on each, and aggregate."""
    start_total = time.perf_counter()

    info = validate_video(file_path)
    duration_sec = info["duration_sec"]
    fps = info["fps"]
    total_frames = info["total_frames"]

    cap = cv2.VideoCapture(file_path)

    # Limit video inference to a maximum of 30 sampled frames.
    max_sampled_frames = 30
    effective_interval = max(
        sample_interval_sec,
        duration_sec / max_sampled_frames
    )
    frame_interval = max(1, int(fps * effective_interval))
    frame_results  = []
    frame_index    = 0
    sampled_count  = 0
    failed_count   = 0
    current_frame  = 0

    while True:
        ret, bgr = cap.read()
        if not ret:
            break

        if current_frame % frame_interval == 0:
            timestamp_sec = round(current_frame / fps, 3)
            thumb_b64     = _frame_to_thumb_b64(bgr)

            try:
                jpeg  = _frame_to_jpeg_bytes(bgr)
                tensor = preprocess_image_bytes(jpeg)
                res   = run_inference(model, tensor, model_name)

                frame_results.append(FrameResult(
                    frame_index=frame_index,
                    timestamp_sec=timestamp_sec,
                    predicted_class=res.predicted_class,
                    real_probability=res.real_probability,
                    manipulated_probability=res.manipulated_probability,
                    thumbnail_base64=thumb_b64,
                    status="analyzed",
                ))
            except Exception as exc:
                logger.warning(f"Frame {current_frame} @ {timestamp_sec}s failed: {exc}")
                frame_results.append(FrameResult(
                    frame_index=frame_index,
                    timestamp_sec=timestamp_sec,
                    predicted_class="real",
                    real_probability=0.0,
                    manipulated_probability=0.0,
                    thumbnail_base64=thumb_b64,
                    status="failed",
                    error_message=str(exc),
                ))
                failed_count += 1

            frame_index   += 1
            sampled_count += 1

        current_frame += 1

    cap.release()

    analyzed = [f for f in frame_results if f.status == "analyzed"]
    if not analyzed:
        raise VideoProcessingError("No frames could be analyzed successfully.")

    fake_probs       = [f.manipulated_probability for f in analyzed]
    video_fake_prob  = round(float(np.percentile(fake_probs, 95)), 6)
    video_class      = "manipulated" if video_fake_prob >= fake_threshold else "real"
    flagged_count    = sum(1 for f in analyzed if f.manipulated_probability >= fake_threshold)
    total_ms         = round((time.perf_counter() - start_total) * 1000, 2)

    AGGREGATION_RULE = (
        "video_fake_probability = 95th percentile of manipulated_probability "
        "across all successfully analyzed frames. "
        f"Binary threshold: {fake_threshold:.2f}. "
        "A single flagged frame does not determine the video verdict. "
        "This aggregation rule has NOT been independently validated as a reliable video-level classifier."
    )

    return VideoDetectionResponse(
        media_type="video",
        filename=filename,
        duration_sec=round(duration_sec, 2),
        fps=round(fps, 2),
        total_frames_in_video=total_frames,
        frames_sampled=sampled_count,
        frames_analyzed=len(analyzed),
        frames_failed=failed_count,
        flagged_frames_count=flagged_count,
        fake_threshold_used=fake_threshold,
        video_fake_probability=video_fake_prob,
        video_predicted_class=video_class,
        aggregation_rule=AGGREGATION_RULE,
        processing_time_ms=total_ms,
        model_name=model_name,
        frames=frame_results,
    )

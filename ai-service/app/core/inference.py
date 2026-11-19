"""
Inference pipeline: preprocessing + forward pass + structured output.

Class mapping:
  index 0 -> "real"
  index 1 -> "manipulated"

CRITICAL: Never return random scores. If model is not loaded, caller
receives ModelNotReadyError from model_registry.
"""
import io
import time
import logging

import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image
from torchvision import transforms

from app.config import DEVICE, IMAGE_SIZE, NORM_MEAN, NORM_STD
from app.schemas.detection import ImageDetectionResponse

logger = logging.getLogger(__name__)

# Preprocessing transform — identical for training and inference
_preprocess = transforms.Compose([
    transforms.Resize(IMAGE_SIZE),
    transforms.CenterCrop(IMAGE_SIZE),
    transforms.ToTensor(),
    transforms.Normalize(mean=NORM_MEAN, std=NORM_STD),
])


def preprocess_image_bytes(image_bytes: bytes) -> torch.Tensor:
    """
    Convert raw image bytes to a normalised float tensor.

    Args:
        image_bytes: Raw file bytes (JPEG, PNG, WEBP)

    Returns:
        Tensor of shape (1, 3, 224, 224) on the configured device

    Raises:
        ValueError: if the bytes cannot be decoded as an image
    """
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception as exc:
        raise ValueError(f"Cannot decode image bytes: {exc}") from exc

    tensor = _preprocess(img)       # (3, H, W)
    tensor = tensor.unsqueeze(0)    # (1, 3, H, W)
    return tensor.to(DEVICE)


def run_inference(
    model: nn.Module,
    tensor: torch.Tensor,
    model_name: str,
) -> ImageDetectionResponse:
    """
    Run a forward pass and return a structured prediction.

    Args:
        model:      Loaded nn.Module in eval() mode
        tensor:     Preprocessed image tensor (1, 3, H, W)
        model_name: Identifier string for the response

    Returns:
        ImageDetectionResponse with probabilities and optional uncertainty note
    """
    start = time.perf_counter()

    with torch.no_grad():
        logits = model(tensor)               # (1, num_classes)
        probs = F.softmax(logits, dim=1)     # (1, 2)

    elapsed_ms = (time.perf_counter() - start) * 1000.0

    real_prob = float(probs[0, 0].item())
    fake_prob = float(probs[0, 1].item())
    predicted_class = "real" if real_prob >= fake_prob else "manipulated"

    uncertainty: str | None = None
    if max(real_prob, fake_prob) < 0.60:
        uncertainty = (
            f"Low confidence: max probability is {max(real_prob, fake_prob):.2f}. "
            "Result is highly uncertain — treat with caution."
        )

    version = getattr(model, "VERSION", "1.0.0")

    return ImageDetectionResponse(
        predicted_class=predicted_class,
        real_probability=round(real_prob, 6),
        manipulated_probability=round(fake_prob, 6),
        model_name=model_name,
        model_version=version,
        processing_time_ms=round(elapsed_ms, 2),
        uncertainty_warning=uncertainty,
    )

"""
Grad-CAM implementation using PyTorch forward/backward hooks.

IMPORTANT: Gradients MUST be enabled during Grad-CAM. This module does NOT
wrap the forward/backward pass in torch.no_grad().

NEVER fabricates a heatmap if computation fails — raises GradCamError instead.
"""
import io
import base64
import logging

import cv2
import numpy as np
import torch
import torch.nn as nn
from PIL import Image

from app.config import DEVICE
from app.core.exceptions import GradCamError
from app.core.inference import preprocess_image_bytes

logger = logging.getLogger(__name__)


def _array_to_b64_png(arr: np.ndarray) -> str:
    """Convert (H, W, 3) uint8 numpy array to base64 PNG string."""
    img = Image.fromarray(arr.astype(np.uint8))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("utf-8")


def generate_gradcam(
    model: nn.Module,
    image_bytes: bytes,
    target_class_idx: int,
    target_layer: nn.Module,
) -> dict:
    """
    Generate a Grad-CAM heatmap for the given image and target class.

    Returns dict with keys:
        original_b64  - base64 PNG of resized original image
        heatmap_b64   - base64 PNG of Grad-CAM heatmap (jet colormap)
        overlay_b64   - base64 PNG of heatmap overlaid on original
        heatmap_min   - float, minimum raw activation value
        heatmap_max   - float, maximum raw activation value

    Raises:
        GradCamError: on any failure
    """
    # 1. Decode original image for display
    try:
        original_pil = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception as exc:
        raise GradCamError(f"Cannot decode image: {exc}") from exc

    original_resized = original_pil.resize((224, 224), Image.LANCZOS)
    original_np = np.array(original_resized, dtype=np.uint8)

    # 2. Preprocess tensor
    tensor = preprocess_image_bytes(image_bytes)   # (1, 3, 224, 224)
    tensor.requires_grad_(True)

    # 3. Register hooks
    activations: dict = {}
    gradients: dict = {}

    def forward_hook(module, inp, out):
        activations["value"] = out.detach().clone()

    def backward_hook(module, grad_in, grad_out):
        gradients["value"] = grad_out[0].detach().clone()

    fwd_handle = target_layer.register_forward_hook(forward_hook)
    bwd_handle = target_layer.register_full_backward_hook(backward_hook)

    try:
        model.eval()
        logits = model(tensor)

        if "value" not in activations:
            raise GradCamError(
                "Forward hook did not fire — target_layer may be incorrect."
            )

        model.zero_grad()
        score = logits[0, target_class_idx]
        score.backward()

        if "value" not in gradients:
            raise GradCamError(
                "Backward hook did not fire — target_layer may be incorrect."
            )

        # 4. Compute Grad-CAM
        grads = gradients["value"]   # (1, C, H, W)
        acts  = activations["value"] # (1, C, H, W)

        alpha = grads.mean(dim=(2, 3), keepdim=True)      # (1, C, 1, 1)
        cam   = (alpha * acts).sum(dim=1, keepdim=True)   # (1, 1, H, W)
        cam   = torch.clamp(cam, min=0)                   # ReLU

        cam_np = cam.squeeze().cpu().numpy()               # (h, w)

        heatmap_min = float(cam_np.min())
        heatmap_max = float(cam_np.max())

        if not np.all(np.isfinite(cam_np)):
            raise GradCamError("Heatmap contains non-finite values (NaN or Inf).")

        # Normalise to [0, 1]
        r = heatmap_max - heatmap_min
        if r < 1e-8:
            cam_norm = np.zeros_like(cam_np, dtype=np.float32)
            logger.warning("Grad-CAM heatmap has near-zero range — returning flat map.")
        else:
            cam_norm = (cam_np - heatmap_min) / r

        # Convert to uint8 and resize to 224x224
        cam_uint8 = (cam_norm * 255).astype(np.uint8)
        cam_resized = cv2.resize(cam_uint8, (224, 224), interpolation=cv2.INTER_LANCZOS4)

        # Apply JET colormap via OpenCV (BGR -> RGB)
        heatmap_bgr = cv2.applyColorMap(cam_resized, cv2.COLORMAP_JET)
        heatmap_rgb = cv2.cvtColor(heatmap_bgr, cv2.COLOR_BGR2RGB)

        # Overlay: blend heatmap onto original (alpha=0.4)
        alpha_blend = 0.4
        overlay = (
            (1 - alpha_blend) * original_np.astype(np.float32)
            + alpha_blend * heatmap_rgb.astype(np.float32)
        ).clip(0, 255).astype(np.uint8)

    finally:
        fwd_handle.remove()
        bwd_handle.remove()

    return {
        "original_b64": _array_to_b64_png(original_np),
        "heatmap_b64":  _array_to_b64_png(heatmap_rgb),
        "overlay_b64":  _array_to_b64_png(overlay),
        "heatmap_min":  heatmap_min,
        "heatmap_max":  heatmap_max,
    }

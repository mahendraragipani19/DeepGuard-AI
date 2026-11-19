"""
Model registry: loads, caches, and validates deepfake detection models.

CRITICAL: If a checkpoint does not exist, raises ModelNotReadyError.
Never falls through to random output or a placeholder model.
"""
import logging
from typing import Dict

import torch
import torch.nn as nn

from app.config import CHECKPOINTS, DEVICE, SUPPORTED_MODELS
from app.core.exceptions import ModelNotReadyError

logger = logging.getLogger(__name__)

# Module-level cache: avoids reloading on every request
_model_cache: Dict[str, nn.Module] = {}


def load_model(model_name: str) -> nn.Module:
    """
    Load a deepfake detection model from checkpoint.

    Args:
        model_name: One of SUPPORTED_MODELS ('efficientnet_b0', 'xception')

    Returns:
        nn.Module in eval() mode on the configured device

    Raises:
        ValueError: if model_name is not supported
        ModelNotReadyError: if checkpoint file does not exist on disk
    """
    if model_name not in SUPPORTED_MODELS:
        raise ValueError(
            f"Unsupported model '{model_name}'. Supported: {SUPPORTED_MODELS}"
        )

    # Return cached instance if available
    if model_name in _model_cache:
        return _model_cache[model_name]

    checkpoint_path = CHECKPOINTS[model_name]

    if not checkpoint_path.exists():
        raise ModelNotReadyError(model_name, str(checkpoint_path))

    logger.info(f"Loading {model_name} from {checkpoint_path} onto {DEVICE}...")

    model = _build_architecture(model_name)

    # Load the saved state dict
    state = torch.load(str(checkpoint_path), map_location=DEVICE, weights_only=True)

    # Handle both direct state_dict and checkpoint dicts
    if isinstance(state, dict) and "model_state_dict" in state:
        state_dict = state["model_state_dict"]
    else:
        state_dict = state

    if model_name == "efficientnet_b0":
        # EfficientNetB0Deepfake wraps backbone; checkpoint saves backbone.state_dict()
        model.backbone.load_state_dict(state_dict)
    else:
        model.load_state_dict(state_dict)

    model.to(DEVICE)
    model.eval()

    _model_cache[model_name] = model
    logger.info(f"Model '{model_name}' loaded and cached successfully.")
    return model


def _build_architecture(model_name: str) -> nn.Module:
    """Instantiate the architecture (no weights) for a given model name."""
    if model_name == "efficientnet_b0":
        from app.models.efficientnet import EfficientNetB0Deepfake
        return EfficientNetB0Deepfake(pretrained=False)
    elif model_name == "xception":
        from app.models.xception import XceptionDeepfake
        return XceptionDeepfake(num_classes=2)
    raise ValueError(f"No architecture registered for '{model_name}'")


def get_cached_model_names() -> list:
    """Returns list of currently loaded (cached) model names."""
    return list(_model_cache.keys())


def clear_cache() -> None:
    """Clear the model cache (for testing)."""
    _model_cache.clear()

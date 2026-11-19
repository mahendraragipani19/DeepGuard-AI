"""Custom exceptions for the DeepGuard AI inference service."""


class ModelNotReadyError(Exception):
    """Raised when a model checkpoint does not exist on disk."""

    def __init__(self, model_name: str, checkpoint_path: str):
        self.model_name = model_name
        self.checkpoint_path = checkpoint_path
        super().__init__(
            f"Model '{model_name}' checkpoint not found at '{checkpoint_path}'. "
            f"Train the model first using: python ai-service/training/train_{model_name}.py"
        )


class VideoProcessingError(Exception):
    """Raised when a video cannot be decoded or processed."""
    pass


class GradCamError(Exception):
    """Raised when Grad-CAM generation fails."""
    pass

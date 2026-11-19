import os
from pathlib import Path

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
ARTIFACTS_DIR = BASE_DIR / "artifacts"
REPORTS_DIR = BASE_DIR / "reports"
DATASETS_DIR = BASE_DIR / "datasets"
TEMP_DIR = BASE_DIR / "temp"

# Ensure directories exist
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
REPORTS_DIR.mkdir(parents=True, exist_ok=True)
DATASETS_DIR.mkdir(parents=True, exist_ok=True)
TEMP_DIR.mkdir(parents=True, exist_ok=True)
(TEMP_DIR / "torch").mkdir(parents=True, exist_ok=True)
(TEMP_DIR / "matplotlib").mkdir(parents=True, exist_ok=True)

# Set writable cache directories inside workspace
os.environ["TORCH_HOME"] = str(TEMP_DIR / "torch")
os.environ["MPLCONFIGDIR"] = str(TEMP_DIR / "matplotlib")

# Device Configuration
# CPU-first default, with CUDA auto-detection
DEVICE = "cpu"
try:
    import torch
    if torch.cuda.is_available():
        DEVICE = "cuda"
except ImportError:
    pass

# Model configurations
SUPPORTED_MODELS = ["efficientnet_b0", "xception"]
DEFAULT_MODEL = "efficientnet_b0"

CHECKPOINTS = {
    "efficientnet_b0": ARTIFACTS_DIR / "efficientnet_b0_deepfake.pth",
    "xception": ARTIFACTS_DIR / "xception_deepfake.pth",
}

# Image Preprocessing Constants
IMAGE_SIZE = (224, 224)
NORM_MEAN = [0.485, 0.456, 0.406]
NORM_STD = [0.229, 0.224, 0.225]

# Video Sampling Defaults
DEFAULT_SAMPLE_INTERVAL_SEC = 1.0  # Sample 1 frame every second
MAX_VIDEO_DURATION_SEC = 180  # Max 3 minutes
FAKE_THRESHOLD = 0.50  # Probability threshold for binary classification

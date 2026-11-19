import sys
from pathlib import Path
import torch

# Add ai-service to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent / "ai-service"))

from app.models.xception import XceptionDeepfake

def test_xception_model():
    print("Instantiating XceptionDeepfake from scratch...")
    model = XceptionDeepfake(num_classes=2)
    model.eval()

    # Create dummy batch (1, 3, 224, 224)
    dummy_input = torch.randn(1, 3, 224, 224)
    print("Running forward pass...")
    with torch.no_grad():
        out = model(dummy_input)

    print("Output shape:", out.shape)
    assert out.shape == (1, 2), f"Expected shape (1, 2), got {out.shape}"

    # Verify Grad-CAM target layer
    target_layer = model.get_gradcam_target_layer()
    assert target_layer is not None, "Target layer for Grad-CAM is None"
    print("Grad-CAM target layer:", target_layer)
    print("ALL XCEPTION UNIT TESTS PASSED!")

if __name__ == "__main__":
    test_xception_model()

import sys
from pathlib import Path
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent / "ai-service"))

from app.core.model_registry import load_model
from app.core.exceptions import ModelNotReadyError

def test_missing_checkpoint_raises_model_not_ready():
    print("Testing load_model for missing checkpoint...")
    try:
        load_model("efficientnet_b0")
        assert False, "Should have raised ModelNotReadyError because checkpoint does not exist"
    except ModelNotReadyError as e:
        print("Successfully caught expected ModelNotReadyError:", e)
        assert "checkpoint not found" in str(e)
        assert e.model_name == "efficientnet_b0"
        print("VERIFIED: load_model directly raises ModelNotReadyError when checkpoint is absent.")

if __name__ == "__main__":
    test_missing_checkpoint_raises_model_not_ready()

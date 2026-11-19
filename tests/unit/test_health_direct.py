import sys
import asyncio
from pathlib import Path

# Add ai-service to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent / "ai-service"))

from app.main import health_check, list_models

async def run_direct_route_tests():
    print("Testing health_check() route handler directly...")
    health = await health_check()
    print("Health Status:", health.status)
    print("AI Service:", health.service)
    print("Device:", health.device)
    print("Model Loaded:", health.model_loaded)
    assert health.status == "ok"
    assert health.service == "deepguard-ai-inference"
    assert health.device == "cpu"

    print("\nTesting list_models() route handler directly...")
    models_res = await list_models()
    model_names = [m.model_name for m in models_res.models]
    print("Supported Models:", model_names)
    assert "efficientnet_b0" in model_names
    assert "xception" in model_names
    for m in models_res.models:
        print(f"  - {m.model_name}: checkpoint_exists={m.checkpoint_exists}, eval_available={m.evaluation_available}")

    print("\nALL DIRECT ROUTE TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(run_direct_route_tests())

import sys
import asyncio
from pathlib import Path
import httpx

# Add ai-service to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent / "ai-service"))

from app.main import app

async def run_async_tests():
    print("Testing with httpx.AsyncClient and ASGITransport...")
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        print("Testing /health endpoint...")
        response = await client.get("/health")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        print("Health Response:", data)
        assert data["status"] == "ok"
        assert data["service"] == "deepguard-ai-inference"
        assert "device" in data
        assert "model_loaded" in data

        print("Testing /models endpoint...")
        response = await client.get("/models")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        models_data = response.json()
        print("Models Response:", models_data)
        assert "models" in models_data
        assert len(models_data["models"]) >= 2
    
    print("ALL HEALTH AND MODEL TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(run_async_tests())

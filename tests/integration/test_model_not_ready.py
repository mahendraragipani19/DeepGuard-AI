import sys
import io
import asyncio
from pathlib import Path
from PIL import Image
import httpx

# Add ai-service to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent / "ai-service"))

from app.main import app

async def test_model_not_ready():
    print("Testing that missing checkpoint returns explicit HTTP 503...")
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        # Create a small valid test JPEG in memory
        img = Image.new("RGB", (224, 224), color=(73, 109, 137))
        buf = io.BytesIO()
        img.save(buf, format="JPEG")
        buf.seek(0)

        files = {"image": ("test_face.jpg", buf.getvalue(), "image/jpeg")}
        data = {"model_name": "efficientnet_b0"}

        response = await client.post("/predict/image", files=files, data=data)
        print("Response status code:", response.status_code)
        print("Response payload:", response.json())

        # If checkpoint does not exist, status must be 503 with model_not_ready error
        assert response.status_code == 503, f"Expected 503, got {response.status_code}"
        detail = response.json()["detail"]
        assert detail["error"] == "model_not_ready"
        print("VERIFIED: System explicitly refuses inference with 503 when checkpoint is absent.")

if __name__ == "__main__":
    asyncio.run(test_model_not_ready())

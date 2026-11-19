"""
Sample Dataset Generator for DeepGuard AI.
Generates an initial lightweight labeled dataset (real vs. manipulated)
to allow students to verify end-to-end training, checkpoint saving, 
and real model inference immediately on local CPU.

All generated samples are saved to: ai-service/datasets/sample_data/
    - real/
    - fake/
"""
import os
import sys
from pathlib import Path
import numpy as np
import cv2

BASE_DIR = Path(__file__).resolve().parent.parent
SAMPLE_DATA_DIR = BASE_DIR / "datasets" / "sample_data"
REAL_DIR = SAMPLE_DATA_DIR / "real"
FAKE_DIR = SAMPLE_DATA_DIR / "fake"

REAL_DIR.mkdir(parents=True, exist_ok=True)
FAKE_DIR.mkdir(parents=True, exist_ok=True)

def generate_face_canvas(seed: int, is_manipulated: bool = False) -> np.ndarray:
    rng = np.random.RandomState(seed)
    
    # Base canvas (skin tone variations)
    canvas = np.zeros((224, 224, 3), dtype=np.uint8)
    base_color = rng.randint(180, 240), rng.randint(140, 200), rng.randint(120, 180)
    canvas[:] = (base_color[2], base_color[1], base_color[0])  # BGR
    
    # Face oval
    center = (112, 112)
    axes = (rng.randint(60, 75), rng.randint(75, 95))
    face_color = (int(base_color[2] * 0.9), int(base_color[1] * 0.9), int(base_color[0] * 0.9))
    cv2.ellipse(canvas, center, axes, 0, 0, 360, face_color, -1)
    
    # Eyes
    eye_y = center[1] - rng.randint(15, 25)
    eye_offset = rng.randint(25, 35)
    cv2.circle(canvas, (center[0] - eye_offset, eye_y), 8, (255, 255, 255), -1)
    cv2.circle(canvas, (center[0] + eye_offset, eye_y), 8, (255, 255, 255), -1)
    cv2.circle(canvas, (center[0] - eye_offset, eye_y), 4, (50, 30, 20), -1)
    cv2.circle(canvas, (center[0] + eye_offset, eye_y), 4, (50, 30, 20), -1)
    
    # Mouth
    mouth_y = center[1] + rng.randint(30, 45)
    cv2.ellipse(canvas, (center[0], mouth_y), (rng.randint(18, 28), rng.randint(6, 12)), 0, 0, 180, (40, 40, 180), -1)

    # Smooth authentic faces
    canvas = cv2.GaussianBlur(canvas, (5, 5), 1.5)

    if is_manipulated:
        # Introduce synthetic manipulation artifacts common in deepfakes:
        # 1. Blurring boundary discontinuity around mouth/eyes
        mask = np.zeros((224, 224), dtype=np.uint8)
        cv2.circle(mask, (center[0], mouth_y), 30, 255, -1)
        blurred_region = cv2.GaussianBlur(canvas, (15, 15), 5.0)
        canvas[mask == 255] = blurred_region[mask == 255]
        
        # 2. Add subtle high-frequency Poisson noise in swapped region
        noise = rng.normal(0, 15, canvas.shape).astype(np.int16)
        noisy = np.clip(canvas.astype(np.int16) + noise, 0, 255).astype(np.uint8)
        canvas[mask == 255] = noisy[mask == 255]

    return canvas

def main():
    print(f"Generating academic sample dataset in: {SAMPLE_DATA_DIR}")
    num_samples = 30  # 30 real, 30 fake (total 60)

    for i in range(num_samples):
        real_img = generate_face_canvas(seed=1000 + i, is_manipulated=False)
        real_path = REAL_DIR / f"real_{i+1:03d}.jpg"
        cv2.imwrite(str(real_path), real_img)

        fake_img = generate_face_canvas(seed=2000 + i, is_manipulated=True)
        fake_path = FAKE_DIR / f"fake_{i+1:03d}.jpg"
        cv2.imwrite(str(fake_path), fake_img)

    print(f"Generated {num_samples} authentic and {num_samples} manipulated facial samples.")
    print("Next step: Set DEEPGUARD_DATASET_PATH to this folder and run prepare_dataset.py")

if __name__ == "__main__":
    main()

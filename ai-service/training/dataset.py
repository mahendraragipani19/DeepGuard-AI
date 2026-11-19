"""
PyTorch Dataset for deepfake detection training.
Reads from split_manifest.json created by prepare_dataset.py.

Labels: 0 = real, 1 = manipulated
"""
import json
from pathlib import Path
from typing import Literal

import torch
from PIL import Image
from torch.utils.data import Dataset
from torchvision import transforms

BASE_DIR      = Path(__file__).resolve().parent.parent
MANIFEST_PATH = BASE_DIR / "datasets" / "splits" / "split_manifest.json"

TRAIN_TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.RandomHorizontalFlip(),
    transforms.ColorJitter(brightness=0.2, contrast=0.2),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

EVAL_TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.CenterCrop((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])


class DeepfakeDataset(Dataset):
    def __init__(self, split: Literal["train", "val", "test"], transform=None):
        if not MANIFEST_PATH.exists():
            raise FileNotFoundError(
                f"Split manifest not found at {MANIFEST_PATH}. "
                "Run: python ai-service/datasets/prepare_dataset.py"
            )
        with open(MANIFEST_PATH, encoding="utf-8") as f:
            manifest = json.load(f)

        split_data = manifest["splits"][split]
        self.samples = (
            [(p, 0) for p in split_data["real"]] +
            [(p, 1) for p in split_data["fake"]]
        )
        self.transform = transform or (
            TRAIN_TRANSFORM if split == "train" else EVAL_TRANSFORM
        )

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        path, label = self.samples[idx]
        try:
            img = Image.open(path).convert("RGB")
        except Exception as exc:
            raise RuntimeError(f"Failed to load image at {path}: {exc}") from exc
        if self.transform:
            img = self.transform(img)
        return img, torch.tensor(label, dtype=torch.long)

"""
Training script for Xception deepfake classifier.

CPU-compatible configuration:
  batch_size=4, image=224x224, epochs=10, lr=1e-4, early_stopping patience=3, seed=42
  pretrained=False (Xception implemented from scratch — no ImageNet weights)

Checkpoint saved to: ai-service/artifacts/xception_deepfake.pth

Usage (from project root):
    ai-service\\.venv\\Scripts\\python.exe ai-service/training/train_xception.py
"""
import json
import logging
import random
import sys
import time
from pathlib import Path

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from app.models.xception import XceptionDeepfake
from training.dataset import EVAL_TRANSFORM, TRAIN_TRANSFORM, DeepfakeDataset

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

SEED     = 42
BATCH    = 4     # smaller batch — Xception is larger
EPOCHS   = 10
LR       = 1e-4
PATIENCE = 3
DEVICE   = "cuda" if torch.cuda.is_available() else "cpu"
CKPT     = BASE_DIR / "artifacts" / "xception_deepfake.pth"

random.seed(SEED)
torch.manual_seed(SEED)
logger.info(f"Device: {DEVICE}")
logger.info("NOTE: Xception has no pretrained ImageNet weights. Requires more training data.")


def train_epoch(model, loader, opt, criterion):
    model.train()
    loss_sum = correct = total = 0
    for imgs, labels in loader:
        imgs, labels = imgs.to(DEVICE), labels.to(DEVICE)
        opt.zero_grad()
        out  = model(imgs)
        loss = criterion(out, labels)
        loss.backward()
        opt.step()
        loss_sum += loss.item() * imgs.size(0)
        correct  += (out.argmax(1) == labels).sum().item()
        total    += imgs.size(0)
    return loss_sum / total, correct / total


def eval_epoch(model, loader, criterion):
    model.eval()
    loss_sum = correct = total = 0
    with torch.no_grad():
        for imgs, labels in loader:
            imgs, labels = imgs.to(DEVICE), labels.to(DEVICE)
            out  = model(imgs)
            loss = criterion(out, labels)
            loss_sum += loss.item() * imgs.size(0)
            correct  += (out.argmax(1) == labels).sum().item()
            total    += imgs.size(0)
    return loss_sum / total, correct / total


def main():
    try:
        train_ds = DeepfakeDataset("train", TRAIN_TRANSFORM)
        val_ds   = DeepfakeDataset("val",   EVAL_TRANSFORM)
    except FileNotFoundError as exc:
        logger.error(str(exc))
        sys.exit(1)

    logger.info(f"Train: {len(train_ds)} samples | Val: {len(val_ds)} samples")

    train_loader = DataLoader(train_ds, batch_size=BATCH, shuffle=True,  num_workers=0)
    val_loader   = DataLoader(val_ds,   batch_size=BATCH, shuffle=False, num_workers=0)

    model     = XceptionDeepfake(num_classes=2).to(DEVICE)
    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.parameters(), lr=LR)
    scheduler = optim.lr_scheduler.StepLR(optimizer, step_size=3, gamma=0.5)

    best_val_acc = 0.0
    patience_ctr = 0
    history      = []

    for epoch in range(1, EPOCHS + 1):
        t0 = time.time()
        tr_loss, tr_acc = train_epoch(model, train_loader, optimizer, criterion)
        vl_loss, vl_acc = eval_epoch(model, val_loader,   criterion)
        scheduler.step()

        history.append({
            "epoch": epoch,
            "train_loss": round(tr_loss, 5), "train_acc": round(tr_acc, 5),
            "val_loss":   round(vl_loss, 5), "val_acc":   round(vl_acc, 5),
        })
        logger.info(
            f"Epoch {epoch}/{EPOCHS} | train_loss={tr_loss:.4f} acc={tr_acc:.4f} "
            f"| val_loss={vl_loss:.4f} acc={vl_acc:.4f} | {time.time()-t0:.1f}s"
        )

        if vl_acc > best_val_acc:
            best_val_acc = vl_acc
            patience_ctr = 0
            CKPT.parent.mkdir(parents=True, exist_ok=True)
            torch.save({
                "model_state_dict": model.state_dict(),
                "epoch": epoch, "val_acc": vl_acc,
                "train_config": {
                    "batch_size": BATCH, "learning_rate": LR,
                    "seed": SEED, "device": DEVICE, "architecture": "xception",
                },
            }, str(CKPT))
            logger.info(f"  ✓ Checkpoint saved (val_acc={vl_acc:.4f})")
        else:
            patience_ctr += 1
            if patience_ctr >= PATIENCE:
                logger.info(f"Early stopping at epoch {epoch}.")
                break

    hist_path = BASE_DIR / "artifacts" / "xception_history.json"
    with open(hist_path, "w") as f:
        json.dump({"history": history, "best_val_acc": best_val_acc, "seed": SEED}, f, indent=2)

    logger.info(f"\nDone. Best val_acc={best_val_acc:.4f}")
    logger.info(f"Checkpoint: {CKPT}")
    logger.info("Next: python ai-service/evaluation/evaluate.py --model xception")


if __name__ == "__main__":
    main()

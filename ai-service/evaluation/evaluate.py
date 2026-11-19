"""
Evaluation script: loads a trained checkpoint, runs on the test set,
saves metrics to ai-service/reports/metrics_{model_name}.json.

Usage (from project root):
    ai-service\\.venv\\Scripts\\python.exe ai-service/evaluation/evaluate.py --model efficientnet_b0
    ai-service\\.venv\\Scripts\\python.exe ai-service/evaluation/evaluate.py --model xception
"""
import argparse
import json
import logging
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import torch
import torch.nn.functional as F
from torch.utils.data import DataLoader

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from app.config import CHECKPOINTS, DEVICE, REPORTS_DIR, SUPPORTED_MODELS
from evaluation.metrics import compute_all_metrics
from training.dataset import EVAL_TRANSFORM, DeepfakeDataset

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

THRESHOLD  = 0.50
BATCH_SIZE = 8


def load_model_for_eval(model_name: str):
    ckpt_path = CHECKPOINTS[model_name]
    if not ckpt_path.exists():
        logger.error(f"Checkpoint not found: {ckpt_path}")
        logger.error(f"Run training first: python ai-service/training/train_{model_name}.py")
        sys.exit(1)

    state = torch.load(str(ckpt_path), map_location=DEVICE, weights_only=True)
    sd    = state.get("model_state_dict", state)

    if model_name == "efficientnet_b0":
        from app.models.efficientnet import EfficientNetB0Deepfake
        model = EfficientNetB0Deepfake(pretrained=False)
        model.backbone.load_state_dict(sd)
    elif model_name == "xception":
        from app.models.xception import XceptionDeepfake
        model = XceptionDeepfake(num_classes=2)
        model.load_state_dict(sd)
    else:
        logger.error(f"Unknown model: {model_name}")
        sys.exit(1)

    model.to(DEVICE)
    model.eval()
    return model


def run_evaluation(model_name: str):
    logger.info(f"Evaluating model: {model_name}")
    model = load_model_for_eval(model_name)

    try:
        test_ds = DeepfakeDataset("test", EVAL_TRANSFORM)
    except FileNotFoundError as exc:
        logger.error(str(exc))
        sys.exit(1)

    if len(test_ds) == 0:
        logger.error("Test dataset is empty.")
        sys.exit(1)

    logger.info(f"Test samples: {len(test_ds)}")
    loader = DataLoader(test_ds, batch_size=BATCH_SIZE, shuffle=False, num_workers=0)

    y_true, y_pred, y_scores, latencies = [], [], [], []

    with torch.no_grad():
        for imgs, labels in loader:
            imgs = imgs.to(DEVICE)
            t0   = time.perf_counter()
            logits = model(imgs)
            per_sample_ms = (time.perf_counter() - t0) * 1000 / imgs.size(0)
            latencies.append(per_sample_ms)

            probs      = F.softmax(logits, dim=1)
            fake_probs = probs[:, 1].cpu().numpy()
            preds      = (fake_probs >= THRESHOLD).astype(int)

            y_true.extend(labels.numpy().tolist())
            y_pred.extend(preds.tolist())
            y_scores.extend(fake_probs.tolist())

    metrics        = compute_all_metrics(y_true, y_pred, y_scores, THRESHOLD)
    avg_latency_ms = round(sum(latencies) / len(latencies), 2) if latencies else 0.0
    model_size_mb  = round(CHECKPOINTS[model_name].stat().st_size / (1024 * 1024), 2)

    report = {
        "model_name":         model_name,
        "architecture":       model_name.upper(),
        "dataset_name":       "custom_split (see datasets/splits/split_manifest.json)",
        "test_samples_count": len(test_ds),
        "evaluation_date":    datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "latency_ms":         avg_latency_ms,
        "model_size_mb":      model_size_mb,
        **metrics,
    }

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    report_path = REPORTS_DIR / f"metrics_{model_name}.json"
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    logger.info("\n" + "=" * 50)
    logger.info(f"RESULTS: {model_name.upper()}")
    logger.info("=" * 50)
    for key in ("accuracy", "precision", "recall", "f1_score", "roc_auc"):
        logger.info(f"  {key:12s}: {metrics[key]:.4f}")
    logger.info(f"  latency_ms   : {avg_latency_ms:.2f} ms/sample")
    logger.info(f"  model_size   : {model_size_mb:.2f} MB")
    logger.info(f"\nReport saved to: {report_path}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", choices=SUPPORTED_MODELS, required=True)
    args = parser.parse_args()
    run_evaluation(args.model)


if __name__ == "__main__":
    main()

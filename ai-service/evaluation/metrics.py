"""Metric computation utilities using scikit-learn."""
from typing import List

import numpy as np
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)


def compute_all_metrics(
    y_true: List[int],
    y_pred: List[int],
    y_scores: List[float],
    threshold: float = 0.50,
) -> dict:
    """
    Compute comprehensive classification metrics from real predictions.

    Args:
        y_true:    Ground truth labels (0=real, 1=manipulated)
        y_pred:    Predicted binary labels
        y_scores:  Manipulated-class probability scores (for ROC/AUC)
        threshold: Binary threshold applied (documented, not tuned on test set)

    Returns:
        Dict with accuracy, precision, recall, f1, roc_auc, confusion_matrix, roc_curve
    """
    acc  = float(accuracy_score(y_true, y_pred))
    prec = float(precision_score(y_true, y_pred, zero_division=0))
    rec  = float(recall_score(y_true, y_pred, zero_division=0))
    f1   = float(f1_score(y_true, y_pred, zero_division=0))

    try:
        auc = float(roc_auc_score(y_true, y_scores))
    except ValueError:
        auc = 0.0  # only one class present

    cm = confusion_matrix(y_true, y_pred, labels=[0, 1])
    tn, fp, fn, tp = cm.ravel() if cm.size == 4 else (0, 0, 0, 0)

    try:
        fpr, tpr, _ = roc_curve(y_true, y_scores)
        roc_fpr = [round(float(v), 4) for v in fpr]
        roc_tpr = [round(float(v), 4) for v in tpr]
    except Exception:
        roc_fpr, roc_tpr = [], []

    return {
        "accuracy":         round(acc,  4),
        "precision":        round(prec, 4),
        "recall":           round(rec,  4),
        "f1_score":         round(f1,   4),
        "roc_auc":          round(auc,  4),
        "confusion_matrix": {
            "tp": int(tp), "fp": int(fp),
            "tn": int(tn), "fn": int(fn),
        },
        "threshold_used":   threshold,
        "roc_curve_fpr":    roc_fpr,
        "roc_curve_tpr":    roc_tpr,
    }

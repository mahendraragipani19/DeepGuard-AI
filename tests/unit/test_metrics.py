import sys
from pathlib import Path

# Add ai-service to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent / "ai-service"))

from evaluation.metrics import compute_all_metrics

def test_metrics_calculation():
    # Ground truth: 5 real (0), 5 fake (1)
    y_true = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1]
    # Predictions: 1 false positive, 1 false negative
    y_pred = [0, 0, 0, 0, 1, 0, 1, 1, 1, 1]
    y_scores = [0.1, 0.2, 0.15, 0.3, 0.75, 0.45, 0.85, 0.90, 0.65, 0.95]

    res = compute_all_metrics(y_true, y_pred, y_scores, threshold=0.50)

    print("Computed Metrics:", res)
    assert res["accuracy"] == 0.8
    assert res["confusion_matrix"]["tp"] == 4
    assert res["confusion_matrix"]["fp"] == 1
    assert res["confusion_matrix"]["tn"] == 4
    assert res["confusion_matrix"]["fn"] == 1
    assert res["roc_auc"] > 0.8
    print("ALL METRIC COMPUTATION TESTS PASSED!")

if __name__ == "__main__":
    test_metrics_calculation()

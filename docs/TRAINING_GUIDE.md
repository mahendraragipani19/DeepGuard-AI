# DeepGuard AI — Model Training & Evaluation Guide

This guide describes how to train and evaluate the deepfake detection models on CPU or GPU.

---

## 1. Supported Architectures

| Architecture | Backbone Type | Parameters | Pretraining Strategy | Grad-CAM Layer |
|---|---|---|---|---|
| **EfficientNet-B0** | Compound Scaling CNN | 5.3M | ImageNet-1K initialization + fine-tuning | `features.8` |
| **Xception** | Depthwise Separable CNN | 22.8M | Initialized from scratch (Chollet 2017) | `exit_flow` |

---

## 2. Training EfficientNet-B0

The script uses early stopping (patience = 3), StepLR scheduler, and CrossEntropyLoss.

```powershell
cd "c:\Users\arhak\Desktop\Deepguard AI"
ai-service\.venv\Scripts\python.exe ai-service/training/train_efficientnet.py
```

### Output Checkpoint:
- Saved to: `ai-service/artifacts/efficientnet_b0_deepfake.pth`
- Training telemetry saved to: `ai-service/artifacts/efficientnet_b0_history.json`

---

## 3. Training Xception

Xception is implemented from scratch with depthwise separable convolution blocks.

```powershell
cd "c:\Users\arhak\Desktop\Deepguard AI"
ai-service\.venv\Scripts\python.exe ai-service/training/train_xception.py
```

### Output Checkpoint:
- Saved to: `ai-service/artifacts/xception_deepfake.pth`
- Training telemetry saved to: `ai-service/artifacts/xception_history.json`

---

## 4. Independent Test Evaluation & Metrics Generation

After a model is trained, evaluate it on the untouched 15% test set:

```powershell
# Evaluate EfficientNet-B0
ai-service\.venv\Scripts\python.exe ai-service/evaluation/evaluate.py --model efficientnet_b0

# Evaluate Xception
ai-service\.venv\Scripts\python.exe ai-service/evaluation/evaluate.py --model xception
```

### What this produces:
- Computes: Accuracy, Precision, Recall, F1-Score, ROC-AUC, Latency (ms/sample), Model size (MB), and 2x2 Confusion Matrix.
- Saves: `ai-service/reports/metrics_efficientnet_b0.json` or `ai-service/reports/metrics_xception.json`
- These files are read directly by the **Model Comparison Dashboard** in the web frontend.

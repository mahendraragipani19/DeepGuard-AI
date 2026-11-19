# DeepGuard AI — Dataset Preparation & Acquisition Guide

## 1. Ethical & Academic Dataset Policy

DeepGuard AI strictly adheres to reproducible academic standards.
In accordance with licensing and distribution requirements, **no raw dataset files are bundled with source control**.
Users must acquire datasets directly from official institutional sources.

---

## 2. Recommended Academic Datasets

### A. Celeb-DF v2 (Recommended for Initial Local Work)
- **Paper:** *Celeb-DF: A Large-scale Challenging Dataset for DeepFake Forensics (Li et al., CVPR 2020)*
- **Source:** [GitHub Repository](https://github.com/yuezunli/celeb-deepfakeforensics)
- **Characteristics:** High visual realism, reduced boundary artifacts, ideal for evaluating generalization.

### B. FaceForensics++ (Benchmark Standard)
- **Paper:** *FaceForensics++: Learning to Detect Manipulated Facial Images (Rössler et al., ICCV 2019)*
- **Source:** [Niessner Lab](https://github.com/ondyari/FaceForensics)
- **Access Protocol:** Submit the official academic access form on the project site to receive official download script credentials.

---

## 3. Directory Layout Requirements

Organize your extracted images into the following directory layout:

```text
C:\datasets\deepfake-data\
├── real\
│   ├── real_0001.jpg
│   ├── real_0002.png
│   └── ...
└── fake\
    ├── fake_0001.jpg
    ├── fake_0002.png
    └── ...
```

*Note: Subdirectory aliases such as `original/` and `manipulated/` are automatically detected.*

---

## 4. Generating the Partition Manifest

Set your environment variable and execute the automated splitter:

```powershell
$env:DEEPGUARD_DATASET_PATH = "C:\datasets\deepfake-data"
cd "c:\Users\arhak\Desktop\Deepguard AI"
ai-service\.venv\Scripts\python.exe ai-service/datasets/prepare_dataset.py
```

### What this script performs:
1. **Validation:** Checks image decodability and removes zero-byte/corrupt images.
2. **Class Balance Check:** Reports real vs. fake ratio and issues warnings if severe skew exists.
3. **Reproducible Split (Seed 42):**
   - 70% Training (`train`)
   - 15% Validation (`val`)
   - 15% Test (`test`)
4. **Manifest Export:** Generates `ai-service/datasets/splits/split_manifest.json` ensuring no train/test data leakage.

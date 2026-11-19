"""
EfficientNet-B0 architecture for binary deepfake classification.

Uses torchvision's pretrained EfficientNet-B0 (ImageNet weights) as a
feature extractor. The classifier head is replaced with a 2-class head
(real vs. manipulated).

IMPORTANT: These ImageNet weights are used ONLY as an initialisation.
The model must be fine-tuned on a real/fake deepfake dataset before
any inference can be considered meaningful.
"""
import torch
import torch.nn as nn
from torchvision.models import efficientnet_b0, EfficientNet_B0_Weights


def build_efficientnet_b0(num_classes: int = 2, pretrained: bool = True) -> nn.Module:
    """
    Returns an EfficientNet-B0 with a custom binary classification head.

    Args:
        num_classes: Number of output classes (2 for real/manipulated).
        pretrained:  If True, initialises backbone with ImageNet weights.
                     Set to False when loading a saved deepfake checkpoint.

    Returns:
        nn.Module ready for fine-tuning or inference.
    """
    model = None
    if pretrained:
        try:
            weights = EfficientNet_B0_Weights.IMAGENET1K_V1
            model = efficientnet_b0(weights=weights)
        except Exception as exc:
            # Fallback if network/proxy/offline environment
            import logging
            logging.getLogger(__name__).warning(f"Could not download ImageNet weights ({exc}), initializing architecture without weights.")
            model = efficientnet_b0(weights=None)
    else:
        model = efficientnet_b0(weights=None)

    # Replace the classifier head
    in_features = model.classifier[1].in_features
    model.classifier = nn.Sequential(
        nn.Dropout(p=0.3, inplace=True),
        nn.Linear(in_features, num_classes),
    )
    return model


class EfficientNetB0Deepfake(nn.Module):
    """
    Wrapper that adds a meaningful name and target-layer accessor
    for Grad-CAM.
    """

    MODEL_NAME = "efficientnet_b0"
    VERSION = "1.0.0"
    # Grad-CAM target: last convolutional block before global pooling
    GRADCAM_LAYER_NAME = "features.8"

    def __init__(self, pretrained: bool = True):
        super().__init__()
        self.backbone = build_efficientnet_b0(
            num_classes=2, pretrained=pretrained
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.backbone(x)

    def get_gradcam_target_layer(self) -> nn.Module:
        """Returns the target conv layer for Grad-CAM."""
        # features.8 is the last MBConv block output
        return self.backbone.features[8]

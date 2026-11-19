"""
Xception architecture for binary deepfake classification.
Implemented from scratch using depthwise separable convolutions (Chollet 2017).

torchvision does not ship a native Xception, so we implement it here.
NOTE: No pretrained ImageNet weights are available for this implementation.
The model must be trained from scratch on a deepfake dataset.
"""
import torch
import torch.nn as nn
import torch.nn.functional as F


class SeparableConv2d(nn.Module):
    def __init__(self, in_ch, out_ch, kernel_size=3, stride=1, padding=1, bias=False):
        super().__init__()
        self.depthwise = nn.Conv2d(
            in_ch, in_ch, kernel_size, stride=stride,
            padding=padding, groups=in_ch, bias=bias
        )
        self.pointwise = nn.Conv2d(in_ch, out_ch, 1, bias=bias)

    def forward(self, x):
        return self.pointwise(self.depthwise(x))


class XceptionBlock(nn.Module):
    """Xception residual block with separable convolutions and optional strided pooling."""

    def __init__(self, in_filters, out_filters, reps, strides=1,
                 start_with_relu=True, grow_first=True):
        super().__init__()
        layers = []
        filters = in_filters

        if grow_first:
            layers.append(nn.ReLU(inplace=False))
            layers.append(SeparableConv2d(in_filters, out_filters))
            layers.append(nn.BatchNorm2d(out_filters))
            filters = out_filters

        for _ in range(reps - 1):
            layers.append(nn.ReLU(inplace=False))
            layers.append(SeparableConv2d(filters, filters))
            layers.append(nn.BatchNorm2d(filters))

        if not grow_first:
            layers.append(nn.ReLU(inplace=False))
            layers.append(SeparableConv2d(in_filters, out_filters))
            layers.append(nn.BatchNorm2d(out_filters))

        if strides != 1:
            layers.append(nn.MaxPool2d(3, strides, 1))

        if not start_with_relu:
            layers = layers[1:]  # remove leading ReLU

        self.rep = nn.Sequential(*layers)

        self.skip = None
        if out_filters != in_filters or strides != 1:
            self.skip = nn.Sequential(
                nn.Conv2d(in_filters, out_filters, 1, stride=strides, bias=False),
                nn.BatchNorm2d(out_filters),
            )

    def forward(self, x):
        out = self.rep(x)
        skip = self.skip(x) if self.skip is not None else x
        return out + skip


class XceptionDeepfake(nn.Module):
    MODEL_NAME       = "xception"
    VERSION          = "1.0.0"
    GRADCAM_LAYER_NAME = "exit_flow"

    def __init__(self, num_classes: int = 2):
        super().__init__()

        # Entry flow
        self.conv1 = nn.Conv2d(3, 32, 3, stride=2, padding=0, bias=False)
        self.bn1   = nn.BatchNorm2d(32)
        self.conv2 = nn.Conv2d(32, 64, 3, padding=1, bias=False)
        self.bn2   = nn.BatchNorm2d(64)

        self.block1  = XceptionBlock(64,  128,  2, strides=2, start_with_relu=False, grow_first=True)
        self.block2  = XceptionBlock(128, 256,  2, strides=2, start_with_relu=True,  grow_first=True)
        self.block3  = XceptionBlock(256, 728,  2, strides=2, start_with_relu=True,  grow_first=True)

        # Middle flow (8 blocks)
        self.block4  = XceptionBlock(728, 728, 3, strides=1, start_with_relu=True, grow_first=True)
        self.block5  = XceptionBlock(728, 728, 3, strides=1, start_with_relu=True, grow_first=True)
        self.block6  = XceptionBlock(728, 728, 3, strides=1, start_with_relu=True, grow_first=True)
        self.block7  = XceptionBlock(728, 728, 3, strides=1, start_with_relu=True, grow_first=True)
        self.block8  = XceptionBlock(728, 728, 3, strides=1, start_with_relu=True, grow_first=True)
        self.block9  = XceptionBlock(728, 728, 3, strides=1, start_with_relu=True, grow_first=True)
        self.block10 = XceptionBlock(728, 728, 3, strides=1, start_with_relu=True, grow_first=True)
        self.block11 = XceptionBlock(728, 728, 3, strides=1, start_with_relu=True, grow_first=True)

        # Exit flow
        self.block12 = XceptionBlock(728, 1024, 2, strides=2, start_with_relu=True, grow_first=False)

        self.exit_flow = nn.Sequential(
            SeparableConv2d(1024, 1536),
            nn.BatchNorm2d(1536),
            nn.ReLU(inplace=False),
            SeparableConv2d(1536, 2048),
            nn.BatchNorm2d(2048),
            nn.ReLU(inplace=False),
        )

        self.global_avg_pool = nn.AdaptiveAvgPool2d((1, 1))
        self.dropout = nn.Dropout(p=0.3)
        self.fc = nn.Linear(2048, num_classes)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # Entry flow
        x = F.relu(self.bn1(self.conv1(x)))
        x = F.relu(self.bn2(self.conv2(x)))
        x = self.block1(x)
        x = self.block2(x)
        x = self.block3(x)
        # Middle flow
        x = self.block4(x)
        x = self.block5(x)
        x = self.block6(x)
        x = self.block7(x)
        x = self.block8(x)
        x = self.block9(x)
        x = self.block10(x)
        x = self.block11(x)
        # Exit flow
        x = self.block12(x)
        x = self.exit_flow(x)
        x = self.global_avg_pool(x)
        x = x.view(x.size(0), -1)
        x = self.dropout(x)
        return self.fc(x)

    def get_gradcam_target_layer(self) -> nn.Module:
        """Returns the target layer for Grad-CAM (last conv block)."""
        return self.exit_flow

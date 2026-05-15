"""
RGB Entropy Analysis
Exact conversion of MATLAB entropyanalysis.m  shannon_entropy()

MATLAB:
  p = imhist(I) / numel(I)   ← 256-bin histogram, normalized
  p(p==0) = []               ← remove zeros
  H = -sum(p .* log2(p))
"""

import numpy as np
from typing import Dict


def shannon_entropy(channel: np.ndarray) -> float:
    """
    Shannon entropy of a single uint8 channel.
    Matches MATLAB entropyanalysis.m shannon_entropy() exactly.
    """
    ch = channel.flatten().astype(np.uint8)
    counts = np.bincount(ch, minlength=256).astype(np.float64)
    total  = counts.sum()
    if total == 0:
        return 0.0
    prob = counts / total
    prob = prob[prob > 0]          # MATLAB: p(p==0) = []
    return float(-np.sum(prob * np.log2(prob)))


def image_entropy(img: np.ndarray) -> Dict[str, float]:
    """
    Per-channel + mean entropy for an RGB image.
    Matches MATLAB entropyanalysis.m main loop:
      mean([H_R, H_G, H_B])
    """
    if img.ndim != 3 or img.shape[2] != 3:
        raise ValueError("RGB (H,W,3) image required")

    r = shannon_entropy(img[:, :, 0])
    g = shannon_entropy(img[:, :, 1])
    b = shannon_entropy(img[:, :, 2])
    m = (r + g + b) / 3.0

    # Gray (luminance-weighted) for display only
    gray = (0.299 * img[:,:,0].astype(np.float32)
          + 0.587 * img[:,:,1].astype(np.float32)
          + 0.114 * img[:,:,2].astype(np.float32)).astype(np.uint8)
    gray_e = shannon_entropy(gray)

    return {
        'R':    round(r, 4),
        'G':    round(g, 4),
        'B':    round(b, 4),
        'gray': round(gray_e, 4),
        'mean': round(m, 4),
    }

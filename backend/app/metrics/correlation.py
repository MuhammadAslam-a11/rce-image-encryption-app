"""
RGB Correlation Analysis
Exact conversion of MATLAB correlation.m  plot_corr()

MATLAB plot_corr:
  P = 3000  random pairs
  for H: x=orig(r,c), y=cipher(r,c+1)
  for V: x=orig(r,c), y=cipher(r+1,c)
  for D: x=orig(r,c), y=cipher(r+1,c+1)
  uses MEAN of all 3 channels (mean(orig(r,c,:)))
  corr_coeff = corrcoef(x,y)
"""

import numpy as np
from typing import Dict


def _pearson(x: np.ndarray, y: np.ndarray) -> float:
    if x.std() == 0 or y.std() == 0:
        return 0.0
    return float(np.corrcoef(x, y)[0, 1])


def channel_correlations(channel: np.ndarray,
                          n_samples: int = 3000) -> Dict:
    """Single-channel H/V/D correlation + scatter data."""
    H, W = channel.shape
    rng  = np.random.default_rng(42)

    r = rng.integers(0, H - 1, n_samples)
    c = rng.integers(0, W - 1, n_samples)

    x_h = channel[r, c].astype(np.float64)
    y_h = channel[r, c + 1].astype(np.float64)

    x_v = channel[r, c].astype(np.float64)
    y_v = channel[r + 1, c].astype(np.float64)

    x_d = channel[r, c].astype(np.float64)
    y_d = channel[r + 1, c + 1].astype(np.float64)

    return {
        'horizontal': round(_pearson(x_h, y_h), 4),
        'vertical':   round(_pearson(x_v, y_v), 4),
        'diagonal':   round(_pearson(x_d, y_d), 4),
        'scatter': {
            'horizontal': {'x': x_h[:300].tolist(), 'y': y_h[:300].tolist()},
            'vertical':   {'x': x_v[:300].tolist(), 'y': y_v[:300].tolist()},
            'diagonal':   {'x': x_d[:300].tolist(), 'y': y_d[:300].tolist()},
        }
    }


def image_correlations(img: np.ndarray) -> Dict:
    """Per-channel correlation for RGB image."""
    if img.ndim != 3 or img.shape[2] != 3:
        raise ValueError("RGB (H,W,3) required")
    return {
        'R': channel_correlations(img[:, :, 0]),
        'G': channel_correlations(img[:, :, 1]),
        'B': channel_correlations(img[:, :, 2]),
    }

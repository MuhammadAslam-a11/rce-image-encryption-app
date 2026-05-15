"""
Histogram Analysis
Converted from MATLAB Histo3D.m / Histo2D.m

Generates per-channel (R/G/B) pixel intensity histograms.
Ideal cipher histogram: flat (uniform across all 256 levels).
"""

import numpy as np
from typing import Dict, List


def channel_histogram(channel: np.ndarray) -> Dict:
    """Compute 256-bin histogram for one channel."""
    hist, bin_edges = np.histogram(
        channel.flatten(), bins=256, range=(0, 256)
    )
    return {
        'counts': hist.tolist(),
        'bins': list(range(256)),
    }


def image_histograms(img: np.ndarray) -> Dict:
    """
    Compute histograms for all RGB channels.
    Returns data suitable for chart rendering.
    """
    if img.ndim == 2:
        hist = channel_histogram(img)
        return {'R': hist, 'G': hist, 'B': hist, 'gray': hist}

    return {
        'R': channel_histogram(img[:, :, 0]),
        'G': channel_histogram(img[:, :, 1]),
        'B': channel_histogram(img[:, :, 2]),
    }


def histogram_uniformity_score(img: np.ndarray) -> float:
    """
    Measure how uniform a histogram is (0=worst, 1=perfectly flat).
    A good cipher should score close to 1.
    """
    scores = []
    for ch in range(img.shape[2] if img.ndim == 3 else 1):
        channel = img[:, :, ch] if img.ndim == 3 else img
        hist, _ = np.histogram(channel.flatten(), bins=256, range=(0, 256))
        expected = hist.mean()
        if expected == 0:
            scores.append(0.0)
            continue
        # Coefficient of variation (lower = more uniform)
        cv = hist.std() / expected
        scores.append(round(float(1.0 / (1.0 + cv)), 4))

    return round(float(np.mean(scores)), 4)

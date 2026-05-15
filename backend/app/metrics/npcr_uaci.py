"""
NPCR & UACI Differential Attack Resistance Metrics
Converted from MATLAB Differential_Analysis.m

NPCR (Number of Pixels Change Rate): percentage of changed pixels
UACI (Unified Average Changing Intensity): average normalized intensity diff

Ideal: NPCR ≈ 99.6094%,  UACI ≈ 33.4635%
"""

import numpy as np
from typing import Dict, Tuple

from app.core.encrypt_engine import encrypt_image


def compute_npcr_uaci(C1: np.ndarray, C2: np.ndarray) -> Dict[str, float]:
    """
    Compute NPCR and UACI between two cipher images.
    Converted from MATLAB calculate_npcr_uaci().
    """
    c1 = C1.astype(np.float64)
    c2 = C2.astype(np.float64)

    total_pixels = c1.size

    # NPCR
    diff_matrix = (c1 != c2)
    npcr = (diff_matrix.sum() / total_pixels) * 100.0

    # UACI
    abs_diff = np.abs(c1 - c2)
    uaci = (abs_diff.sum() / (total_pixels * 255.0)) * 100.0

    return {
        'npcr': round(float(npcr), 4),
        'uaci': round(float(uaci), 4),
        'npcr_ideal': 99.6094,
        'uaci_ideal': 33.4635,
        'npcr_pass': bool(npcr > 99.5),
        'uaci_pass': bool(33.0 < uaci < 34.0),
    }


def differential_analysis(plain_img: np.ndarray) -> Dict[str, float]:
    """
    Encrypt the image and a 1-pixel-modified version, then compute NPCR/UACI.
    Converted from MATLAB Differential_Attack_Analysis() full flow.
    """
    plain_img = plain_img.astype(np.uint8)
    modified = plain_img.copy()

    # Modify a single pixel (row=100, col=100, channel=0)
    r, c, ch = min(100, plain_img.shape[0] - 1), min(100, plain_img.shape[1] - 1), 0
    modified[r, c, ch] = 255 - int(plain_img[r, c, ch])

    enc1 = encrypt_image(plain_img)['cipher_image']
    enc2 = encrypt_image(modified)['cipher_image']

    result = compute_npcr_uaci(enc1, enc2)
    result['modified_pixel'] = {'row': r, 'col': c, 'channel': ch}
    return result

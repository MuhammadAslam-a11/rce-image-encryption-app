"""Encrypt route — POST /api/encrypt"""

import time
import numpy as np
from fastapi import APIRouter, UploadFile, File, HTTPException

from app.core.encrypt_engine import encrypt_image
from app.core.utils import bytes_to_np, np_to_base64
from app.metrics.entropy import image_entropy
from app.metrics.npcr_uaci import differential_analysis
from app.metrics.histogram import image_histograms, histogram_uniformity_score
from app.metrics.correlation import image_correlations

router = APIRouter()


@router.post("/encrypt")
async def encrypt(file: UploadFile = File(...)):
    """
    Encrypt an uploaded image using the 2D-RCE scheme.
    Returns the cipher image (base64) plus all security metrics.
    """
    try:
        raw = await file.read()
        plain_img = bytes_to_np(raw)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Cannot read image: {e}")

    t0 = time.time()

    # ── Core encryption ───────────────────────────────────────────────
    result = encrypt_image(plain_img)
    cipher_img = result["cipher_image"]
    image_hash = result["image_hash"]
    alpha       = result["alpha"]

    # ── Metrics ───────────────────────────────────────────────────────
    entropy_cipher = image_entropy(cipher_img)
    entropy_plain  = image_entropy(plain_img)

    hist_plain  = image_histograms(plain_img)
    hist_cipher = image_histograms(cipher_img)

    corr_plain  = image_correlations(plain_img)
    corr_cipher = image_correlations(cipher_img)

    # NPCR/UACI (takes ~1–2 s on large images, acceptable)
    npcr_uaci = differential_analysis(plain_img)

    elapsed_ms = round((time.time() - t0) * 1000, 1)

    return {
        "success": True,
        "cipher_image_b64": np_to_base64(cipher_img),
        "image_hash": image_hash,
        "alpha": round(alpha, 6),
        "entropy_plain":  entropy_plain,
        "entropy_cipher": entropy_cipher,
        "npcr_uaci": npcr_uaci,
        "correlation_plain":  _strip_scatter(corr_plain),
        "correlation_cipher": _strip_scatter(corr_cipher),
        "histogram_plain":  hist_plain,
        "histogram_cipher": hist_cipher,
        "uniformity_score": histogram_uniformity_score(cipher_img),
        "processing_time_ms": elapsed_ms,
        "message": "Encryption successful",
    }


def _strip_scatter(corr: dict) -> dict:
    """Remove heavy scatter data from correlation dict for the summary response."""
    out = {}
    for ch, vals in corr.items():
        out[ch] = {
            "horizontal": vals["horizontal"],
            "vertical":   vals["vertical"],
            "diagonal":   vals["diagonal"],
        }
    return out

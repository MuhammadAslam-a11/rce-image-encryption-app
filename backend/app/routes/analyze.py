"""Analyze route — POST /api/analyze  &  GET /api/lyapunov"""

import numpy as np
from fastapi import APIRouter, UploadFile, File, HTTPException, Query

from app.core.rce_map import get_chaotic_seq, compute_le_range
from app.core.sha256_keygen import generate_dynamic_keys
from app.core.utils import bytes_to_np
from app.metrics.entropy import image_entropy
from app.metrics.histogram import image_histograms, histogram_uniformity_score
from app.metrics.correlation import image_correlations
from app.metrics.nist_stub import run_nist_suite

router = APIRouter()


@router.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    """Full statistical analysis of a (plain or cipher) image."""
    try:
        raw = await file.read()
        img = bytes_to_np(raw)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Cannot read image: {e}")

    entropy    = image_entropy(img)
    histograms = image_histograms(img)
    corr       = image_correlations(img)
    uniformity = histogram_uniformity_score(img)

    # Run NIST on a chaotic sequence derived from this image
    p_seed, _, alpha = generate_dynamic_keys(img)
    seq = get_chaotic_seq(100_000, p_seed, alpha)
    nist = run_nist_suite(seq)

    # Strip heavy scatter data
    corr_light = {}
    for ch, vals in corr.items():
        corr_light[ch] = {
            "horizontal": vals["horizontal"],
            "vertical":   vals["vertical"],
            "diagonal":   vals["diagonal"],
        }

    return {
        "success": True,
        "entropy": entropy,
        "histogram": histograms,
        "correlation": corr_light,
        "uniformity_score": uniformity,
        "nist_results": nist,
        "message": "Analysis complete",
    }


@router.get("/lyapunov")
def lyapunov(
    alpha_start: float = Query(1.5,  ge=0.1, le=5.0),
    alpha_end:   float = Query(14.0, ge=5.0, le=25.0),
    alpha_step:  float = Query(0.1,  ge=0.05, le=1.0),
):
    """
    Compute Lyapunov Exponent across an alpha range.
    Returns arrays for plotting LE vs alpha.
    """
    alphas, les = compute_le_range(alpha_start, alpha_end, alpha_step)
    les_arr = np.array(les)

    return {
        "success": True,
        "alphas": [round(a, 4) for a in alphas],
        "les":    [round(float(l), 4) for l in les],
        "max_le": round(float(les_arr.max()), 4),
        "chaotic_range_start": 1.9554,
        "chaotic_range_end":   11.42,
    }


@router.post("/correlation-scatter")
async def correlation_scatter(file: UploadFile = File(...)):
    """Return full scatter data (x/y pixel pairs) for correlation plots."""
    try:
        raw  = await file.read()
        img  = bytes_to_np(raw)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

    corr = image_correlations(img)
    # Return only the scatter sub-dict
    scatter = {ch: vals["scatter"] for ch, vals in corr.items()}
    return {"success": True, "scatter": scatter}

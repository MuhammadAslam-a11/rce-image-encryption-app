"""Report route — POST /api/report  (returns JSON security report)"""

import time, json
from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse

from app.core.encrypt_engine import encrypt_image
from app.core.utils import bytes_to_np
from app.metrics.entropy import image_entropy
from app.metrics.npcr_uaci import differential_analysis
from app.metrics.histogram import histogram_uniformity_score
from app.metrics.correlation import image_correlations
from app.metrics.nist_stub import run_nist_suite
from app.core.rce_map import get_chaotic_seq
from app.core.sha256_keygen import generate_dynamic_keys

router = APIRouter()


@router.post("/report")
async def generate_report(file: UploadFile = File(...)):
    """
    Full security report for a plain image:
    encryption + all metrics bundled as a downloadable JSON.
    """
    try:
        raw = await file.read()
        plain_img = bytes_to_np(raw)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

    t0 = time.time()

    enc = encrypt_image(plain_img)
    cipher_img = enc["cipher_image"]

    entropy_p = image_entropy(plain_img)
    entropy_c = image_entropy(cipher_img)

    corr_p = image_correlations(plain_img)
    corr_c = image_correlations(cipher_img)

    npcr_uaci = differential_analysis(plain_img)
    uniformity = histogram_uniformity_score(cipher_img)

    _, _, alpha = generate_dynamic_keys(plain_img)
    p_seed, _, _ = generate_dynamic_keys(plain_img)
    seq  = get_chaotic_seq(50_000, p_seed, alpha)
    nist = run_nist_suite(seq, n_bits=50_000)

    def _corr_summary(corr):
        return {
            ch: {k: v for k, v in vals.items() if k != "scatter"}
            for ch, vals in corr.items()
        }

    report = {
        "title":           "2D-RCE Image Encryption — Security Report",
        "algorithm":       "2-Dimensional Rational Chaotic Equation (2D-RCE)",
        "image_hash":      enc["image_hash"],
        "alpha":           round(enc["alpha"], 6),
        "key_space":       "2^256 ≈ 1.15 × 10^77",
        "entropy": {
            "plain":  entropy_p,
            "cipher": entropy_c,
            "ideal":  8.0,
        },
        "differential_resistance": npcr_uaci,
        "correlation": {
            "plain":  _corr_summary(corr_p),
            "cipher": _corr_summary(corr_c),
        },
        "histogram_uniformity_score": uniformity,
        "nist_sp800_22": {
            "total_tests":  len(nist),
            "tests_passed": sum(1 for t in nist if t["pass"]),
            "results":      nist,
        },
        "processing_time_ms": round((time.time() - t0) * 1000, 1),
    }

    return JSONResponse(content=report, headers={
        "Content-Disposition": 'attachment; filename="rce_security_report.json"'
    })

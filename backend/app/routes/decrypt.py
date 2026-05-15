"""Decrypt route — POST /api/decrypt"""

from fastapi import APIRouter, UploadFile, File, Form, HTTPException

from app.core.decrypt_engine import decrypt_image
from app.core.utils import bytes_to_np, np_to_base64

router = APIRouter()


@router.post("/decrypt")
async def decrypt(
    file: UploadFile = File(...),
    image_hash: str  = Form(...),
):
    """
    Decrypt a cipher image using the original plain-image SHA-256 hash.

    The hash must be the one returned by /encrypt for the corresponding
    plain image — it seeds the chaotic key generation.
    """
    try:
        raw = await file.read()
        cipher_img = bytes_to_np(raw)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Cannot read image: {e}")

    if len(image_hash) != 64:
        raise HTTPException(
            status_code=422,
            detail="image_hash must be a 64-character SHA-256 hex string.",
        )

    try:
        result = decrypt_image(cipher_img, image_hash)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Decryption failed: {e}")

    return {
        "success": True,
        "plain_image_b64": np_to_base64(result["plain_image"]),
        "message": "Decryption successful",
    }

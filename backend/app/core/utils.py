"""Utility helpers for image I/O and array conversions."""

import io
import base64
import numpy as np
from PIL import Image


def pil_to_np(pil_img: Image.Image) -> np.ndarray:
    """PIL Image → numpy uint8 RGB array."""
    img = pil_img.convert("RGB")
    return np.array(img, dtype=np.uint8)


def np_to_pil(arr: np.ndarray) -> Image.Image:
    """numpy uint8 array → PIL Image."""
    return Image.fromarray(arr.astype(np.uint8), mode="RGB")


def np_to_base64(arr: np.ndarray, fmt: str = "PNG") -> str:
    """Encode numpy image array to base64 PNG/JPEG string."""
    pil_img = np_to_pil(arr)
    buf = io.BytesIO()
    pil_img.save(buf, format=fmt)
    return base64.b64encode(buf.getvalue()).decode("utf-8")


def base64_to_np(b64_str: str) -> np.ndarray:
    """Decode base64 image string to numpy array."""
    img_data = base64.b64decode(b64_str)
    pil_img = Image.open(io.BytesIO(img_data)).convert("RGB")
    return np.array(pil_img, dtype=np.uint8)


def bytes_to_np(raw_bytes: bytes) -> np.ndarray:
    """Raw file bytes → numpy uint8 RGB array."""
    pil_img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    return np.array(pil_img, dtype=np.uint8)


def np_to_bytes(arr: np.ndarray, fmt: str = "PNG") -> bytes:
    """numpy array → raw file bytes."""
    pil_img = np_to_pil(arr)
    buf = io.BytesIO()
    pil_img.save(buf, format=fmt)
    return buf.getvalue()

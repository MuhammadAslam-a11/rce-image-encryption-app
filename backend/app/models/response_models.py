"""Pydantic request/response models for the API."""

from pydantic import BaseModel
from typing import Optional, List, Dict, Any


# ─── Request Models ───────────────────────────────────────────────────────────

class DecryptRequest(BaseModel):
    image_hash: str
    """SHA-256 hex digest of the original plain image (required for decryption)."""


# ─── Response Models ──────────────────────────────────────────────────────────

class EntropyResult(BaseModel):
    R: float
    G: float
    B: float
    gray: float
    mean: float


class NPCRUACIResult(BaseModel):
    npcr: float
    uaci: float
    npcr_ideal: float
    uaci_ideal: float
    npcr_pass: bool
    uaci_pass: bool


class CorrelationDirection(BaseModel):
    horizontal: float
    vertical: float
    diagonal: float


class HistogramData(BaseModel):
    counts: List[int]
    bins: List[int]


class NistTestResult(BaseModel):
    test: str
    p_value: float
    pass_: bool

    class Config:
        fields = {'pass_': 'pass'}


class EncryptResponse(BaseModel):
    success: bool
    cipher_image_b64: str
    image_hash: str
    alpha: float
    entropy: Optional[EntropyResult] = None
    npcr_uaci: Optional[NPCRUACIResult] = None
    correlation_plain: Optional[Dict[str, CorrelationDirection]] = None
    correlation_cipher: Optional[Dict[str, CorrelationDirection]] = None
    histogram_plain: Optional[Dict[str, HistogramData]] = None
    histogram_cipher: Optional[Dict[str, HistogramData]] = None
    processing_time_ms: Optional[float] = None
    message: str = "Encryption successful"


class DecryptResponse(BaseModel):
    success: bool
    plain_image_b64: str
    message: str = "Decryption successful"


class AnalyzeResponse(BaseModel):
    success: bool
    entropy: EntropyResult
    correlation: Dict[str, Any]
    histogram: Dict[str, Any]
    uniformity_score: float
    message: str = "Analysis complete"


class LyapunovResponse(BaseModel):
    success: bool
    alphas: List[float]
    les: List[float]
    max_le: float
    chaotic_range_start: float
    chaotic_range_end: float

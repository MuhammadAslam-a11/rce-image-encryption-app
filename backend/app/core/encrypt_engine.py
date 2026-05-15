"""
RCE RGB Image Encryption Engine
Exact Python conversion of MATLAB newRGB.m encryption pipeline:

  1. generate_dynamic_keys(img)          → p_seed, r_seed, alpha
  2. image_to_bits_rgb(img)              → bit_mat  (H*3) × (W*8)
  3. global_bit_permutation(bit_mat, p_seed, alpha, reverse=False)
  4. row_rotation(permuted, r_seed, alpha, reverse=False)
  5. bits_to_image_rgb(rotated)          → cipher_img

Only RGB images (H,W,3) are supported — matches the paper exactly.
"""

import hashlib
import numpy as np
from typing import Dict, Any

from .rce_map      import get_chaotic_seq
from .sha256_keygen import generate_dynamic_keys, _sha256_hex
from .bit_matrix   import image_to_bits_rgb, bits_to_image_rgb


# ── Internal helpers ──────────────────────────────────────────────────────────

def _global_bit_permutation(bit_matrix: np.ndarray,
                              seed: list,
                              alpha: float,
                              reverse: bool = False) -> np.ndarray:
    """
    MATLAB global_bit_permutation:
      chaos_seq = get_chaotic_seq(total_bits, seed, alpha)
      [~, sort_indices] = sort(chaos_seq)   ← argsort (stable)
      if ~reverse:  permuted = flat_bits(sort_indices)
      else:         inv = sort(sort_indices);  permuted = flat_bits(inv)
    """
    H, W_bits   = bit_matrix.shape
    total_bits  = H * W_bits

    chaos_seq   = get_chaotic_seq(total_bits, seed, alpha)
    sort_idx    = np.argsort(chaos_seq, kind='stable')

    flat = bit_matrix.flatten()           # row-major (matches MATLAB bit_matrix(:))

    if not reverse:
        out = flat[sort_idx]
    else:
        inv = np.argsort(sort_idx, kind='stable')
        out = flat[inv]

    return out.reshape(H, W_bits)


def _row_rotation(bit_matrix: np.ndarray,
                   seed: list,
                   alpha: float,
                   reverse: bool = False) -> np.ndarray:
    """
    MATLAB row_rotation:
      chaos_seq = get_chaotic_seq(H, seed, alpha)
      shifts = mod(floor(chaos_seq * 10^12), W_bits)
      for i = 1:H:
          rotated(i,:) = circshift(bit_matrix(i,:), [0, ±shift])
    """
    H, W_bits  = bit_matrix.shape
    chaos_seq  = get_chaotic_seq(H, seed, alpha)
    # MATLAB: shifts = mod(floor(chaos_seq * 10^12), W_bits)
    shifts     = (np.floor(chaos_seq * 1e12) % W_bits).astype(int)

    rotated = np.empty_like(bit_matrix)
    for i in range(H):
        sv = int(shifts[i])
        if reverse:
            sv = -sv
        rotated[i, :] = np.roll(bit_matrix[i, :], sv)

    return rotated


# ── Public API ────────────────────────────────────────────────────────────────

def encrypt_image(img: np.ndarray) -> Dict[str, Any]:
    """
    Encrypt an RGB image.  img must be uint8 (H,W,3).
    Returns cipher_image, image_hash, p_seed, r_seed, alpha.
    """
    if img.ndim != 3 or img.shape[2] != 3:
        raise ValueError("Only RGB (H,W,3) images are supported.")

    img = img.astype(np.uint8)

    # 1. Dynamic key generation (image-hash bound)
    p_seed, r_seed, alpha = generate_dynamic_keys(img)
    image_hash = _sha256_hex(img)

    # 2. Image → bit matrix
    bit_mat = image_to_bits_rgb(img)

    # 3. Global bit permutation (confusion)
    permuted = _global_bit_permutation(bit_mat, p_seed, alpha, reverse=False)

    # 4. Row rotation (diffusion)
    rotated  = _row_rotation(permuted, r_seed, alpha, reverse=False)

    # 5. Bit matrix → cipher image
    cipher   = bits_to_image_rgb(rotated, img.shape)

    return {
        'cipher_image': cipher,
        'image_hash':   image_hash,
        'p_seed':       p_seed,
        'r_seed':       r_seed,
        'alpha':        alpha,
    }

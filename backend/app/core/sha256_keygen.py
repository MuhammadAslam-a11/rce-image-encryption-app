"""
SHA-256 Dynamic Key Generation
Exact conversion of MATLAB newRGB.m  generate_dynamic_keys()

MATLAB logic:
  img_bytes = typecast(image(:), 'uint8')   ← flatten HxWx3 column-major
  hex_dig   = SHA-256 hex string
  for i = 1:3:
      hex_block = hex_dig[(i-1)*8+1 : i*8]   (8 hex chars = 32 bits)
      h_vals(i) = hex2dec(hex_block) / 2^32
  new_seed(i) = mod(init_seed(i) + h_vals(i), 1)
  p_seed = new_seed
  r_seed = [new_seed(2), new_seed(3), new_seed(1)]
  alpha  = fixed 2.5  (paper value)

NOTE: MATLAB reshape is column-major, numpy is row-major by default.
      We use np.asfortranarray to match MATLAB's column-major flatten.
"""

import hashlib
import numpy as np
from typing import List, Tuple

# Matches MATLAB init_seed = [0.151, 0.150, 0.1493214259]
DEFAULT_SEED  = [0.151, 0.150, 0.1493214259]
# Fixed alpha used in paper (newRGB.m: alpha = 2.5)
DEFAULT_ALPHA = 2.5


def _sha256_hex(image_array: np.ndarray) -> str:
    """
    SHA-256 of image bytes flattened in MATLAB column-major order.
    MATLAB: image(:) flattens column-major (Fortran order).
    """
    img = image_array.astype(np.uint8)
    # Fortran (column-major) order matches MATLAB's image(:)
    img_bytes = img.flatten(order='F').tobytes()
    return hashlib.sha256(img_bytes).hexdigest()


def generate_dynamic_keys(
        image_array: np.ndarray,
        init_seeds:  List[float] = None,
        alpha:       float       = DEFAULT_ALPHA
) -> Tuple[List[float], List[float], float]:
    """
    Derive p_seed, r_seed, alpha from image SHA-256.
    Matches MATLAB newRGB.m generate_dynamic_keys() exactly.

    Returns:
        p_seed  – permutation seed  [s0, s1, s2]
        r_seed  – rotation seed     [s1, s2, s0]  (MATLAB: [new_seed(2),(3),(1)])
        alpha   – control parameter (fixed DEFAULT_ALPHA)
    """
    if init_seeds is None:
        init_seeds = DEFAULT_SEED.copy()

    hex_dig = _sha256_hex(image_array)

    # Extract 3 blocks of 8 hex chars each (MATLAB for i=1:3)
    h_vals = []
    for i in range(3):
        block  = hex_dig[i*8 : i*8 + 8]
        h_vals.append(int(block, 16) / (2**32))

    p_seed = [
        (init_seeds[0] + h_vals[0]) % 1.0,
        (init_seeds[1] + h_vals[1]) % 1.0,
        (init_seeds[2] + h_vals[2]) % 1.0,
    ]

    # MATLAB: r_seed = [new_seed(2), new_seed(3), new_seed(1)]
    r_seed = [p_seed[1], p_seed[2], p_seed[0]]

    return p_seed, r_seed, alpha


def keys_from_hex(hex_digest: str,
                   init_seeds: List[float] = None,
                   alpha:      float       = DEFAULT_ALPHA
                   ) -> Tuple[List[float], List[float], float]:
    """Re-derive keys from a stored SHA-256 hex string (for decryption)."""
    if init_seeds is None:
        init_seeds = DEFAULT_SEED.copy()

    h_vals = []
    for i in range(3):
        block  = hex_digest[i*8 : i*8 + 8]
        h_vals.append(int(block, 16) / (2**32))

    p_seed = [
        (init_seeds[0] + h_vals[0]) % 1.0,
        (init_seeds[1] + h_vals[1]) % 1.0,
        (init_seeds[2] + h_vals[2]) % 1.0,
    ]
    r_seed = [p_seed[1], p_seed[2], p_seed[0]]

    return p_seed, r_seed, alpha

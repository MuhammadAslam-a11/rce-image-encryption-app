"""
RCE RGB Image Decryption Engine
Exact reverse of MATLAB newRGB.m decryption pipeline:

  1. Rebuild keys from stored image_hash
  2. cipher → bit_mat
  3. reverse row_rotation
  4. reverse global_bit_permutation
  5. bit_mat → plain_image
"""

import numpy as np
from typing import Dict, Any

from .rce_map       import get_chaotic_seq
from .sha256_keygen  import keys_from_hex
from .bit_matrix    import image_to_bits_rgb, bits_to_image_rgb


def _global_bit_permutation_reverse(bit_matrix: np.ndarray,
                                      seed: list,
                                      alpha: float) -> np.ndarray:
    H, W_bits  = bit_matrix.shape
    total_bits = H * W_bits
    chaos_seq  = get_chaotic_seq(total_bits, seed, alpha)
    sort_idx   = np.argsort(chaos_seq, kind='stable')
    inv        = np.argsort(sort_idx,  kind='stable')
    flat       = bit_matrix.flatten()
    return flat[inv].reshape(H, W_bits)


def _row_rotation_reverse(bit_matrix: np.ndarray,
                            seed: list,
                            alpha: float) -> np.ndarray:
    H, W_bits = bit_matrix.shape
    chaos_seq = get_chaotic_seq(H, seed, alpha)
    shifts    = (np.floor(chaos_seq * 1e12) % W_bits).astype(int)
    unrotated = np.empty_like(bit_matrix)
    for i in range(H):
        unrotated[i, :] = np.roll(bit_matrix[i, :], -int(shifts[i]))
    return unrotated


def decrypt_image(cipher_img: np.ndarray,
                  image_hash: str) -> Dict[str, Any]:
    """
    Decrypt cipher_img using the stored plain-image SHA-256 hash.
    cipher_img: uint8 (H,W,3)
    image_hash: 64-char hex from encrypt_image()
    """
    if cipher_img.ndim != 3 or cipher_img.shape[2] != 3:
        raise ValueError("Only RGB (H,W,3) images are supported.")

    cipher_img = cipher_img.astype(np.uint8)
    p_seed, r_seed, alpha = keys_from_hex(image_hash)

    bit_mat   = image_to_bits_rgb(cipher_img)
    unrotated = _row_rotation_reverse(bit_mat, r_seed, alpha)
    unperm    = _global_bit_permutation_reverse(unrotated, p_seed, alpha)
    plain     = bits_to_image_rgb(unperm, cipher_img.shape)

    return {
        'plain_image': plain,
        'p_seed':      p_seed,
        'r_seed':      r_seed,
        'alpha':       alpha,
    }

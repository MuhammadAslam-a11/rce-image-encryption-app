"""
Bit-Matrix Conversion  —  RGB only
Exact Python conversion of MATLAB newRGB.m:
  image_to_bits_rgb()  and  bits_to_image_rgb()

MATLAB image_to_bits_rgb:
  img_flat_channels = reshape(img, H*C, W)   ← MATLAB reshape is column-major
  for b = 1:8
      bit_matrix(:, (b-1)*W+1 : b*W) = bitget(img_flat_channels, 9-b)
  → MSB (bit-8) first in column block 1, LSB (bit-1) last in block 8

MATLAB bits_to_image_rgb:
  img_flat = uint8(zeros(H*C, W))
  for b = 1:8
      bit_plane = bits(:, (b-1)*W+1 : b*W)
      img_flat  = bitset(img_flat, 9-b, bit_plane)
  img = reshape(img_flat, H, W, C)
"""

import numpy as np


def image_to_bits_rgb(img: np.ndarray) -> np.ndarray:
    """
    HxWx3 RGB uint8  →  (H*3) × (W*8) bool bit-matrix.

    MATLAB reshape(img, H*C, W) is column-major, which stacks
    columns first.  NumPy equivalent: reshape with order='F' on
    the (H,W,C) array then transpose appropriately.

    Simpler equivalent that matches exactly:
      img_flat = img.reshape(H, W, C) already in row-major
      MATLAB's reshape(img, H*3, W) stacks:
        rows 1..H   = channel 1
        rows H+1..2H = channel 2
        rows 2H+1..3H = channel 3
      which is exactly np.vstack of the 3 channels.
    """
    assert img.ndim == 3 and img.shape[2] == 3, "RGB image required (H,W,3)"
    H, W, C = img.shape
    img_u   = img.astype(np.uint8)

    # Stack channels vertically: (H*3, W)
    # MATLAB: reshape(img, H*C, W)  stacks R rows, then G rows, then B rows
    img_flat = np.vstack([img_u[:, :, c] for c in range(C)])  # (H*3, W)

    bit_matrix = np.zeros((H * C, W * 8), dtype=bool)

    for b in range(8):
        # MATLAB: bitget(x, 9-b)  → bit position 9-b (1-indexed)
        # Python bit position: (9-b-1) = (8-b) in 0-indexed  → MSB first
        bit_idx = 8 - b          # b=0 → bit_idx=8 (MSB), b=7 → bit_idx=1 (LSB)
        col_start = b * W
        col_end   = col_start + W
        bit_matrix[:, col_start:col_end] = ((img_flat >> (bit_idx - 1)) & 1).astype(bool)

    return bit_matrix


def bits_to_image_rgb(bits: np.ndarray, shape: tuple) -> np.ndarray:
    """
    (H*3) × (W*8) bool bit-matrix  →  HxWx3 RGB uint8.
    Exact reverse of image_to_bits_rgb.
    """
    H, W, C = shape[0], shape[1], shape[2]
    img_flat = np.zeros((H * C, W), dtype=np.uint8)

    for b in range(8):
        bit_idx   = 8 - b          # same as above
        col_start = b * W
        col_end   = col_start + W
        bit_plane = bits[:, col_start:col_end].astype(np.uint8)
        img_flat |= (bit_plane << (bit_idx - 1))

    # Unstack channels
    channels = [img_flat[c * H:(c + 1) * H, :] for c in range(C)]
    return np.stack(channels, axis=2)

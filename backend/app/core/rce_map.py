"""
2D Rational Chaotic Equation (RCE) Map
Exact Python conversion of MATLAB LE.m and newRGB.m

MATLAB fractional_map (newRGB.m):
  x_h = [x_{n-3}, x_{n-2}, x_{n-1}]
  num = 985.9 - 1315*x_h(3) + 328.6*x_h(2) + 36.51*x_h(1)
  den = 27    - 18*x_h(3)   - 3*x_h(2)     + x_h(1)
  val = (|num|^(alpha-1)) / (|den|^alpha)  mod 1
"""

import numpy as np
from typing import List, Tuple


def fractional_map(x_h: List[float], alpha: float) -> float:
    """
    One RCE step. x_h = [x_{n-3}, x_{n-2}, x_{n-1}] (oldest→newest).
    Exact match to MATLAB newRGB.m fractional_map.
    """
    x1, x2, x3 = float(x_h[0]), float(x_h[1]), float(x_h[2])

    num_base = 985.9 - 1315.0 * x3 + 328.6 * x2 + 36.51 * x1
    den_base = 27.0  - 18.0   * x3 - 3.0   * x2 +         x1

    if abs(num_base) < 1e-10:
        num_base = 1e-10 if num_base >= 0 else -1e-10
    if abs(den_base) < 1e-10:
        den_base = 1e-10 if den_base >= 0 else -1e-10

    val = (abs(num_base) ** (alpha - 1.0)) / (abs(den_base) ** alpha)
    return float(val % 1.0)


def get_chaotic_seq(n: int,
                    seed: List[float],
                    alpha: float,
                    transient: int = 500) -> np.ndarray:
    """
    Generate n chaotic values.
    Exact match to MATLAB newRGB.m get_chaotic_seq:
      - 500 transient warmup
      - window slides as [x_h(2:end), new_val]
    """
    x_h = list(seed[:3])

    for _ in range(transient):
        xn  = fractional_map(x_h, alpha)
        x_h = [x_h[1], x_h[2], xn]

    seq = np.empty(n, dtype=np.float64)
    for k in range(n):
        xn     = fractional_map(x_h, alpha)
        seq[k] = xn
        x_h    = [x_h[1], x_h[2], xn]

    return seq


def compute_lyapunov_exponent(alpha: float,
                               iterations: int = 5000,
                               discard: int = 500) -> float:
    """Compute LE for a given alpha. Matches MATLAB LE.m exactly."""
    x = [0.1493219259e-12, 0.15e-12, 0.16e-12]
    w = np.array([1.0, 1.0, 1.0])
    w = w / np.linalg.norm(w)
    log_sum = 0.0

    for _ in range(discard):
        xn = fractional_map(x, alpha)
        x  = [x[1], x[2], xn]

    epsilon = 1e-8
    for _ in range(iterations):
        x_p    = [x[0]+epsilon*w[0], x[1]+epsilon*w[1], x[2]+epsilon*w[2]]
        next_x = fractional_map(x,   alpha)
        next_p = fractional_map(x_p, alpha)

        diff   = next_p - next_x
        w_next = np.array([diff, w[0]*epsilon, w[1]*epsilon])
        norm_w = np.linalg.norm(w_next) / epsilon

        if norm_w > 0:
            log_sum += np.log(norm_w)
            w = w_next / (norm_w * epsilon)
        else:
            w = np.random.rand(3)
            w = w / np.linalg.norm(w)

        x = [x[1], x[2], next_x]

    return log_sum / iterations


def compute_le_range(alpha_start: float = 1.5,
                     alpha_end:   float = 14.0,
                     alpha_step:  float = 0.1) -> Tuple[List[float], List[float]]:
    alphas = list(np.arange(alpha_start, alpha_end, alpha_step))
    les    = [compute_lyapunov_exponent(a, iterations=2000, discard=200) for a in alphas]
    return alphas, les

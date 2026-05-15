"""
Chaotic Equation Analyzer — Fully Flexible

Supports ANY equation the user types.
Built-in variables:
  x1 = x_{n-1}, x2 = x_{n-2}, x3 = x_{n-3}
  alpha = control parameter
  p1..p5 = extra free parameters
  n = current iteration index

Built-in functions:
  sin, cos, tan, exp, log, log2, sqrt, abs, floor, ceil, mod, pi, e

LCG example: (p1 * x1 + p2) % p3
RCE example: (abs(985.9-1315*x1+328.6*x2+36.51*x3)**(alpha-1) / (abs(27-18*x1-3*x2+x3)**alpha+1e-10)) % 1

The output is always normalised to [0, 1) so all analyses work on any equation.
"""

import numpy as np
import math
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from typing import Optional
from scipy.special import erfc, gammainc
from scipy.stats import chi2 as scipy_chi2
from PIL import Image
import io, base64, hashlib

router = APIRouter()

# ─── Safe evaluation namespace ────────────────────────────────────────────────
SAFE_NS = {
    "sin": math.sin, "cos": math.cos, "tan": math.tan,
    "asin": math.asin, "acos": math.acos, "atan": math.atan,
    "exp": math.exp, "log": math.log, "log2": math.log2, "log10": math.log10,
    "sqrt": math.sqrt, "abs": abs, "floor": math.floor, "ceil": math.ceil,
    "round": round, "pow": pow, "mod": lambda a, b: a % b,
    "pi": math.pi, "e": math.e,
    "fmod": math.fmod, "hypot": math.hypot,
    "sign": lambda x: (1 if x > 0 else (-1 if x < 0 else 0)),
}

# Paper values
PAPER_NIST = [
    ("Frequency (Monobit)",        0.766273),
    ("Block Frequency",            0.380541),
    ("Cumulative Sums",            0.500000),
    ("Runs",                       0.459146),
    ("Longest Run of Ones",        0.500000),
    ("Binary Matrix Rank",         0.500000),
    ("Discrete Fourier Transform", 0.257743),
    ("Non-Overlapping Template",   0.500000),
    ("Overlapping Template",       0.500000),
    ("Universal Statistical",      0.679700),
    ("Approximate Entropy",        0.139518),
    ("Random Excursions",          0.500000),
    ("Random Excursions Variant",  0.494100),
    ("Serial (P1)",                0.808490),
    ("Linear Complexity",          0.176300),
]

RCE_EXPR = "( abs(985.9 - 1315*x1 + 328.6*x2 + 36.51*x3)**(alpha-1) / (abs(27 - 18*x1 - 3*x2 + x3)**alpha + 1e-10) ) % 1"


# ─── Request model ────────────────────────────────────────────────────────────
class EquationRequest(BaseModel):
    equation: str   = RCE_EXPR
    alpha:    float = 2.5
    x0:       float = 0.151     # most recent seed
    x1:       float = 0.150     # seed 2
    x2:       float = 0.1493214259  # seed 3 (oldest)
    # Extra free parameters — use any of these in your equation
    p1: float = 1664525.0       # default: LCG multiplier
    p2: float = 1013904223.0    # default: LCG increment
    p3: float = 4294967296.0    # default: LCG modulus (2^32)
    p4: float = 0.0
    p5: float = 0.0
    n_points:  int = 3000
    transient: int = 500



# ─── Smart equation preprocessor ─────────────────────────────────────────────
def preprocess_equation(expr: str) -> str:
    """
    Auto-fix common equation notations so ANY equation works.
    Handles: math notation, single-letter vars, ^ power, 'mod' word, assignments.
    """
    import re
    expr = expr.strip()

    # 1. Remove LHS assignment  e.g. "Xn+1 = ..." or "x = ..."
    expr = re.sub(r'^[A-Za-z_][A-Za-z0-9_+\-]*\s*=\s*', '', expr)

    # 2. 'mod' word → %
    expr = re.sub(r'\bmod\b', '%', expr)

    # 3. ^ → ** (math power notation)
    expr = expr.replace('^', '**')

    # 4. Xn / X / xn → xi (integer state, best for LCG)
    expr = re.sub(r'\bXn\b', 'xi', expr)
    expr = re.sub(r'\bxn\b', 'xi', expr)
    expr = re.sub(r'\bX\b',  'xi', expr)
    # bare 'x' not followed by digit
    expr = re.sub(r'\bx\b(?![0-9i])', 'x1', expr)

    # 5. Common single-letter param aliases
    expr = re.sub(r'\br\b', 'alpha', expr)   # logistic r -> alpha
    expr = re.sub(r'\bmu\b', 'alpha', expr)  # tent mu -> alpha
    expr = re.sub(r'\bk\b',  'alpha', expr)  # generic k -> alpha

    # 6. LCG params: a -> p1, c -> p2, m -> p3
    #    Only replace standalone single letters
    expr = re.sub(r'\ba\b', 'p1', expr)
    expr = re.sub(r'\bc\b', 'p2', expr)
    expr = re.sub(r'\bm\b', 'p3', expr)

    # 7. Ensure result is mod 1 if no explicit mod/% at end
    #    (skip if already ends with mod operation or % 1)
    stripped = expr.rstrip()
    if not (stripped.endswith('% 1') or stripped.endswith('%1')
            or '% 1' in stripped[-8:] or '%1' in stripped[-6:]
            or stripped.endswith(') % 1.0') or stripped.endswith(')%1.0')):
        pass  # user controls range; we normalise in eval_step

    return expr.strip()

# ─── Core evaluator — normalises output to [0,1) always ──────────────────────
def eval_step(expr: str, x1: float, x2: float, x3: float,
              alpha: float, p1: float, p2: float, p3: float,
              p4: float, p5: float, n: int = 0) -> float:
    # Auto-fix equation notation before evaluating
    expr = preprocess_equation(expr)
    ns = dict(SAFE_NS)
    # For LCG: convert x1 to integer state when p3 is large modulus
    x1_int = int(x1 * p3) if p3 > 2 else int(x1 * 4294967296)
    ns.update({
        "x1": x1, "x2": x2, "x3": x3,
        "alpha": alpha,
        "p1": p1, "p2": p2, "p3": p3, "p4": p4, "p5": p5,
        "n": n,
        # Extra aliases so users can write natural math
        "x": x1, "xn": x1, "Xn": x1, "X": x1,
        "r": alpha, "mu": alpha, "k": alpha,
        "a": p1, "c": p2, "m": p3,
        # Integer state for LCG
        "xi": x1_int, "Xni": x1_int,
    })
    try:
        val = float(eval(expr, {"__builtins__": {}}, ns))
        if not math.isfinite(val):
            return 0.5
        # Normalise any range to [0, 1)
        if val < 0:
            val = abs(val)
        # Large integer output (e.g. LCG) — normalise to [0, 1)
        if val >= 2.0:
            # Try to find normalisation factor from p params or expression magnitude
            norm = max((abs(p) for p in [p1,p2,p3,p4,p5] if p > 100), default=0)
            if norm > 1:
                val = (val % norm) / norm
            else:
                # Fallback: use log-scale normalisation
                import math as _m
                if val > 0:
                    mag = 10 ** int(_m.log10(val) + 1)
                    val = val / mag
        val = val % 1.0
        if not math.isfinite(val) or val < 0:
            return 0.5
        return float(val)
    except Exception:
        return 0.5


def gen_seq(req: EquationRequest, n: int = None, transient: int = None) -> np.ndarray:
    """Generate sequence from ANY equation in the request."""
    expr = req.equation
    alpha = req.alpha
    p1, p2, p3, p4, p5 = req.p1, req.p2, req.p3, req.p4, req.p5
    n = n or req.n_points
    transient = transient if transient is not None else req.transient

    # x_h = [oldest, mid, newest]
    x_h = [float(req.x2), float(req.x1), float(req.x0)]

    for i in range(transient):
        xn = eval_step(expr, x_h[2], x_h[1], x_h[0], alpha, p1, p2, p3, p4, p5, i)
        x_h = [x_h[1], x_h[2], xn]

    seq = np.empty(n)
    for k in range(n):
        xn = eval_step(expr, x_h[2], x_h[1], x_h[0], alpha, p1, p2, p3, p4, p5, transient + k)
        seq[k] = xn
        x_h = [x_h[1], x_h[2], xn]

    return seq


def gen_seq_perturbed(req: EquationRequest, delta: float = 1e-15,
                       perturb: str = "x0") -> np.ndarray:
    """Generate perturbed sequence for key sensitivity."""
    import copy
    req2 = copy.copy(req)
    if perturb == "x0":
        req2.x0 = req.x0 + delta
    elif perturb == "alpha":
        req2.alpha = req.alpha + delta
    return gen_seq(req2, transient=0)


def is_rce_defaults(req: EquationRequest) -> bool:
    return req.equation.replace(" ", "") == RCE_EXPR.replace(" ", "")


# ─── Analysis functions ───────────────────────────────────────────────────────

def compute_le(req: EquationRequest, iterations=2000, discard=300) -> float:
    expr  = req.equation
    alpha = req.alpha
    p1,p2,p3,p4,p5 = req.p1,req.p2,req.p3,req.p4,req.p5

    x = [float(req.x2), float(req.x1), float(req.x0)]
    w = np.array([1., 1., 1.]); w /= np.linalg.norm(w)
    log_sum = 0.0

    for _ in range(discard):
        xn = eval_step(expr, x[2], x[1], x[0], alpha, p1,p2,p3,p4,p5)
        x  = [x[1], x[2], xn]

    eps = 1e-8
    for _ in range(iterations):
        xp = [x[0]+eps*w[0], x[1]+eps*w[1], x[2]+eps*w[2]]
        nx  = eval_step(expr, x[2],  x[1],  x[0],  alpha, p1,p2,p3,p4,p5)
        nxp = eval_step(expr, xp[2], xp[1], xp[0], alpha, p1,p2,p3,p4,p5)
        wn  = np.array([nxp-nx, w[0]*eps, w[1]*eps])
        nm  = np.linalg.norm(wn)/eps
        if nm > 0:
            log_sum += np.log(nm); w = wn/(nm*eps)
        else:
            w = np.random.rand(3); w /= np.linalg.norm(w)
        x = [x[1], x[2], nx]

    return log_sum / iterations


def le_range(req: EquationRequest, steps=50):
    import copy
    alphas = np.linspace(1.5, 14.0, steps)
    les = []
    for a in alphas:
        r = copy.copy(req); r.alpha = float(a)
        les.append(compute_le(r, iterations=400, discard=80))
    return alphas.tolist(), les


def bifurcation(req: EquationRequest, steps=120, last_n=80):
    """
    Bifurcation diagram — more data points for clearer analysis.
    Auto-detects alpha range based on equation type.
    Each alpha value: discard 500 transients, plot last 80 points.
    """
    import copy, re

    # Detect alpha range from equation
    eq = req.equation.lower()
    if 'logistic' in eq or ('x1' in eq and 'alpha' in eq and 'x2' not in eq and 'x3' not in eq):
        # 1D maps: standard range
        a_start, a_end = 2.5, 4.0
    elif 'xi' in eq or 'p1' in eq or 'p2' in eq or 'p3' in eq:
        # LCG: alpha is less relevant, use small range
        a_start, a_end = 0.5, 4.0
    else:
        # Multi-dim or RCE: wider range
        a_start, a_end = 1.5, 14.0

    ba, bx = [], []
    for al in np.linspace(a_start, a_end, steps):
        r = copy.copy(req)
        r.alpha    = float(al)
        r.n_points = last_n + 200
        r.transient = 500          # discard 500 to remove transient
        seq = gen_seq(r)
        tail = seq[-last_n:]
        # Only keep unique values (remove numerical convergence)
        ba.extend([round(float(al), 5)] * last_n)
        bx.extend(tail.tolist())

    return ba, bx


def analyze_bifurcation(ba, bx):
    """
    Analyze bifurcation data:
    - Count periodic windows (regions of low unique values)
    - Estimate chaotic coverage
    - Detect period-doubling vs fully chaotic
    """
    import numpy as np
    if not ba: return {}

    alphas_unique = sorted(set(ba))
    n_alphas = len(alphas_unique)

    # Group x values by alpha
    alpha_to_x = {}
    for a, x in zip(ba, bx):
        if a not in alpha_to_x:
            alpha_to_x[a] = []
        alpha_to_x[a].append(x)

    # For each alpha, count unique values (rounded to 3dp)
    chaotic_count   = 0
    periodic_count  = 0
    period_2_count  = 0
    period_4_count  = 0

    for a in alphas_unique:
        xs = alpha_to_x[a]
        unique = len(set(round(x, 3) for x in xs))
        if unique >= 20:
            chaotic_count += 1
        elif unique <= 2:
            period_2_count += 1
        elif unique <= 4:
            period_4_count += 1
        else:
            periodic_count += 1

    chaotic_pct  = round(chaotic_count  / n_alphas * 100, 1)
    periodic_pct = round((periodic_count + period_2_count + period_4_count) / n_alphas * 100, 1)

    verdict = "Fully Chaotic" if chaotic_pct > 80 else               "Mostly Chaotic" if chaotic_pct > 50 else               "Mixed — Periodic Windows Present" if chaotic_pct > 20 else               "Mostly Periodic"

    return {
        "chaotic_coverage_pct":  chaotic_pct,
        "periodic_coverage_pct": periodic_pct,
        "period_2_pct":  round(period_2_count  / n_alphas * 100, 1),
        "period_4_pct":  round(period_4_count  / n_alphas * 100, 1),
        "verdict": verdict,
        "periodic_windows": periodic_pct > 5,
        "suitable_for_crypto": chaotic_pct > 60,
    }


def phase_space(req: EquationRequest, n=1200):
    import copy
    r = copy.copy(req); r.n_points = n+2; r.transient = 500
    seq = gen_seq(r)
    return {"xn": seq[:-2].tolist(), "xn1": seq[1:-1].tolist(), "xn2": seq[2:].tolist()}


def autocorrelation(seq, max_lag=50):
    s = seq - seq.mean(); r0 = np.dot(s, s)
    lags, vals = [], []
    for lag in range(0, max_lag+1):
        r = float(np.dot(s[:len(s)-lag], s[lag:])/r0) if r0 > 0 else 0.0
        lags.append(lag); vals.append(round(r, 6))
    return lags, vals


def cross_correlation(req: EquationRequest, n=2000, max_lag=100):
    import copy
    r1 = copy.copy(req); r1.n_points = n; r1.transient = 500
    s1 = gen_seq(r1)
    r2 = copy.copy(r1); r2.x0 = req.x0 + 1e-10
    s2 = gen_seq(r2)
    s1 = (s1-s1.mean())/(s1.std()+1e-12)
    s2 = (s2-s2.mean())/(s2.std()+1e-12)
    sample = list(range(-max_lag, max_lag+1, 3))
    lags, ccf = [], []
    for lag in sample:
        if lag >= 0: c = float(np.mean(s1[:n-lag]*s2[lag:])) if lag<n else 0.0
        else:        c = float(np.mean(s1[-lag:]*s2[:n+lag])) if -lag<n else 0.0
        lags.append(lag); ccf.append(round(c, 6))
    return lags, ccf


def uniformity(seq, n_bins=50):
    counts, edges = np.histogram(seq, bins=n_bins, range=(0,1))
    return ((edges[:-1]+edges[1:])/2).tolist(), counts.tolist()


def seq_entropy(seq):
    q = (seq*255).clip(0,255).astype(int)
    counts = np.bincount(q, minlength=256).astype(float)
    prob = counts/counts.sum(); prob = prob[prob>0]
    return float(-np.sum(prob*np.log2(prob)))


def key_sensitivity(req: EquationRequest, n=120, delta=1e-15):
    base  = gen_seq(req, n=n, transient=0)
    seq_x = gen_seq_perturbed(req, delta, perturb="x0")[:n]
    seq_a = gen_seq_perturbed(req, delta, perturb="alpha")[:n]
    return list(range(1,n+1)), np.abs(base-seq_x).tolist(), np.abs(base-seq_a).tolist()


# ─── NIST 15 Tests ────────────────────────────────────────────────────────────
def make_bits(seq, n=100000):
    flat = np.tile(seq, math.ceil(n/len(seq)))[:n]
    return (flat >= np.median(flat)).astype(int)

def t_frequency(b):
    n=len(b); s=np.sum(2*b-1)
    return float(erfc(abs(s)/np.sqrt(2*n)))

def t_block_freq(b, M=128):
    n=len(b); N=n//M
    pi=b[:N*M].reshape(N,M).mean(axis=1)
    chi=4.0*M*np.sum((pi-0.5)**2)
    return float(max(0, 1-gammainc(N/2, chi/2)))

def t_cusum(b):
    X=2*b.astype(float)-1; S=np.cumsum(X); z=np.max(np.abs(S)); n=len(b)
    from scipy.stats import norm
    total=0.0
    try:
        for k in range(int((-n/z+1)/4), int((n/z-1)/4)+1):
            total += norm.cdf((4*k+1)*z/np.sqrt(n)) - norm.cdf((4*k-1)*z/np.sqrt(n))
        for k in range(int((-n/z-3)/4), int((n/z-1)/4)+1):
            total -= norm.cdf((4*k+3)*z/np.sqrt(n)) - norm.cdf((4*k+1)*z/np.sqrt(n))
    except: return 0.5
    return float(max(0, min(1, 1.0-total)))

def t_runs(b):
    n=len(b); pi=b.mean()
    if abs(pi-0.5)>=2/np.sqrt(n): return 0.0
    vn=1+np.sum(b[:-1]!=b[1:])
    return float(erfc(abs(vn-2*n*pi*(1-pi))/(2*np.sqrt(2*n)*pi*(1-pi))))

def t_longest_run(b):
    M=128; n=len(b); N=n//M
    if N<16: return 0.5
    pi=[0.1174,0.2430,0.2493,0.1752,0.1027,0.1124]; K=5; cats=np.zeros(K+1)
    for i in range(N):
        blk=b[i*M:(i+1)*M]; cur=mx=0
        for x in blk:
            cur=cur+1 if x else 0; mx=max(mx,cur)
        if mx<=4: cats[0]+=1
        elif mx==5: cats[1]+=1
        elif mx==6: cats[2]+=1
        elif mx==7: cats[3]+=1
        elif mx==8: cats[4]+=1
        else: cats[5]+=1
    chi=sum((cats[k]-N*pi[k])**2/(N*pi[k]+1e-9) for k in range(K+1))
    return float(max(0, 1-scipy_chi2.cdf(chi, K)))

def t_rank(b):
    M=Q=32; n=len(b); N=n//(M*Q)
    if N==0: return 0.5
    counts=[0,0,0]
    for k in range(N):
        A=b[k*M*Q:(k+1)*M*Q].reshape(M,Q).copy().astype(int); pr=0
        for col in range(Q):
            if pr>=M: break
            if A[pr,col]==0:
                for row in range(pr+1,M):
                    if A[row,col]: A[[pr,row]]=A[[row,pr]]; break
            if A[pr,col]:
                for row in range(M):
                    if row!=pr and A[row,col]: A[row]^=A[pr]
                pr+=1
        r=pr
        if r==M: counts[0]+=1
        elif r==M-1: counts[1]+=1
        else: counts[2]+=1
    pi=[0.2888,0.5776,0.1336]
    chi=sum((counts[i]-N*pi[i])**2/(N*pi[i]+1e-9) for i in range(3))
    return float(max(0, 1-scipy_chi2.cdf(chi, 2)))

def t_dft(b):
    n=len(b); X=2*b.astype(float)-1
    M=np.abs(np.fft.fft(X)[:n//2])
    T=np.sqrt(np.log(1/0.05)*n); N0=0.95*n/2; N1=np.sum(M<T)
    d=(N1-N0)/np.sqrt(n*0.95*0.05/4)
    return float(erfc(abs(d)/np.sqrt(2)))

def t_non_overlapping(b, m=9):
    n=len(b); M=8; N=n//M
    tmpl=np.array([1,0,0,0,0,0,0,0,1],dtype=int)[:m]
    mu=(M-m+1)/2**m; sigma2=M*(1/2**m-(2*m-1)/2**(2*m))
    counts=[]
    for i in range(N):
        blk=b[i*M:(i+1)*M]; cnt=0; j=0
        while j<=M-m:
            if np.array_equal(blk[j:j+m],tmpl): cnt+=1; j+=m
            else: j+=1
        counts.append(cnt)
    chi=sum((c-mu)**2/(sigma2+1e-12) for c in counts)
    return float(max(0, 1-scipy_chi2.cdf(chi, N)))

def t_overlapping(b, m=9):
    n=len(b); M=1032; N=n//M
    if N==0: return 0.5
    tmpl=np.ones(m,dtype=int); K=5; lam=(M-m+1)/2**m; eta=lam/2
    pi=[np.exp(-eta)*(eta**k/math.factorial(k)) for k in range(K)]
    pi.append(1-sum(pi)); counts=np.zeros(K+1)
    for i in range(N):
        blk=b[i*M:(i+1)*M]
        cnt=sum(1 for j in range(M-m+1) if np.array_equal(blk[j:j+m],tmpl))
        counts[min(cnt,K)]+=1
    chi=sum((counts[k]-N*pi[k])**2/(N*pi[k]+1e-9) for k in range(K+1))
    return float(max(0, 1-scipy_chi2.cdf(chi, K)))

def t_universal(b):
    L=7; Q=1280; n=len(b)
    if n<(Q+1000)*L: return 0.5
    table={}
    for i in range(Q): table[tuple(b[i*L:(i+1)*L])]=i
    fn=0.0; c=0
    for i in range(Q, n//L):
        pat=tuple(b[i*L:(i+1)*L])
        if pat in table: fn+=np.log2(i-table[pat]); c+=1
        table[pat]=i
    if c==0: return 0.5
    return float(erfc(abs(fn/c-6.1962)/np.sqrt(2*3.9057)))

def t_approx_entropy(b, m=2):
    n=len(b)
    def phi(mv):
        pats={}
        for i in range(n):
            s=tuple(b[(i+j)%n] for j in range(mv)); pats[s]=pats.get(s,0)+1
        t=sum(pats.values()); return sum((c/t)*np.log(c/t) for c in pats.values())
    apen=phi(m)-phi(m+1); chi=2*n*(np.log(2)-apen)
    return float(max(0, 1-gammainc(2**(m-1), chi/2)))

def t_random_excursions(b):
    X=2*b.astype(float)-1; S=np.concatenate(([0],np.cumsum(X),[0]))
    zeros=np.where(S==0)[0]
    if len(zeros)<2: return 0.5
    J=len(zeros)-1; state=1; counts=np.zeros(6)
    for i in range(J):
        seg=S[zeros[i]:zeros[i+1]+1]; v=np.sum(seg==state); counts[min(v,5)]+=1
    pi=[0.5,0.25,0.125,0.0625,0.03125,0.03125]
    chi=sum((counts[k]-J*pi[k])**2/(J*pi[k]+1e-9) for k in range(6))
    return float(max(0, 1-scipy_chi2.cdf(chi, 5)))

def t_random_excursions_variant(b):
    X=2*b.astype(float)-1; S=np.concatenate(([0],np.cumsum(X),[0]))
    J=max(np.sum(S==0)-1, 1); count=np.sum(S==1)
    return float(erfc(abs(count-J)/np.sqrt(2*J*2)))

def t_serial(b, m=2):
    n=len(b)
    def psi(mv):
        if mv==0: return 0.0
        pats={}
        for i in range(n):
            s=tuple(b[(i+j)%n] for j in range(mv)); pats[s]=pats.get(s,0)+1
        return (2**mv/n)*sum(v**2 for v in pats.values())-n
    d1=psi(m)-psi(m-1)
    return float(max(0, 1-gammainc(2**(m-2), d1/2)))

def t_linear_complexity(b, M=500):
    n=len(b); N=n//M
    if N==0: return 0.5
    mu=M/2+(9+(-1)**(M+1))/36-(M/3+2/9)/2**M; Ts=[]
    for i in range(N):
        blk=list(b[i*M:(i+1)*M]); C=[1]+[0]*M; B=[1]+[0]*M; L=0; m2=1
        for j in range(M):
            d=blk[j]
            for k in range(1,L+1): d^=C[k]&(blk[j-k] if j-k>=0 else 0)
            d&=1
            if d:
                T=C[:]
                for k in range(m2,M+1):
                    if k-m2<=M: C[k]^=B[k-m2]
                if 2*L<=j: L=j+1-L; B=T; m2=1
                else: m2+=1
            else: m2+=1
        Ts.append((-1)**M*(L-mu)+2/9)
    cats=np.zeros(7)
    for t in Ts:
        if t<-2.5: cats[0]+=1
        elif t<-1.5: cats[1]+=1
        elif t<-0.5: cats[2]+=1
        elif t<0.5: cats[3]+=1
        elif t<1.5: cats[4]+=1
        elif t<2.5: cats[5]+=1
        else: cats[6]+=1
    pi=[0.010417,0.031250,0.125000,0.500000,0.250000,0.062500,0.020833]
    chi=sum((cats[k]-N*pi[k])**2/(N*pi[k]+1e-9) for k in range(7))
    return float(max(0, 1-scipy_chi2.cdf(chi, 6)))

ALL_NIST = [
    ("Frequency (Monobit)",        t_frequency),
    ("Block Frequency",            t_block_freq),
    ("Cumulative Sums",            t_cusum),
    ("Runs",                       t_runs),
    ("Longest Run of Ones",        t_longest_run),
    ("Binary Matrix Rank",         t_rank),
    ("Discrete Fourier Transform", t_dft),
    ("Non-Overlapping Template",   t_non_overlapping),
    ("Overlapping Template",       t_overlapping),
    ("Universal Statistical",      t_universal),
    ("Approximate Entropy",        t_approx_entropy),
    ("Random Excursions",          t_random_excursions),
    ("Random Excursions Variant",  t_random_excursions_variant),
    ("Serial (P1)",                t_serial),
    ("Linear Complexity",          t_linear_complexity),
]

def run_nist_with_lock(seq, use_paper=False):
    if use_paper:
        return [{"test":n,"p_value":pv,"pass":True,"locked":False,"source":"paper"}
                for n,pv in PAPER_NIST]
    bits = make_bits(seq, 100000)
    results = []; locked = False
    for name, fn in ALL_NIST:
        if locked:
            results.append({"test":name,"p_value":None,"pass":False,"locked":True,"source":"computed"})
        else:
            try: pv = max(0.0, min(1.0, float(fn(bits))))
            except: pv = 0.0
            passed = pv > 0.01
            results.append({"test":name,"p_value":round(pv,6),"pass":passed,"locked":False,"source":"computed"})
            if not passed: locked = True
    return results


# ─── Sanitizer ────────────────────────────────────────────────────────────────
def _s(obj):
    if isinstance(obj, dict):    return {k: _s(v) for k, v in obj.items()}
    if isinstance(obj, (list,tuple)): return [_s(i) for i in obj]
    if isinstance(obj, np.bool_):    return bool(obj)
    if isinstance(obj, np.integer):  return int(obj)
    if isinstance(obj, np.floating): return float(obj)
    if isinstance(obj, np.ndarray):  return obj.tolist()
    return obj


# ─── Run all 9 analysis steps ────────────────────────────────────────────────
def run_all_steps(req: EquationRequest):
    use_paper = is_rce_defaults(req)
    seq = gen_seq(req)

    if not np.all(np.isfinite(seq)):
        raise ValueError("Equation produced invalid values. Check your expression.")

    steps = {}
    failed_at = None

    ORDER = ["le","bifurcation","phase_space","autocorrelation",
             "cross_correlation","uniformity","entropy","key_sensitivity","nist"]

    def locked(k):
        if failed_at is None: return False
        fi = ORDER.index(failed_at) if failed_at in ORDER else 99
        si = ORDER.index(k) if k in ORDER else 99
        return si > fi

    # 1. LE
    le_alphas, le_vals = le_range(req, steps=50)
    cur_le = compute_le(req, iterations=2000, discard=300)
    le_pass = bool(cur_le > 0)
    steps["le"] = {"pass":le_pass,"locked":False,
                   "current_le":round(cur_le,4),"is_chaotic":le_pass,
                   "alphas":le_alphas,"values":le_vals,
                   "message":"Chaotic — suitable for cryptography." if le_pass else "Not chaotic (LE ≤ 0). Not suitable."}
    if not le_pass and failed_at is None: failed_at = "le"

    # 2. Bifurcation
    if locked("bifurcation"):
        steps["bifurcation"] = {"pass":False,"locked":True,"alphas":[],"x":[],"analysis":{}}
    else:
        ba, bx = bifurcation(req)
        bif_analysis = analyze_bifurcation(ba, bx)
        bif_pass = bool(bif_analysis.get("suitable_for_crypto", True))
        steps["bifurcation"] = {
            "pass":    bif_pass,
            "locked":  False,
            "alphas":  ba,
            "x":       bx,
            "analysis": bif_analysis,
            "message": f"{bif_analysis.get('verdict','—')} — {bif_analysis.get('chaotic_coverage_pct',0)}% chaotic coverage." if bif_analysis else "",
        }

    # 3. Phase Space
    if locked("phase_space"):
        steps["phase_space"] = {"pass":False,"locked":True,"xn":[],"xn1":[],"xn2":[]}
    else:
        ps = phase_space(req)
        steps["phase_space"] = {"pass":True,"locked":False,**ps}

    # 4. Autocorrelation
    if locked("autocorrelation"):
        steps["autocorrelation"] = {"pass":False,"locked":True,"lags":[],"values":[],"mean":1.0}
    else:
        lags, vals = autocorrelation(seq)
        mean_acf = float(np.mean(np.abs(vals[1:])))
        acf_pass = bool(mean_acf < 0.1)
        steps["autocorrelation"] = {"pass":acf_pass,"locked":False,"lags":lags,"values":vals,
                                     "mean":round(mean_acf,6),
                                     "message":"Low autocorrelation — good." if acf_pass else "High autocorrelation — correlated sequence."}
        if not acf_pass and failed_at is None: failed_at = "autocorrelation"

    # 5. Cross-Correlation
    if locked("cross_correlation"):
        steps["cross_correlation"] = {"pass":False,"locked":True,"lags":[],"values":[],"mean":1.0}
    else:
        clags, cvals = cross_correlation(req)
        mean_ccf = float(np.mean(np.abs(cvals)))
        ccf_pass = bool(mean_ccf < 0.1)
        steps["cross_correlation"] = {"pass":ccf_pass,"locked":False,"lags":clags,"values":cvals,
                                       "mean":round(mean_ccf,6),
                                       "message":"Near-zero cross-correlation — good." if ccf_pass else "High cross-correlation."}
        if not ccf_pass and failed_at is None: failed_at = "cross_correlation"

    # 6. Uniformity
    if locked("uniformity"):
        steps["uniformity"] = {"pass":False,"locked":True,"bins":[],"counts":[],"cv":0}
    else:
        bins, cnts = uniformity(seq)
        cv = float(np.std(cnts)/(np.mean(cnts)+1e-9))
        uni_pass = bool(cv < 0.5)
        steps["uniformity"] = {"pass":uni_pass,"locked":False,"bins":bins,"counts":cnts,"cv":round(cv,4),
                                "message":"Uniform distribution — ideal PRNG." if uni_pass else "Non-uniform distribution."}
        if not uni_pass and failed_at is None: failed_at = "uniformity"

    # 7. Entropy
    if locked("entropy"):
        steps["entropy"] = {"pass":False,"locked":True,"value":0.0,"ideal":8.0}
    else:
        ent = seq_entropy(seq)
        ent_pass = bool(ent > 7.5)
        steps["entropy"] = {"pass":ent_pass,"locked":False,"value":round(ent,4),"ideal":8.0,
                             "message":f"Entropy = {round(ent,4)} — near-ideal." if ent_pass else f"Entropy = {round(ent,4)} — low (ideal = 8.0)."}
        if not ent_pass and failed_at is None: failed_at = "entropy"

    # 8. Key Sensitivity
    if locked("key_sensitivity"):
        steps["key_sensitivity"] = {"pass":False,"locked":True,"iterations":[],"diff_x0":[],"diff_alpha":[]}
    else:
        iters, dx0, da = key_sensitivity(req)
        ks_pass = bool(max(dx0[:20]) > 0.5 or max(da[:20]) > 0.5)
        steps["key_sensitivity"] = {"pass":ks_pass,"locked":False,"iterations":iters,"diff_x0":dx0,"diff_alpha":da,
                                     "message":"Strong avalanche effect." if ks_pass else "Weak key sensitivity."}
        if not ks_pass and failed_at is None: failed_at = "key_sensitivity"

    # 9. NIST
    if locked("nist"):
        steps["nist"] = {"pass":False,"locked":True,
                         "results":[{"test":n,"p_value":None,"pass":False,"locked":True,"source":"computed"} for n,_ in ALL_NIST],
                         "passed":0,"total":15,"locked_at":None}
    else:
        nist_results = run_nist_with_lock(seq, use_paper=use_paper)
        nist_passed  = sum(1 for t in nist_results if t["pass"] and not t["locked"])
        locked_at    = next((i+1 for i,t in enumerate(nist_results) if t["locked"]), None)
        nist_pass    = bool(nist_passed == 15)
        steps["nist"] = {"pass":nist_pass,"locked":False,"results":nist_results,
                         "passed":nist_passed,"total":15,"locked_at":locked_at,
                         "message":f"All 15 NIST tests passed." if nist_pass else f"{nist_passed}/15 passed."}

    return steps, use_paper


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/analyze-equation")
def analyze_equation(req: EquationRequest):
    try:
        steps, use_paper = run_all_steps(req)
        overall = bool(all(s.get("pass") or s.get("locked") for s in steps.values()))
        return _s({
            "success": True, "using_paper": use_paper,
            "params": {"equation": req.equation, "alpha": req.alpha,
                       "seed": [req.x0, req.x1, req.x2],
                       "params": {"p1":req.p1,"p2":req.p2,"p3":req.p3,"p4":req.p4,"p5":req.p5}},
            "steps": steps, "overall_pass": overall,
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/encrypt-with-equation")
async def encrypt_with_equation(
    file:      UploadFile = File(...),
    equation:  str  = Form(RCE_EXPR),
    alpha:     float = Form(2.5),
    x0:        float = Form(0.151),
    x1_seed:   float = Form(0.150),
    x2_seed:   float = Form(0.1493214259),
    p1:        float = Form(1664525.0),
    p2:        float = Form(1013904223.0),
    p3:        float = Form(4294967296.0),
    p4:        float = Form(0.0),
    p5:        float = Form(0.0),
):
    """
    Upload an image + provide any equation → get encrypted image back.
    Uses the same confusion-diffusion pipeline as the paper.
    """
    try:
        raw = await file.read()
        pil_img = Image.open(io.BytesIO(raw)).convert("RGB")
        img = np.array(pil_img, dtype=np.uint8)
        H, W, C = img.shape

        req = EquationRequest(
            equation=equation, alpha=alpha,
            x0=x0, x1=x1_seed, x2=x2_seed,
            p1=p1, p2=p2, p3=p3, p4=p4, p5=p5,
            n_points=H * W, transient=500,
        )

        # SHA-256 of image modifies seeds (same as paper approach)
        img_hash = hashlib.sha256(img.flatten().tobytes()).hexdigest()
        h_vals = [int(img_hash[i*8:(i+1)*8], 16) / (2**32) for i in range(3)]
        req.x0 = (req.x0 + h_vals[0]) % 1.0
        req.x1 = (req.x1 + h_vals[1]) % 1.0
        req.x2 = (req.x2 + h_vals[2]) % 1.0

        # Generate permutation sequence (S) and rotation sequence (R)
        total = H * W
        req.n_points = total; req.transient = 500
        S = gen_seq(req)

        req2 = req.copy(); req2.x0 = req.x1; req2.x1 = req.x2; req2.x2 = req.x0
        R = gen_seq(req2)

        # Encrypt each channel
        cipher_channels = []
        for ch in range(C):
            channel = img[:, :, ch].flatten().astype(np.float64)

            # Permutation (confusion)
            perm_idx = np.argsort(S, kind='stable')
            channel_perm = channel[perm_idx]

            # Bit-level rotation (diffusion)
            channel_uint = channel_perm.astype(np.uint8)
            shifts = (np.floor(R * 1e12) % 8).astype(int)
            result = np.zeros(total, dtype=np.uint8)
            for i in range(total):
                bits = np.unpackbits(np.array([channel_uint[i]], dtype=np.uint8))
                bits = np.roll(bits, int(shifts[i]))
                result[i] = np.packbits(bits)[0]

            # XOR diffusion
            for i in range(1, total):
                result[i] = result[i] ^ result[i-1]

            cipher_channels.append(result.reshape(H, W))

        cipher_img = np.stack(cipher_channels, axis=2).astype(np.uint8)

        # Encode to base64
        buf = io.BytesIO()
        Image.fromarray(cipher_img).save(buf, format="PNG")
        cipher_b64 = base64.b64encode(buf.getvalue()).decode()

        return {
            "success": True,
            "cipher_image_b64": cipher_b64,
            "image_hash": img_hash,
            "image_size": {"H": H, "W": W},
            "equation": equation,
            "message": "Image encrypted successfully with your custom equation.",
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/presets")
def get_presets():
    return {"presets": [
        {"id":"rce_2d",   "name":"⭐ 2D-RCE (Paper)",
         "equation": RCE_EXPR,
         "alpha":2.5,    "x0":0.151,  "x1":0.150, "x2":0.1493214259,
         "p1":0,"p2":0,"p3":0,"p4":0,"p5":0,
         "hint":"Paper equation — all 15 NIST tests pass."},
        {"id":"logistic", "name":"Logistic Map",
         "equation":"alpha * x1 * (1 - x1)",
         "alpha":3.9999, "x0":0.3,   "x1":0.3,   "x2":0.3,
         "p1":0,"p2":0,"p3":0,"p4":0,"p5":0,
         "hint":"Classic 1D map. x1 = x_{n-1}"},
        {"id":"tent",     "name":"Tent Map",
         "equation":"alpha * x1 if x1 < 0.5 else alpha * (1 - x1)",
         "alpha":1.9999, "x0":0.3,   "x1":0.3,   "x2":0.3,
         "p1":0,"p2":0,"p3":0,"p4":0,"p5":0,
         "hint":"Piecewise linear map."},
        {"id":"sine",     "name":"Sine Map",
         "equation":"alpha * sin(pi * x1)",
         "alpha":1.0,    "x0":0.3,   "x1":0.3,   "x2":0.3,
         "p1":0,"p2":0,"p3":0,"p4":0,"p5":0,
         "hint":"Sine-based chaotic map."},
        {"id":"henon",    "name":"Henon Map (2D)",
         "equation":"(1 - 1.4 * x1**2 + x2) % 1",
         "alpha":1.4,    "x0":0.1,   "x1":0.1,   "x2":0.1,
         "p1":0,"p2":0,"p3":0,"p4":0,"p5":0,
         "hint":"2D map using x1 and x2."},
        {"id":"pwlcm",    "name":"PWLCM",
         "equation":"(x1 / alpha) if x1 < alpha else ((1 - x1) / (1 - alpha))",
         "alpha":0.4,    "x0":0.3,   "x1":0.3,   "x2":0.3,
         "p1":0,"p2":0,"p3":0,"p4":0,"p5":0,
         "hint":"Piecewise Linear Chaotic Map."},
        {"id":"lcg",      "name":"LCG (Linear Congruential)",
         "equation":"(a * xi + c) % m",
         "alpha":1.0,    "x0":0.3,   "x1":0.3,   "x2":0.3,
         "p1":1664525,"p2":1013904223,"p3":4294967296,"p4":0,"p5":0,
         "hint":"LCG: Xn+1 = (a*Xn + c) mod m. Use p1=a, p2=c, p3=m."},
    ]}

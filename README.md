# 2D-RCE Image Encryption App

A full-stack web application implementing the **2-Dimensional Rational Chaotic Equation (2D-RCE)** encryption scheme from the research paper:

> *"A Novel 2-Dimensional Rational Chaotic Equation for Secure Color Image Encryption"*
> — Muntazim Abbas Hashmi, Saqib Ubaid, Muhammad Aslam
> KFUEIT, Rahim Yar Khan, Pakistan

---

## Architecture

```
rce-image-encryption-app/
├── backend/          FastAPI (Python) — encryption engine + metrics API
└── frontend/         React + Vite — full UI with all 7 pages
```

---

## Quick Start

### 1 — Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the server
python run.py
# → http://localhost:8000
# → Swagger docs: http://localhost:8000/docs
```

### 2 — Frontend

```bash
cd frontend

npm install
npm run dev
# → http://localhost:5173
```

---

## Features

| Page | Route | Description |
|------|-------|-------------|
| Home | `/` | Overview, stats, feature cards |
| Encrypt | `/encrypt` | Upload → encrypt → view all metrics |
| Decrypt | `/decrypt` | Upload cipher + paste hash → decrypt |
| Dashboard | `/dashboard` | Full analysis: entropy, NIST, correlation |
| Algorithm | `/algorithm` | Live LE plot, pipeline diagram, equation |
| Compare | `/compare` | RCE vs Logistic/Sine/Tent/PWLCM/Henon |
| Research | `/research` | Paper abstract, authors, results table |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/encrypt` | Encrypt image, returns cipher + all metrics |
| POST | `/api/decrypt` | Decrypt cipher image using image hash |
| POST | `/api/analyze` | Statistical analysis of any image |
| GET  | `/api/lyapunov` | Compute LE across alpha range |
| POST | `/api/report` | Export full JSON security report |

---

## Algorithm

The 2D-RCE map:

```
x_n = |985.9 - 1315·x_{n-1} + 328.6·x_{n-2} + 36.51·x_{n-3}|^(α-1)
      ─────────────────────────────────────────────────────────────  (mod 1)
      |27 - 18·x_{n-1} - 3·x_{n-2} + x_{n-3}|^α
```

**Encryption Pipeline:**
1. SHA-256 of plain image → dynamic seeds (x₀, α)
2. RCE generates chaotic sequences S and R
3. Image → (H×3) × (W×8) bit matrix
4. Global bit permutation using S (confusion)
5. Chaotic row rotation using R (diffusion)
6. Bit matrix → cipher image

**Security Metrics (paper results):**
- Entropy: **7.9993** (ideal: 8.0)
- NPCR: **99.6105%** (ideal: 99.6094%)
- UACI: **33.4582%** (ideal: 33.4635%)
- NIST SP 800-22: **15/15 passed**
- Max Lyapunov Exponent: **15.0524**
- Key Space: **2²⁵⁶ ≈ 1.15 × 10⁷⁷**

---

## MATLAB → Python Conversion

| MATLAB File | Python Module |
|-------------|---------------|
| `LE.m`, `newRGB.m` (fractional_map) | `core/rce_map.py` |
| `newRGB.m` (generate_dynamic_keys) | `core/sha256_keygen.py` |
| `newRGB.m` (image_to_bits_rgb) | `core/bit_matrix.py` |
| `newRGB.m` (encrypt pipeline) | `core/encrypt_engine.py` |
| `newRGB.m` (decrypt pipeline) | `core/decrypt_engine.py` |
| `Entropy_Analysis.m` | `metrics/entropy.py` |
| `Differential_Analysis.m` | `metrics/npcr_uaci.py` |
| `Histo3D.m` | `metrics/histogram.py` |
| `Correlation_Coefficient_Analysis.m` | `metrics/correlation.py` |
| `NIST_Suite.m` | `metrics/nist_stub.py` |

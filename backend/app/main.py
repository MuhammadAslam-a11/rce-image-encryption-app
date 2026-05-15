"""
RCE Image Encryption — FastAPI Application
Run: uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.routes.encrypt           import router as encrypt_router
from app.routes.decrypt           import router as decrypt_router
from app.routes.analyze           import router as analyze_router
from app.routes.report            import router as report_router
from app.routes.equation_analyzer import router as eq_router

app = FastAPI(
    title="2D-RCE Image Encryption API",
    description=(
        "Secure colour-image encryption based on the novel "
        "2-Dimensional Rational Chaotic Equation (2D-RCE). "
        "Includes custom equation analyzer with lock-based NIST testing."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ────────────────────────────────────────────────────────────────────
app.include_router(encrypt_router, prefix="/api", tags=["Encryption"])
app.include_router(decrypt_router, prefix="/api", tags=["Decryption"])
app.include_router(analyze_router, prefix="/api", tags=["Analysis"])
app.include_router(report_router,  prefix="/api", tags=["Reports"])
app.include_router(eq_router,      prefix="/api", tags=["Equation Analyzer"])

# ── Static files ──────────────────────────────────────────────────────────────
app.mount("/static", StaticFiles(directory="app/static"), name="static")


@app.get("/", tags=["Health"])
def root():
    return {
        "status": "running",
        "app":    "2D-RCE Image Encryption API",
        "docs":   "/docs",
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import get_settings
from .database import Base, engine
from .routes import analytics, resumes
from .utils.exceptions import ResumeAnalyzerError
from .utils.logging import configure_logging, get_logger

configure_logging()
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    logger.info("Resume Analyzer API ready.")
    yield
    logger.info("Shutting down.")


settings = get_settings()

app = FastAPI(
    title="Resume Analyzer API",
    description="Upload PDF resumes and extract structured data with AI.",
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS ───────────────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Global exception handlers ──────────────────────────────────────────────────

@app.exception_handler(ResumeAnalyzerError)
async def domain_error_handler(request: Request, exc: ResumeAnalyzerError):
    logger.warning("%s %s → %s", request.method, request.url.path, exc.message)
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})


@app.exception_handler(Exception)
async def unhandled_error_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "An unexpected error occurred."})


# ── Routers ────────────────────────────────────────────────────────────────────

app.include_router(resumes.router)
app.include_router(analytics.router)


# ── Utility endpoints ──────────────────────────────────────────────────────────

@app.get("/health", tags=["Health"], summary="Health check")
def health():
    return {"status": "ok", "version": app.version}

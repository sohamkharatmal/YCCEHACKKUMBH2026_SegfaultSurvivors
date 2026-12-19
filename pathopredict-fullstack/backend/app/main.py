"""PathoPredict FastAPI Backend — End-to-End API serving both Hugging Face models:
  1. https://huggingface.co/Sohaaam/predict_virus  (med02_ensemble.joblib)
  2. https://huggingface.co/Sohaaam/tropimodel     (tropical.joblib)
"""
from __future__ import annotations

import logging
import re
import sqlite3
import uuid
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

import numpy as np
from fastapi import FastAPI, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .auth import (
    compute_expiry,
    format_public_user,
    generate_session_token,
    hash_password,
    verify_password,
)
from .config import (
    CORS_ORIGINS,
    DEFAULT_THREAT_THRESHOLD,
    FRONTEND_DIST,
    ORGAN_ORDER,
)
from .database import (
    count_users,
    create_session,
    create_user,
    delete_analysis,
    delete_session,
    get_analysis,
    get_session_user,
    get_user_by_email,
    init_db,
    list_analyses,
    save_analysis,
    update_user_password,
    update_user_profile,
)
from .evaluation_data import CONSERVED_REGIONS, FASTA_PRESETS, MED02_EVALUATION_REPORT
from .ml_pipeline import get_ml_engine
from .pdf_generator import generate_complete_pdf_report
from .simulation import run_ode_simulation

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("pathopredict")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    engine = get_ml_engine()
    logger.info("PathoPredict backend ready | models_ready=%s | embedding_mode=%s", engine.is_ready, engine.embedding_mode)
    yield


app = FastAPI(
    title="PathoPredict API",
    description=(
        "End-to-end backend for PathoPredict integrating Hugging Face models "
        "Sohaaam/predict_virus (MED-02 threat ensemble) and Sohaaam/tropimodel "
        "(5-organ calibrated tropism classifier)."
    ),
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS + ["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -------------------- Request Schemas --------------------
class FastaJsonRequest(BaseModel):
    fasta_text: str = Field(..., min_length=1, description="Raw single- or multi-record FASTA text")
    file_name: str = Field(default="sequence.fasta")
    threshold: float = Field(default=DEFAULT_THREAT_THRESHOLD, ge=0.05, le=0.95)


class DirectMutationFeaturesRequest(BaseModel):
    esm_delta_ll: float
    accessibility: float
    entropy: float
    viability: float
    evescape_proxy: float
    viability_x_escape: Optional[float] = None
    d_hydro: float
    d_charge: float
    is_amr: float = 0.0
    threshold: float = Field(default=DEFAULT_THREAT_THRESHOLD, ge=0.05, le=0.95)


class DirectTropismEmbeddingRequest(BaseModel):
    embedding: List[float] = Field(..., min_length=1280, max_length=1280)


class SimulationRequest(BaseModel):
    beta: float = 0.42
    replication: float = 1.40
    clearance: float = 0.75
    migration: float = 0.14
    duration_hours: float = 168.0
    dt: float = 0.25
    organ_weights: Optional[Dict[str, float]] = None


# -------------------- Auth Request Schemas & Endpoints --------------------
EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class SignUpRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=200)
    password: str = Field(..., min_length=6, max_length=200)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=200)
    password: str = Field(..., min_length=1, max_length=200)
    remember_me: bool = True


class UpdateProfileRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    affiliation: str = Field(default="", max_length=180)
    role: str = Field(default="Computational Researcher", max_length=120)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=200)
    new_password: str = Field(..., min_length=6, max_length=200)


def _extract_bearer_token(authorization: Optional[str]) -> Optional[str]:
    if not authorization:
        return None
    parts = authorization.strip().split(" ", 1)
    if len(parts) == 2 and parts[0].lower() == "bearer":
        return parts[1].strip()
    return None


def _require_auth_user(authorization: Optional[str]) -> Dict[str, Any]:
    token = _extract_bearer_token(authorization)
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required. Please log in.")
    user_row = get_session_user(token)
    if not user_row:
        raise HTTPException(status_code=401, detail="Session expired or invalid. Please log in again.")
    return user_row


@app.post("/api/auth/signup", status_code=201)
def auth_signup(req: SignUpRequest) -> Dict[str, Any]:
    """Register a new user in SQLite. Does NOT auto-login — user must sign in on /login."""
    clean_name = req.full_name.strip()
    clean_email = req.email.strip().lower()
    if len(clean_name) < 2:
        raise HTTPException(status_code=400, detail="Full name must be at least 2 characters.")
    if not EMAIL_REGEX.match(clean_email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters long.")

    existing = get_user_by_email(clean_email)
    if existing:
        raise HTTPException(
            status_code=409,
            detail="An account with this email is already registered. Please log in instead.",
        )

    pw_hash = hash_password(req.password)
    try:
        user_row = create_user(full_name=clean_name, email=clean_email, password_hash=pw_hash)
    except sqlite3.IntegrityError as exc:
        raise HTTPException(
            status_code=409,
            detail="An account with this email is already registered. Please log in instead.",
        ) from exc

    return {
        "message": "Account created successfully. Please sign in with your registered email and password.",
        "user": format_public_user(user_row),
    }


@app.post("/api/auth/login")
def auth_login(req: LoginRequest) -> Dict[str, Any]:
    """Authenticate an existing registered user and issue a SQLite-backed session token."""
    clean_email = req.email.strip().lower()
    if not EMAIL_REGEX.match(clean_email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    user_row = get_user_by_email(clean_email)
    if not user_row:
        raise HTTPException(
            status_code=401,
            detail="No registered account found for this email. Please create an account first.",
        )
    if not verify_password(req.password, user_row["password_hash"]):
        raise HTTPException(
            status_code=401,
            detail="Incorrect password. Please try again.",
        )

    token = generate_session_token()
    expires_at = compute_expiry(remember_me=req.remember_me)
    create_session(token=token, user_id=user_row["id"], expires_at=expires_at)

    return {
        "token": token,
        "expires_at": expires_at,
        "user": format_public_user(user_row),
    }


@app.get("/api/auth/me")
def auth_me(authorization: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    user_row = _require_auth_user(authorization)
    return {"user": format_public_user(user_row)}


@app.post("/api/auth/logout")
def auth_logout(authorization: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    token = _extract_bearer_token(authorization)
    if token:
        delete_session(token)
    return {"logged_out": True}


@app.put("/api/auth/profile")
def auth_update_profile(
    req: UpdateProfileRequest,
    authorization: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    user_row = _require_auth_user(authorization)
    updated = update_user_profile(
        user_id=user_row["id"],
        full_name=req.full_name,
        affiliation=req.affiliation,
        role=req.role,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="User not found.")
    return {"user": format_public_user(updated)}


@app.put("/api/auth/password")
def auth_change_password(
    req: ChangePasswordRequest,
    authorization: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    user_row = _require_auth_user(authorization)
    if not verify_password(req.current_password, user_row["password_hash"]):
        raise HTTPException(status_code=401, detail="Current password is incorrect.")
    update_user_password(user_row["id"], hash_password(req.new_password))
    return {"updated": True, "message": "Password updated successfully."}


# -------------------- Health & Model Metadata --------------------
@app.get("/api/health")
def health() -> Dict[str, Any]:
    engine = get_ml_engine()
    return {
        "status": "ok" if engine.is_ready else "degraded",
        "models_loaded": {
            "predict_virus": engine.med02_bundle is not None,
            "tropimodel": engine.tropical_bundle is not None,
        },
        "embedding_mode": engine.embedding_mode,
        "organs": ORGAN_ORDER,
        "auth_enabled": True,
        "registered_users_count": count_users(),
        "load_errors": engine.load_errors,
    }


@app.get("/api/models/info")
def models_info() -> Dict[str, Any]:
    return get_ml_engine().get_models_info()


@app.get("/api/presets")
def get_presets() -> Dict[str, Any]:
    return {"presets": FASTA_PRESETS}


@app.get("/api/vulnerabilities")
def get_vulnerabilities() -> Dict[str, Any]:
    return {"regions": CONSERVED_REGIONS}


# -------------------- Primary Sequential Pipeline --------------------
def _execute_and_persist(fasta_text: str, file_name: str, threshold: float) -> Dict[str, Any]:
    engine = get_ml_engine()
    if not engine.is_ready:
        raise HTTPException(
            status_code=503,
            detail=f"ML models not fully loaded: {engine.load_errors}",
        )
    try:
        result = engine.run_sequential_fasta_pipeline(
            fasta_text=fasta_text,
            file_name=file_name,
            threshold=threshold,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Inference pipeline failed")
        raise HTTPException(status_code=500, detail=f"Inference failed: {exc}") from exc

    analysis_id = str(uuid.uuid4())
    result["analysis_id"] = analysis_id
    m1_summary = result["model_1_predict_virus"]["summary"]
    m2 = result["model_2_tropimodel"]
    try:
        save_analysis(
            analysis_id=analysis_id,
            file_name=file_name,
            pathogen=result["pathogen"],
            record_count=result["sequence_metrics"]["recordCount"],
            top_threat_probability=m1_summary["max_probability"],
            top_threat_prediction=m1_summary["top_prediction"],
            top_organ=m2["top_organ"],
            embedding_mode=result["embedding_mode"],
            payload=result,
        )
    except Exception as exc:
        logger.warning("Could not persist analysis to SQLite: %s", exc)

    return result


@app.post("/api/predict")
async def predict_multipart(
    file: UploadFile = File(...),
    threshold: float = Form(default=DEFAULT_THREAT_THRESHOLD),
) -> Dict[str, Any]:
    """Multipart FASTA upload endpoint (runs Model 1 -> Model 2 sequentially).
    Compatible with frontend `runTrainedModelInference` AND returns full dual-model output.
    """
    filename = file.filename or "uploaded.fasta"
    if not filename.lower().endswith((".fasta", ".fa", ".fna", ".faa", ".txt")):
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Please upload a .fasta or .fa file.",
        )
    raw_bytes = await file.read()
    try:
        fasta_text = raw_bytes.decode("utf-8")
    except UnicodeDecodeError:
        fasta_text = raw_bytes.decode("latin-1", errors="replace")

    return _execute_and_persist(fasta_text=fasta_text, file_name=filename, threshold=threshold)


@app.post("/api/analyze-fasta")
def analyze_fasta_json(req: FastaJsonRequest) -> Dict[str, Any]:
    """JSON FASTA analysis endpoint running Model 1 -> Model 2 sequentially."""
    return _execute_and_persist(
        fasta_text=req.fasta_text,
        file_name=req.file_name,
        threshold=req.threshold,
    )


# -------------------- Direct Raw Model Endpoints --------------------
@app.post("/api/predict-mutation")
def predict_mutation_direct(req: DirectMutationFeaturesRequest) -> Dict[str, Any]:
    """Direct tabular scoring endpoint for Model 1 (med02_ensemble.joblib)."""
    engine = get_ml_engine()
    feats = req.model_dump(exclude={"threshold"})
    if feats["viability_x_escape"] is None:
        feats["viability_x_escape"] = round(feats["viability"] * feats["evescape_proxy"], 6)
    try:
        return engine.predict_med02_features(feats, threshold=req.threshold)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/predict-tropism")
def predict_tropism_direct(req: DirectTropismEmbeddingRequest) -> Dict[str, Any]:
    """Direct 1280-dim embedding scoring endpoint for Model 2 (tropical.joblib)."""
    engine = get_ml_engine()
    try:
        arr = np.asarray(req.embedding, dtype=np.float64)
        return engine.predict_tropism_embedding(arr)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


# -------------------- Evaluation & PDF Report --------------------
@app.get("/api/evaluation")
def get_evaluation() -> Dict[str, Any]:
    engine = get_ml_engine()
    return {
        "med02_report": MED02_EVALUATION_REPORT,
        "live_model_metadata": engine.get_models_info(),
    }


@app.get("/api/evaluation/report.pdf")
def download_pdf_report(analysis_id: Optional[str] = Query(default=None)) -> Response:
    analysis_payload = None
    if analysis_id:
        record = get_analysis(analysis_id)
        if record:
            analysis_payload = record["payload"]
    pdf_bytes = generate_complete_pdf_report(analysis=analysis_payload)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="PathoPredict_Complete_Analysis_Report.pdf"'},
    )


# -------------------- Infection Spread Simulation --------------------
@app.post("/api/simulate")
def simulate_infection(req: SimulationRequest) -> Dict[str, Any]:
    params = req.model_dump(exclude={"organ_weights"})
    return run_ode_simulation(params=params, organ_weights=req.organ_weights)


# -------------------- Persistence / Analysis History --------------------
@app.get("/api/history")
def history_list(limit: int = Query(default=25, ge=1, le=100)) -> Dict[str, Any]:
    return {"analyses": list_analyses(limit=limit)}


@app.get("/api/history/{analysis_id}")
def history_detail(analysis_id: str) -> Dict[str, Any]:
    rec = get_analysis(analysis_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    return rec


@app.delete("/api/history/{analysis_id}")
def history_delete(analysis_id: str) -> Dict[str, Any]:
    ok = delete_analysis(analysis_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    return {"deleted": True, "id": analysis_id}


# -------------------- Optional Production SPA Serving --------------------
if FRONTEND_DIST.exists() and (FRONTEND_DIST / "index.html").exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")
    models_static = FRONTEND_DIST / "models"
    if models_static.exists():
        app.mount("/models", StaticFiles(directory=str(models_static)), name="models")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.exists() and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_DIST / "index.html"))

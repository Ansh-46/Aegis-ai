"""
URL Checker Route
POST /api/check-url
Body: { "url": "https://example.com" }
Returns: { label, score, explanation, features, vt_intel }
"""
import os
import sys
import numpy as np
import joblib

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))))

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.db.database import get_db
from backend.db.models import ScanEventDB
from backend.api.websocket_manager import manager
from backend.api.virustotal import query_virustotal

from backend.feature_extractors.url_features import (
    extract_url_features,
    features_to_vector,
    generate_explanation,
)

router = APIRouter()

# ─── Load Model (once at startup) ────────────────────────────────────────────
MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "models", "url_model.joblib")
try:
    _model = joblib.load(MODEL_PATH)
except FileNotFoundError:
    _model = None
    print("⚠️  URL model not found. Run backend/train/train_url_model.py first.")


# ─── Request / Response Schemas ──────────────────────────────────────────────
class URLRequest(BaseModel):
    url: str


class URLResponse(BaseModel):
    url: str
    label: str           # "Safe" | "Suspicious" | "Malicious"
    score: int           # 0–100 threat score
    explanation: list[str]
    features: dict
    vt_intel: dict       # VirusTotal OSINT data (or fallback if unavailable)


# ─── Endpoint ────────────────────────────────────────────────────────────────
@router.post("/check-url", response_model=URLResponse)
def check_url(req: URLRequest, db: Session = Depends(get_db)):
    url = req.url.strip()
    if not url:
        raise HTTPException(status_code=400, detail="URL cannot be empty")

    if _model is None:
        raise HTTPException(status_code=503, detail="URL model not loaded. Train it first.")

    # Extract features
    features = extract_url_features(url)
    vector = np.array([features_to_vector(features)])

    # Predict (0=Safe, 1=Suspicious, 2=Malicious)
    prediction = int(_model.predict(vector)[0])
    proba = _model.predict_proba(vector)[0]

    label_map = {0: "Safe", 1: "Suspicious", 2: "Malicious"}
    label = label_map[prediction]

    # Threat score: weighted combination
    # Safe→low score, Suspicious→mid, Malicious→high
    if prediction == 0:
        score = int(proba[2] * 40 + proba[1] * 20)           # 0–40
    elif prediction == 1:
        score = int(40 + proba[1] * 30 + proba[2] * 10)      # 40–70
    else:
        score = int(70 + proba[2] * 30)                       # 70–100

    score = max(0, min(100, score))

    explanation = generate_explanation(features, label)

    # VirusTotal OSINT (runs in parallel mindset but synchronous here)
    vt_intel = query_virustotal(url)

    # Save to database
    db_event = ScanEventDB(
        scan_type="URL",
        target=url,
        label=label,
        score=score,
        details={"explanation": explanation, "features": features, "vt_intel": vt_intel}
    )
    db.add(db_event)
    db.commit()

    manager.broadcast_sync({
        "type": "URL",
        "target": url,
        "label": label,
        "score": score
    })

    return URLResponse(
        url=url,
        label=label,
        score=score,
        explanation=explanation,
        features=features,
        vt_intel=vt_intel,
    )

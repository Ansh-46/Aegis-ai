"""
Email Classifier Route
POST /api/check-email
Body: { "text": "<raw email content>" }
Returns: { label, score, explanation }
"""
import os
import sys
import joblib
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))))

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.db.database import get_db
from backend.db.models import ScanEventDB
from backend.api.websocket_manager import manager

from backend.feature_extractors.email_features import (
    clean_email_text,
    generate_email_explanation,
)

router = APIRouter()

# ─── Load Model ───────────────────────────────────────────────────────────────
MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "models", "email_model.joblib")
try:
    _pipeline = joblib.load(MODEL_PATH)
except FileNotFoundError:
    _pipeline = None
    print("⚠️  Email model not found. Run backend/train/train_email_model.py first.")


# ─── Schemas ──────────────────────────────────────────────────────────────────
class EmailRequest(BaseModel):
    text: str


class EmailResponse(BaseModel):
    label: str           # "Safe" | "Phishing"
    score: int           # 0–100 threat score
    explanation: list[str]
    word_count: int


# ─── Endpoint ─────────────────────────────────────────────────────────────────
@router.post("/check-email", response_model=EmailResponse)
def check_email(req: EmailRequest, db: Session = Depends(get_db)):
    text = req.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Email text cannot be empty")
    if len(text) < 5:
        raise HTTPException(status_code=400, detail="Email text too short to analyze")

    if _pipeline is None:
        raise HTTPException(status_code=503, detail="Email model not loaded. Train it first.")

    cleaned = clean_email_text(text)
    proba = _pipeline.predict_proba([cleaned])[0]   # [safe_prob, phishing_prob]
    prediction = int(_pipeline.predict([cleaned])[0])

    label = "Phishing" if prediction == 1 else "Safe"

    # Threat score
    phishing_prob = float(proba[1])
    if label == "Phishing":
        score = int(55 + phishing_prob * 45)
    else:
        score = int(phishing_prob * 45)
    score = max(0, min(100, score))

    explanation = generate_email_explanation(text, label, phishing_prob)
    word_count = len(text.split())

    # Save to database
    db_event = ScanEventDB(
        scan_type="Email",
        target=text[:100] + "..." if len(text) > 100 else text,
        label=label,
        score=score,
        details={"explanation": explanation, "word_count": word_count}
    )
    db.add(db_event)
    db.commit()

    manager.broadcast_sync({
        "type": "Email",
        "target": text[:50] + "..." if len(text) > 50 else text,
        "label": label,
        "score": score
    })

    return EmailResponse(
        label=label,
        score=score,
        explanation=explanation,
        word_count=word_count,
    )

"""
Behavior Anomaly Detection Route
POST /api/check-behavior
Body: { login_hour, session_duration_min, failed_attempts, requests_per_min,
        download_mb, unique_ips, typing_speed_wpm, mouse_movement_score,
        night_activity_ratio, country_change }
Returns: { anomaly, score, risk_level, explanation }
"""
import os
import sys
import numpy as np
import joblib

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))))

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from backend.db.database import get_db
from backend.db.models import ScanEventDB
from backend.api.websocket_manager import manager

router = APIRouter()

# ─── Load Model ───────────────────────────────────────────────────────────────
MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "models", "behavior_model.joblib")
try:
    _pipeline = joblib.load(MODEL_PATH)
except FileNotFoundError:
    _pipeline = None
    print("⚠️  Behavior model not found. Run backend/train/train_behavior_model.py first.")


# ─── Schemas ──────────────────────────────────────────────────────────────────
class BehaviorRequest(BaseModel):
    login_hour: int = Field(..., ge=0, le=23, description="Hour of login (0-23)")
    session_duration_min: float = Field(..., ge=0, description="Session length in minutes")
    failed_attempts: int = Field(..., ge=0, description="Failed login attempts")
    requests_per_min: float = Field(..., ge=0, description="API/page requests per minute")
    download_mb: float = Field(..., ge=0, description="Data downloaded in MB")
    unique_ips: int = Field(..., ge=1, description="Number of unique IPs used")
    typing_speed_wpm: float = Field(..., ge=0, description="Typing speed in words per minute")
    mouse_movement_score: float = Field(..., ge=0, le=100, description="Mouse naturalness score (0-100)")
    night_activity_ratio: float = Field(..., ge=0, le=1, description="Fraction of activity at night (0-1)")
    country_change: int = Field(..., ge=0, le=1, description="Detected country change (0=No, 1=Yes)")


class BehaviorResponse(BaseModel):
    anomaly: bool
    risk_level: str         # "Normal" | "Suspicious" | "Critical"
    score: int              # 0–100 anomaly score
    explanation: list[str]
    flags: list[str]


# ─── Explanation Generator ────────────────────────────────────────────────────
def generate_behavior_explanation(req: BehaviorRequest, anomaly: bool) -> tuple[list[str], list[str]]:
    explanations = []
    flags = []

    # Login hour analysis
    if req.login_hour in [0, 1, 2, 3, 4, 22, 23]:
        flags.append("off-hours-login")
        explanations.append(f"Login at {req.login_hour:02d}:00 — unusual off-hours access (2 AM–5 AM range)")

    # Failed attempts
    if req.failed_attempts >= 5:
        flags.append("brute-force")
        explanations.append(f"{req.failed_attempts} failed login attempts — potential brute force or credential stuffing attack")
    elif req.failed_attempts >= 3:
        flags.append("repeated-failures")
        explanations.append(f"{req.failed_attempts} failed attempts — elevated authentication failure rate")

    # Request rate
    if req.requests_per_min > 60:
        flags.append("bot-traffic")
        explanations.append(f"{req.requests_per_min:.0f} requests/min — far exceeds human interaction speed, likely automated")
    elif req.requests_per_min > 30:
        flags.append("high-request-rate")
        explanations.append(f"{req.requests_per_min:.0f} requests/min — unusually high for normal browsing")

    # Data download
    if req.download_mb > 500:
        flags.append("data-exfiltration")
        explanations.append(f"{req.download_mb:.0f} MB downloaded — potential data exfiltration attempt")
    elif req.download_mb > 200:
        flags.append("large-download")
        explanations.append(f"{req.download_mb:.0f} MB downloaded — significantly above normal usage")

    # Multiple IPs
    if req.unique_ips >= 4:
        flags.append("ip-hopping")
        explanations.append(f"Activity from {req.unique_ips} unique IPs — suggests VPN rotation or botnet behavior")
    elif req.unique_ips >= 2:
        flags.append("multi-ip")
        explanations.append(f"Access from {req.unique_ips} distinct IPs — could indicate shared credentials or proxy usage")

    # Typing speed (superhuman)
    if req.typing_speed_wpm > 150:
        flags.append("automated-input")
        explanations.append(f"Typing speed {req.typing_speed_wpm:.0f} WPM — exceeds human capability, likely bot automation")
    elif req.typing_speed_wpm > 100:
        flags.append("fast-typing")
        explanations.append(f"Typing speed {req.typing_speed_wpm:.0f} WPM — above normal human range")

    # Robotic mouse movement
    if req.mouse_movement_score < 20:
        flags.append("robotic-mouse")
        explanations.append(f"Mouse movement score {req.mouse_movement_score:.0f}/100 — movement pattern is robotic, not human-like")
    elif req.mouse_movement_score < 40:
        flags.append("unnatural-mouse")
        explanations.append(f"Mouse movement score {req.mouse_movement_score:.0f}/100 — movement appears automated")

    # Country change
    if req.country_change:
        flags.append("geo-anomaly")
        explanations.append("Sudden country change detected — impossible travel or VPN/proxy use suspected")

    # Night activity
    if req.night_activity_ratio > 0.7:
        flags.append("night-heavy")
        explanations.append(f"{int(req.night_activity_ratio*100)}% activity during night hours — highly atypical user pattern")

    # Long session
    if req.session_duration_min > 480:
        flags.append("marathon-session")
        explanations.append(f"Session lasted {req.session_duration_min:.0f} minutes — abnormally long session duration")

    if not anomaly and not explanations:
        explanations.append("All behavioral metrics are within normal ranges for this user")
        explanations.append("Login time, typing pattern, and request rate match typical user behavior")
        explanations.append("No geo-anomalies, unusual download volumes, or suspicious access patterns detected")

    return explanations, flags


# ─── Endpoint ─────────────────────────────────────────────────────────────────
@router.post("/check-behavior", response_model=BehaviorResponse)
def check_behavior(req: BehaviorRequest, db: Session = Depends(get_db)):
    if _pipeline is None:
        raise HTTPException(status_code=503, detail="Behavior model not loaded. Train it first.")

    # Build feature vector (must match training order)
    vector = np.array([[
        req.login_hour,
        req.session_duration_min,
        req.failed_attempts,
        req.requests_per_min,
        req.download_mb,
        req.unique_ips,
        req.typing_speed_wpm,
        req.mouse_movement_score,
        req.night_activity_ratio,
        req.country_change,
    ]])

    # Isolation Forest: 1=normal, -1=anomaly
    prediction = int(_pipeline.predict(vector)[0])
    raw_score = float(_pipeline.decision_function(vector)[0])  # more negative = more anomalous

    # Convert to 0-100 anomaly score (higher = more suspicious)
    # decision_function typically ranges from ~-0.5 to +0.5
    normalized = max(0.0, min(1.0, (-raw_score + 0.1) / 0.6))
    score = int(normalized * 100)
    score = max(0, min(100, score))

    anomaly = prediction == -1

    # Force-flag obvious rule violations even if model disagrees
    if req.failed_attempts >= 10 or req.requests_per_min > 150 or req.download_mb > 1000:
        anomaly = True
        score = max(score, 80)

    # Risk level
    if score >= 70 or anomaly:
        risk_level = "Critical"
    elif score >= 40:
        risk_level = "Suspicious"
    else:
        risk_level = "Normal"

    explanations, flags = generate_behavior_explanation(req, anomaly)

    # Save to database
    db_event = ScanEventDB(
        scan_type="Behavior",
        target=f"Session with {req.failed_attempts} failed auth and {req.requests_per_min:.0f} req/min",
        label=risk_level,
        score=score,
        details={"explanation": explanations, "flags": flags, "anomaly": anomaly}
    )
    db.add(db_event)
    db.commit()

    manager.broadcast_sync({
        "type": "Behavior",
        "target": f"{req.failed_attempts} failed auth | {req.requests_per_min:.0f} req/min",
        "label": risk_level,
        "score": score
    })

    return BehaviorResponse(
        anomaly=anomaly,
        risk_level=risk_level,
        score=score,
        explanation=explanations,
        flags=flags,
    )

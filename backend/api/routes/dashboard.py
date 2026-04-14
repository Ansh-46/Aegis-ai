"""
Dashboard Stats Route
GET /api/dashboard/stats
Returns aggregated stats and recent scan history from the database.
"""
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.db.database import get_db
from backend.db.models import ScanEventDB

router = APIRouter()

# ─── Schemas ─────────────────────────────────────────────────────────────────
class ThreatStat(BaseModel):
    label: str
    count: int
    color: str

class ScanEvent(BaseModel):
    id: int
    type: str
    target: str
    label: str
    score: int
    timestamp: str

class DashboardStats(BaseModel):
    total_scans: int
    threats_blocked: int
    safe_count: int
    suspicious_count: int
    malicious_count: int
    threat_stats: list[ThreatStat]
    recent_scans: list[ScanEvent]
    daily_scan_data: list[dict]

# ─── Endpoint ─────────────────────────────────────────────────────────────────
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_scans = db.query(ScanEventDB).count()

    # Map labels to aggregate categories
    safe_labels = ["Safe", "Normal"]
    suspicious_labels = ["Suspicious"]
    malicious_labels = ["Malicious", "Phishing", "Critical"]

    safe_count = db.query(ScanEventDB).filter(ScanEventDB.label.in_(safe_labels)).count()
    suspicious_count = db.query(ScanEventDB).filter(ScanEventDB.label.in_(suspicious_labels)).count()
    malicious_count = db.query(ScanEventDB).filter(ScanEventDB.label.in_(malicious_labels)).count()
    
    threats_blocked = suspicious_count + malicious_count

    # Recent scans (latest 10)
    db_recent_scans = db.query(ScanEventDB).order_by(ScanEventDB.timestamp.desc()).limit(10).all()
    recent_scans = [
        ScanEvent(
            id=s.id,
            type=s.scan_type,
            target=s.target,
            label=s.label,
            score=s.score,
            timestamp=s.timestamp.strftime("%Y-%m-%d %H:%M")
        ) for s in db_recent_scans
    ]

    # Daily data for the last 7 days
    daily_data = []
    now = datetime.utcnow()
    for i in range(6, -1, -1):
        day = now - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        
        day_safe = db.query(ScanEventDB).filter(
            ScanEventDB.timestamp >= day_start,
            ScanEventDB.timestamp < day_end,
            ScanEventDB.label.in_(safe_labels)
        ).count()
        day_suspicious = db.query(ScanEventDB).filter(
            ScanEventDB.timestamp >= day_start,
            ScanEventDB.timestamp < day_end,
            ScanEventDB.label.in_(suspicious_labels)
        ).count()
        day_malicious = db.query(ScanEventDB).filter(
            ScanEventDB.timestamp >= day_start,
            ScanEventDB.timestamp < day_end,
            ScanEventDB.label.in_(malicious_labels)
        ).count()

        daily_data.append({
            "date": day_start.strftime("%b %d"),
            "safe": day_safe,
            "suspicious": day_suspicious,
            "malicious": day_malicious,
        })

    return DashboardStats(
        total_scans=total_scans,
        threats_blocked=threats_blocked,
        safe_count=safe_count,
        suspicious_count=suspicious_count,
        malicious_count=malicious_count,
        threat_stats=[
            ThreatStat(label="Safe",       count=safe_count,       color="#39ff14"),
            ThreatStat(label="Suspicious", count=suspicious_count, color="#ffaa00"),
            ThreatStat(label="Malicious",  count=malicious_count,  color="#ff2d55"),
        ],
        recent_scans=recent_scans,
        daily_scan_data=daily_data,
    )

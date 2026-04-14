"""
Scan History Route — Aegis AI Backend
GET /api/history
  Query params:
    page      (int, default 1)
    per_page  (int, default 20, max 100)
    scan_type (str: URL | Email | Behavior | "")
    label     (str: Safe | Suspicious | Malicious | "")
    search    (str: search in target field)
    date_from (str: YYYY-MM-DD)
    date_to   (str: YYYY-MM-DD)

DELETE /api/history/{id}  → delete a single scan record
"""
from datetime import datetime
from fastapi import APIRouter, Depends, Query, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import or_

from backend.db.database import get_db
from backend.db.models import ScanEventDB

router = APIRouter()


# ─── Schemas ──────────────────────────────────────────────────────────────────
class ScanRecord(BaseModel):
    id: int
    scan_type: str
    target: str
    label: str
    score: int
    timestamp: str
    details: dict | None = None


class HistoryResponse(BaseModel):
    total: int
    page: int
    per_page: int
    pages: int
    items: list[ScanRecord]


# ─── Endpoints ────────────────────────────────────────────────────────────────
@router.get("/history", response_model=HistoryResponse)
def get_history(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    scan_type: str = Query(""),
    label: str = Query(""),
    search: str = Query(""),
    date_from: str = Query(""),
    date_to: str = Query(""),
):
    q = db.query(ScanEventDB)

    # Filters
    if scan_type:
        q = q.filter(ScanEventDB.scan_type == scan_type)

    if label:
        # Group label filters
        if label == "Malicious":
            q = q.filter(ScanEventDB.label.in_(["Malicious", "Phishing", "Critical"]))
        elif label == "Safe":
            q = q.filter(ScanEventDB.label.in_(["Safe", "Normal"]))
        else:
            q = q.filter(ScanEventDB.label == label)

    if search:
        q = q.filter(ScanEventDB.target.ilike(f"%{search}%"))

    if date_from:
        try:
            dt = datetime.strptime(date_from, "%Y-%m-%d")
            q = q.filter(ScanEventDB.timestamp >= dt)
        except ValueError:
            pass

    if date_to:
        try:
            dt = datetime.strptime(date_to, "%Y-%m-%d")
            dt = dt.replace(hour=23, minute=59, second=59)
            q = q.filter(ScanEventDB.timestamp <= dt)
        except ValueError:
            pass

    total = q.count()
    pages = max(1, (total + per_page - 1) // per_page)
    offset = (page - 1) * per_page

    items_db = q.order_by(ScanEventDB.timestamp.desc()).offset(offset).limit(per_page).all()

    items = [
        ScanRecord(
            id=s.id,
            scan_type=s.scan_type,
            target=s.target,
            label=s.label,
            score=s.score,
            timestamp=s.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
            details=s.details,
        )
        for s in items_db
    ]

    return HistoryResponse(
        total=total,
        page=page,
        per_page=per_page,
        pages=pages,
        items=items,
    )


@router.delete("/history/{record_id}")
def delete_scan(record_id: int, db: Session = Depends(get_db)):
    record = db.query(ScanEventDB).filter(ScanEventDB.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    return {"deleted": True, "id": record_id}

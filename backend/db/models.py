from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, JSON
from .database import Base

class ScanEventDB(Base):
    __tablename__ = "scan_events"

    id = Column(Integer, primary_key=True, index=True)
    scan_type = Column(String, index=True)  # "URL", "Email", "Behavior"
    target = Column(String)                 # The URL, subject, or description
    label = Column(String)                  # "Safe", "Suspicious", "Malicious", etc.
    score = Column(Integer)                 # Threat score 0-100
    details = Column(JSON, nullable=True)   # Additional metadata (features, explanations)
    timestamp = Column(DateTime, default=datetime.utcnow)

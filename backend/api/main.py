"""
FastAPI Main Application — Aegis AI Backend
Starts the server and registers all route modules.
Run: uvicorn backend.api.main:app --reload --port 8000
"""
import os
import sys

# Allow imports from project root
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from backend.api.routes import url_checker, email_classifier, behavior, dashboard, auth, scan_history
from backend.db.database import engine
from backend.db import models
from backend.api.websocket_manager import manager

# Create database tables
models.Base.metadata.create_all(bind=engine)

# ─── App Init ────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Aegis AI — Cybersecurity Intelligence API",
    description="AI-powered threat detection: phishing URLs, scam emails, and user behavior anomalies.",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ─── CORS ────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],        # In production, restrict to your frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ─────────────────────────────────────────────────────────────────
app.include_router(url_checker.router,       prefix="/api", tags=["URL Checker"])
app.include_router(email_classifier.router,  prefix="/api", tags=["Email Classifier"])
app.include_router(behavior.router,          prefix="/api", tags=["Behavior Monitor"])
app.include_router(dashboard.router,         prefix="/api", tags=["Dashboard"])
app.include_router(auth.router,              prefix="/api", tags=["Auth"])
app.include_router(scan_history.router,      prefix="/api", tags=["Scan History"])


# ─── Health Check ────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
def root():
    return {
        "status": "online",
        "system": "Aegis AI — Cybersecurity Intelligence System",
        "version": "1.0.0",
        "endpoints": [
            "POST /api/check-url",
            "POST /api/check-email",
            "POST /api/check-behavior",
            "GET  /api/dashboard/stats",
            "GET  /api/history",
            "POST /api/auth/login",
            "GET  /api/auth/verify",
            "WS   /api/ws/alerts",
        ]
    }

@app.websocket("/api/ws/alerts")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

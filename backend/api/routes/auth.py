"""
Auth Routes — Aegis AI Backend
POST /api/auth/login      → returns JWT access token
GET  /api/auth/verify     → verifies a token (used by frontend)

Admin credentials are stored in environment variables:
  AEGIS_ADMIN_USER  (default: admin)
  AEGIS_ADMIN_PASS  (default: aegis2025)
  AEGIS_SECRET_KEY  (default: change-me-in-production)
"""
import os
from datetime import datetime, timedelta
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
import jwt

router = APIRouter()
security = HTTPBearer(auto_error=False)

# ─── Config ───────────────────────────────────────────────────────────────────
SECRET_KEY  = os.getenv("AEGIS_SECRET_KEY", "aegis-super-secret-jwt-key-2025")
ALGORITHM   = "HS256"
TOKEN_EXP_H = 8  # hours

ADMIN_USER = os.getenv("AEGIS_ADMIN_USER", "admin")
ADMIN_PASS = os.getenv("AEGIS_ADMIN_PASS", "aegis2025")


# ─── Schemas ──────────────────────────────────────────────────────────────────
class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int          # seconds
    username: str


class VerifyResponse(BaseModel):
    valid: bool
    username: str | None = None


# ─── Helpers ──────────────────────────────────────────────────────────────────
def _create_token(username: str) -> str:
    payload = {
        "sub": username,
        "exp": datetime.utcnow() + timedelta(hours=TOKEN_EXP_H),
        "iat": datetime.utcnow(),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def _decode_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


# ─── Dependency: require valid JWT ────────────────────────────────────────────
def require_auth(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if credentials is None:
        raise HTTPException(status_code=401, detail="Authentication required")
    payload = _decode_token(credentials.credentials)
    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return payload["sub"]


# ─── Endpoints ────────────────────────────────────────────────────────────────
@router.post("/auth/login", response_model=TokenResponse)
def login(req: LoginRequest):
    if req.username != ADMIN_USER or req.password != ADMIN_PASS:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = _create_token(req.username)
    return TokenResponse(
        access_token=token,
        expires_in=TOKEN_EXP_H * 3600,
        username=req.username,
    )


@router.get("/auth/verify", response_model=VerifyResponse)
def verify(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if credentials is None:
        return VerifyResponse(valid=False)
    payload = _decode_token(credentials.credentials)
    if payload is None:
        return VerifyResponse(valid=False)
    return VerifyResponse(valid=True, username=payload["sub"])

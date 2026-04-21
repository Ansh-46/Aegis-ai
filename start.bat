@echo off
echo ============================================================
echo  AEGIS AI — Cybersecurity Intelligence System v2.0.0
echo ============================================================
echo.

REM ── Verify we are in project root ───────────────────────────
if not exist "backend\api\main.py" (
    echo [ERROR] Run this script from the project root directory.
    echo         e.g.  cd E:\aegis  ^&^&  start.bat
    pause
    exit /b 1
)

echo [1/2] Starting Backend API Server (FastAPI + Uvicorn)...
start "Aegis Backend" cmd /k "uvicorn backend.api.main:app --reload --port 8000"

echo       Waiting 4 seconds for backend to initialise...
timeout /t 4 /nobreak > NUL

echo [2/2] Starting Frontend Dev Server (React + Vite)...
start "Aegis Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ============================================================
echo  Both servers are starting:
echo    Frontend  →  http://localhost:5173
echo    Backend   →  http://localhost:8000/docs
echo  Login with:  admin / aegis2025
echo ============================================================
pause

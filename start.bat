@echo off
echo Starting Aegis AI Security System...

echo Starting Backend API Server...
start "Aegis Backend" cmd /c "cd backend && uvicorn api.main:app --reload --port 8000"

echo Waiting 3 seconds for backend to initialize...
timeout /t 3 /nobreak > NUL

echo Starting Frontend Dev Server...
start "Aegis Frontend" cmd /c "cd frontend && npm run dev"

echo Both servers started! 
echo Frontend running at http://localhost:5173
echo Backend API running at http://localhost:8000/docs
pause

@echo off
title EduPulse AI Launcher
echo Starting EduPulse AI Backend (port 8000)...
start "EduPulse Backend" cmd /k "cd /d "%~dp0backend" && .venv\Scripts\uvicorn.exe main:app --reload --host 127.0.0.1 --port 8000"

echo Starting EduPulse AI Frontend (port 5173)...
start "EduPulse Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

timeout /t 4 /nobreak >nul
start http://localhost:5173
echo EduPulse AI is launching in your browser at http://localhost:5173

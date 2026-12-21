@echo off
echo Starting Feature Flag System...
echo.
echo Starting Backend on http://localhost:8000
start "BACKEND - Feature Flags" cmd /k "cd /d C:\Users\theja\web-utility-featureflags\backend && C:\Python313\python.exe -m uvicorn app.main:app --reload --port 8000"

timeout /t 3 /nobreak > nul

echo Starting Frontend on http://localhost:3000
start "FRONTEND - Feature Flags" cmd /k "cd /d C:\Users\theja\web-utility-featureflags\frontend && npm run dev"

echo.
echo Both servers starting...
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:3000
echo.
echo Default login: admin / admin123
pause

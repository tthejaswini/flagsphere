@echo off
cd /d C:\Users\theja\web-utility-featureflags\backend
C:\Python313\python.exe -m uvicorn app.main:app --reload --port 8000
pause

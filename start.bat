@echo off
echo Launching TrustGuard Clinical Triage System...
python run.py
if %errorlevel% neq 0 (
  echo TrustGuard launcher exited with error %errorlevel%.
  pause
)

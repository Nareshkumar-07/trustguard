#!/usr/bin/env bash
set -euo pipefail
echo "Launching TrustGuard Clinical Triage System..."
python3 run.py || python run.py

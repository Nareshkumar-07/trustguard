"""Application configuration for TrustGuard backend."""

from __future__ import annotations

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH = Path(os.getenv("TRUSTGUARD_DB_PATH", str(DATA_DIR / "trustguard.db")))
KB_PATH = BASE_DIR / "knowledge_base" / "kb_data.json"

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_MODEL = os.getenv("TRUSTGUARD_OPENAI_MODEL", "gpt-4o-mini")
MOCK_MODE = not bool(OPENAI_API_KEY)

MANDATORY_DISCLAIMER = (
    "TrustGuard provides decision support only. "
    "A qualified clinician must review all recommendations before any clinical action."
)

CONFIDENCE_REVIEW_THRESHOLD = 70.0

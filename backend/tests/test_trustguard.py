"""End-to-end backend tests for TrustGuard multi-agent safety gates, APIs, and evaluation."""

from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


@pytest.fixture(scope="module")
def client(tmp_path_factory):
    db_file = tmp_path_factory.mktemp("db") / "test_trustguard.db"
    os.environ["TRUSTGUARD_DB_PATH"] = str(db_file)

    from main import app
    with TestClient(app) as c:
        yield c


def test_health_and_seeded_cases(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["knowledge_base_count"] >= 20

    cases = client.get("/api/triage/cases").json()
    assert len(cases) >= 10
    review_required = [c for c in cases if c["requires_human_review"]]
    assert len(review_required) >= 4


def test_hardcoded_safety_rules_and_hallucination_gate(client: TestClient):
    # Infant <3m with fever -> Immediate + human review
    resp = client.post(
        "/api/triage/submit",
        json={
            "patient_name": "Baby Test",
            "chief_complaint": "2-month-old infant with fever",
            "symptoms": ["fever"],
            "duration": "3 hours",
            "age": 0,
            "age_months": 2,
            "sex": "Female",
            "vitals": {"temperature_c": 38.4},
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["urgency_level"] == "Immediate"
    assert body["requires_human_review"] is True
    assert "TrustGuard provides decision support only" in body["explanation"]["disclaimer"]

    # Low confidence / missing info -> NEEDS_HUMAN_REVIEW
    resp2 = client.post(
        "/api/triage/submit",
        json={
            "patient_name": "Incomplete Case",
            "chief_complaint": "Feeling dizzy and unsure",
            "symptoms": ["dizziness"],
        },
    )
    assert resp2.status_code == 200
    b2 = resp2.json()
    assert b2["confidence_score"] < 70.0
    assert b2["safety_status"] in ("NEEDS_HUMAN_REVIEW", "BLOCKED_UNSAFE")
    assert b2["requires_human_review"] is True


def test_safety_verifier_blocks_hallucinated_citation():
    from agents.safety_verifier_agent import run_safety_verifier_agent

    res = run_safety_verifier_agent(
        structured_intake={
            "normalized_symptoms": ["mild cough"],
            "missing_critical_info": [],
            "combined_clinical_text": "mild cough",
        },
        evidence=[{"doc_id": "FAKE-999", "title": "Invented Guideline", "passage": "none", "relevance_score": 0.9}],
        risk_output={
            "urgency_level": "Routine",
            "risk_score": 20.0,
            "confidence_score": 88.0,
            "red_flags": [],
            "recommended_next_steps": ["Monitor symptoms at home."],
            "concerning_conditions": ["Viral URI"],
            "rationale": ["Mild symptoms"],
        },
    )
    assert res.safety_status == "BLOCKED_UNSAFE"


def test_clinician_review_and_audit_export(client: TestClient):
    login_res = client.post("/api/auth/login", json={"username": "clinician.demo", "password": "Clinician123!"})
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Mandatory comment check when modifying
    bad_review = client.post(
        "/api/clinician/cases/TG-DEMO-003/review",
        headers=headers,
        json={"action": "modified", "final_urgency": "Urgent", "clinical_notes": ""},
    )
    assert bad_review.status_code == 422

    # Approve with comment
    ok_review = client.post(
        "/api/clinician/cases/TG-DEMO-003/review",
        headers=headers,
        json={"action": "approved", "final_urgency": "Immediate", "clinical_notes": "Confirmed ED activation."},
    )
    assert ok_review.status_code == 200

    # PDF export & Audit export
    pdf_res = client.get("/api/triage/cases/TG-DEMO-003/pdf")
    assert pdf_res.status_code == 200
    assert pdf_res.content.startswith(b"%PDF")

    csv_res = client.get("/api/audit/export/csv")
    assert csv_res.status_code == 200
    assert "event_id,timestamp,case_id" in csv_res.text


def test_evaluation_benchmark(client: TestClient):
    res = client.get("/api/evaluation/benchmark")
    assert res.status_code == 200
    data = res.json()
    assert data["total_test_cases"] >= 30
    assert data["trustguard"]["triage_accuracy_pct"] > data["baseline"]["triage_accuracy_pct"]
    assert data["trustguard"]["red_flag_recall_pct"] == 100.0
    assert data["trustguard"]["hallucination_rate_pct"] == 0.0

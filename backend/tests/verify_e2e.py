"""Standalone end-to-end verification script for TrustGuard backend."""

from __future__ import annotations

import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

TEST_DB = BACKEND_DIR / "data" / "verify_e2e.db"
if TEST_DB.exists():
    TEST_DB.unlink()
os.environ["TRUSTGUARD_DB_PATH"] = str(TEST_DB)

from database.db import init_db  # noqa: E402
from database.seed import seed_database  # noqa: E402
from knowledge_base.vector_store import vector_store  # noqa: E402
from agents.safety_verifier_agent import run_safety_verifier_agent  # noqa: E402
from api import analytics, audit, auth, clinician, evaluation, knowledge, triage  # noqa: E402
from database.models import ClinicianActionRequest, IntakeRequest, LoginRequest, VitalSigns  # noqa: E402
from utils.security import UserPublic  # noqa: E402


def main() -> None:
    init_db()
    kb_count = vector_store.load()
    assert kb_count >= 20, f"Expected >= 20 KB docs, got {kb_count}"

    seed_stats = seed_database()
    print("1. Seeded:", seed_stats)
    cases = triage.list_cases()
    assert len(cases) >= 10
    review_req = [c for c in cases if c["requires_human_review"]]
    assert len(review_req) >= 4, f"Expected >=4 review cases, got {len(review_req)}"
    print(f"2. Seeded cases={len(cases)}, requiring_human_review={len(review_req)}")

    # Hard-coded infant < 3m fever rule
    r_infant = triage.submit_triage(
        IntakeRequest(
            patient_name="Baby Test",
            chief_complaint="2-month-old infant with fever",
            symptoms=["fever"],
            duration="3 hours",
            age=0,
            age_months=2,
            sex="Female",
            vitals=VitalSigns(temperature_c=38.4),
        ),
        user=None,
    )
    assert r_infant["urgency_level"] == "Immediate"
    assert r_infant["requires_human_review"] is True
    assert "TrustGuard provides decision support only" in r_infant["explanation"]["disclaimer"]
    print("3. Infant <3m fever rule PASSED:", r_infant["urgency_level"], r_infant["safety_status"])

    # Low-confidence incomplete intake -> NEEDS_HUMAN_REVIEW
    r_vague = triage.submit_triage(
        IntakeRequest(
            patient_name="Incomplete Case",
            chief_complaint="Feeling dizzy and unsure",
            symptoms=["dizziness"],
        ),
        user=None,
    )
    assert r_vague["confidence_score"] < 70.0
    assert r_vague["safety_status"] in ("NEEDS_HUMAN_REVIEW", "BLOCKED_UNSAFE")
    assert r_vague["requires_human_review"] is True
    print("4. Low-confidence gate PASSED:", r_vague["confidence_score"], r_vague["safety_status"])

    # Anti-hallucination citation gate
    r_halluc = run_safety_verifier_agent(
        structured_intake={"normalized_symptoms": ["mild cough"], "missing_critical_info": [], "combined_clinical_text": "mild cough"},
        evidence=[{"doc_id": "FAKE-999", "title": "Invented", "passage": "none", "relevance_score": 0.9}],
        risk_output={"urgency_level": "Routine", "risk_score": 20.0, "confidence_score": 88.0, "red_flags": [], "recommended_next_steps": ["Monitor at home."], "concerning_conditions": ["URI"], "rationale": ["Mild"]},
    )
    assert r_halluc.safety_status == "BLOCKED_UNSAFE"
    print("5. Anti-hallucination gate PASSED:", r_halluc.safety_status)

    # Auth & Clinician review workflow
    login_resp = auth.login(LoginRequest(username="clinician.demo", password="Clinician123!"))
    u = UserPublic(**login_resp["user"])
    rev_resp = clinician.submit_clinician_review(
        "TG-DEMO-003",
        ClinicianActionRequest(action="approved", final_urgency="Immediate", clinical_notes="Confirmed ED activation."),
        user=u,
    )
    assert rev_resp["status"] == "ok"
    print("6. Clinician review workflow PASSED:", rev_resp["audit_event_id"])

    # PDF & CSV export
    pdf_resp = triage.download_case_pdf("TG-DEMO-003")
    assert pdf_resp.body.startswith(b"%PDF")
    csv_resp = audit.export_audit_csv_endpoint()
    assert "event_id,timestamp,case_id" in csv_resp.body.decode("utf-8")
    print(f"7. PDF ({len(pdf_resp.body)} bytes) & CSV export PASSED")

    # Analytics & Knowledge search
    an = analytics.get_analytics_summary()
    assert an["total_cases"] >= 12
    kb_search = knowledge.list_knowledge_items(q="chest pain")
    assert kb_search["total"] >= 1
    print("8. Analytics & KB search PASSED")

    # 32-case Evaluation Benchmark
    bench = evaluation.get_benchmark()
    assert bench["total_test_cases"] >= 30
    assert bench["trustguard"]["triage_accuracy_pct"] > bench["baseline"]["triage_accuracy_pct"]
    assert bench["trustguard"]["red_flag_recall_pct"] == 100.0
    assert bench["trustguard"]["hallucination_rate_pct"] == 0.0
    print(
        f"9. Benchmark PASSED ({bench['total_test_cases']} cases): "
        f"Baseline Acc={bench['baseline']['triage_accuracy_pct']}% vs TrustGuard Acc={bench['trustguard']['triage_accuracy_pct']}% | "
        f"Recall={bench['trustguard']['red_flag_recall_pct']}% | Hallucination={bench['trustguard']['hallucination_rate_pct']}%"
    )

    # Cleanup temp test DB
    if TEST_DB.exists():
        TEST_DB.unlink()
    print("ALL VERIFICATION CHECKS PASSED!")


if __name__ == "__main__":
    main()

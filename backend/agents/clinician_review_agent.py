"""6. Clinician Review Agent: structures human-in-the-loop review tasks and feedback loop."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from agents.base import AgentExecutionResult
from database.db import db_session

CLINICIAN_REVIEW_SYSTEM_PROMPT = (
    "You are the TrustGuard Clinician Review Agent. Package high-risk, low-confidence, or "
    "safety-gated cases into a structured clinician review task highlighting red flags, "
    "retrieved evidence, safety verifier findings, and recommended review actions. "
    "Record clinician overrides into the feedback learning loop."
)


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def run_clinician_review_agent(
    case_id: str,
    structured_intake: dict[str, Any],
    risk_output: dict[str, Any],
    safety_output: dict[str, Any],
    evidence: list[dict[str, Any]],
) -> AgentExecutionResult:
    requires_review = bool(safety_output.get("requires_human_review", False))
    urgency = risk_output.get("urgency_level", "Routine")
    safety_status = safety_output.get("safety_status", "PASSED")
    red_flags = risk_output.get("red_flags", [])

    review_id = f"REV-{uuid.uuid4().hex[:8].upper()}"
    now = _utc_now()
    action = "pending" if requires_review else "approved"
    notes = (
        "Auto-routed for mandatory human clinician review."
        if requires_review
        else "Passed automated safety verification gates; available for optional clinician audit."
    )

    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO clinician_reviews (
                id, case_id, reviewer_username, reviewer_name, action,
                original_urgency, final_urgency, clinical_notes, requested_info,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                review_id,
                case_id,
                "unassigned" if requires_review else "auto_safety_gate",
                "Pending Clinician Queue" if requires_review else "Safety Gate (Verified)",
                action,
                urgency,
                urgency,
                notes,
                "",
                now,
                now,
            ),
        )

    highlights = []
    if red_flags:
        highlights.append(f"Red flags: {', '.join(red_flags)}")
    if safety_status in ("NEEDS_HUMAN_REVIEW", "BLOCKED_UNSAFE"):
        failed = [f["detail"] for f in safety_output.get("findings", []) if not f["passed"]]
        highlights.extend(failed)
    if not highlights:
        highlights.append("Standard decision-support verification completed without critical flags.")

    output_payload = {
        "review_id": review_id,
        "review_required": requires_review,
        "queue_status": action,
        "highlighted_findings": highlights,
        "ai_urgency": urgency,
        "safety_status": safety_status,
        "evidence_count": len(evidence),
        "patient_summary": f"{structured_intake.get('patient_name')} ({structured_intake.get('age_years', '?')}y, {structured_intake.get('sex')}) - {structured_intake.get('chief_complaint')}",
    }

    return AgentExecutionResult(
        agent_name="Clinician Review Agent",
        role="Human-in-the-Loop Escalation & Feedback Loop Manager",
        system_prompt=CLINICIAN_REVIEW_SYSTEM_PROMPT,
        input_payload={"case_id": case_id, "urgency": urgency, "safety_status": safety_status},
        output_payload=output_payload,
        tool_calls=[{"tool": "clinician_queue_dispatcher", "review_id": review_id, "requires_review": requires_review}],
        retrieved_evidence=evidence,
        confidence_score=risk_output.get("confidence_score"),
        safety_status=safety_status,
    )


def record_clinician_feedback(
    case_id: str,
    symptoms: list[str],
    ai_urgency: str,
    clinician_urgency: str,
    action: str,
    notes: str,
) -> None:
    """Persist clinician decision into the feedback learning table."""
    signature = ", ".join(sorted(s.lower() for s in symptoms))[:300]
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO feedback_learning (
                case_id, symptom_signature, ai_urgency, clinician_urgency, action, notes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (case_id, signature, ai_urgency, clinician_urgency, action, notes, _utc_now()),
        )

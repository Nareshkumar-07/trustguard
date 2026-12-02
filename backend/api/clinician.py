"""Clinician human-in-the-loop review queue, action workflow, and feedback loop API."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException

from agents.audit_agent import log_human_audit_event, query_audit_logs
from agents.clinician_review_agent import record_clinician_feedback
from agents.orchestrator import event_bus
from api.triage import _row_to_case
from database.db import db_session
from database.models import ClinicianActionRequest, UserPublic
from utils.security import require_roles

router = APIRouter(prefix="/api/clinician", tags=["Clinician Review"])


@router.get("/queue")
def get_review_queue(
    urgency: Optional[str] = None,
    safety_status: Optional[str] = None,
    min_risk: Optional[float] = None,
    action_filter: Optional[str] = None,
    date_from: Optional[str] = None,
) -> list[dict[str, Any]]:
    clauses: list[str] = []
    params: list[Any] = []
    if urgency:
        clauses.append("c.urgency_level = ?")
        params.append(urgency)
    if safety_status:
        clauses.append("c.safety_status = ?")
        params.append(safety_status)
    if min_risk is not None:
        clauses.append("c.risk_score >= ?")
        params.append(min_risk)
    if date_from:
        clauses.append("c.created_at >= ?")
        params.append(date_from)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"""
        SELECT c.*, r.id AS rev_id, r.action AS rev_action, r.reviewer_name,
               r.original_urgency, r.final_urgency, r.clinical_notes, r.requested_info, r.updated_at AS rev_updated_at
        FROM cases c
        LEFT JOIN clinician_reviews r ON c.id = r.case_id
        {where_sql}
        ORDER BY c.requires_human_review DESC, c.risk_score DESC, c.created_at DESC
    """
    with db_session() as conn:
        rows = conn.execute(sql, params).fetchall()

    results = []
    for row in rows:
        if action_filter and row["rev_action"] != action_filter:
            continue
        review_stub = (
            {
                "id": row["rev_id"],
                "action": row["rev_action"],
                "reviewer_name": row["reviewer_name"],
                "original_urgency": row["original_urgency"],
                "final_urgency": row["final_urgency"],
                "clinical_notes": row["clinical_notes"],
                "requested_info": row["requested_info"],
                "updated_at": row["rev_updated_at"],
            }
            if row["rev_id"]
            else None
        )
        item = _row_to_case(row, review_stub)
        item["agent_trace"] = query_audit_logs(case_id=row["id"], limit=30)[::-1]
        results.append(item)
    return results


@router.post("/cases/{case_id}/review")
def submit_clinician_review(
    case_id: str,
    payload: ClinicianActionRequest,
    user: UserPublic = Depends(require_roles("Clinician", "Nurse", "Administrator")),
) -> dict[str, Any]:
    with db_session() as conn:
        case_row = conn.execute("SELECT * FROM cases WHERE id = ?", (case_id,)).fetchone()
        if case_row is None:
            raise HTTPException(status_code=404, detail="Case not found")
        review_row = conn.execute("SELECT * FROM clinician_reviews WHERE case_id = ?", (case_id,)).fetchone()

    original_urgency = case_row["urgency_level"]
    final_urgency = payload.final_urgency or original_urgency

    # Mandatory comment enforcement when rejecting or changing AI recommendation
    if payload.action in ("rejected", "modified") and not payload.clinical_notes.strip():
        raise HTTPException(
            status_code=422,
            detail="A mandatory clinical comment is required when modifying or rejecting the AI recommendation.",
        )
    if payload.action == "more_info_requested" and not (payload.requested_info.strip() or payload.clinical_notes.strip()):
        raise HTTPException(
            status_code=422,
            detail="Please specify what additional clinical information is requested.",
        )

    now = datetime.now(timezone.utc).isoformat()
    new_case_status = {
        "approved": "clinician_approved",
        "modified": "clinician_modified",
        "rejected": "clinician_rejected",
        "more_info_requested": "more_info_requested",
        "resolved": "resolved",
    }[payload.action]

    with db_session() as conn:
        if review_row:
            conn.execute(
                """
                UPDATE clinician_reviews
                SET reviewer_username = ?, reviewer_name = ?, action = ?, final_urgency = ?,
                    clinical_notes = ?, requested_info = ?, updated_at = ?
                WHERE case_id = ?
                """,
                (
                    user.username,
                    user.full_name,
                    payload.action,
                    final_urgency,
                    payload.clinical_notes.strip(),
                    payload.requested_info.strip(),
                    now,
                    case_id,
                ),
            )
        conn.execute(
            """
            UPDATE cases
            SET status = ?, urgency_level = ?, updated_at = ?,
                requires_human_review = CASE WHEN ? IN ('approved', 'modified', 'resolved') THEN 0 ELSE requires_human_review END
            WHERE id = ?
            """,
            (new_case_status, final_urgency, now, payload.action, case_id),
        )

    structured = json.loads(case_row["intake_structured_json"])
    record_clinician_feedback(
        case_id=case_id,
        symptoms=structured.get("normalized_symptoms", []),
        ai_urgency=original_urgency,
        clinician_urgency=final_urgency,
        action=payload.action,
        notes=payload.clinical_notes.strip() or payload.requested_info.strip(),
    )

    event_id = log_human_audit_event(
        case_id=case_id,
        reviewer=user.full_name,
        action=payload.action,
        final_urgency=final_urgency,
        clinical_notes=payload.clinical_notes.strip(),
        requested_info=payload.requested_info.strip(),
    )

    event_bus.publish_sync(
        {
            "type": "clinician_review",
            "case_id": case_id,
            "action": payload.action,
            "final_urgency": final_urgency,
            "reviewer": user.full_name,
            "timestamp": now,
        }
    )

    return {
        "status": "ok",
        "case_id": case_id,
        "action": payload.action,
        "final_urgency": final_urgency,
        "audit_event_id": event_id,
        "updated_at": now,
    }


@router.get("/feedback-loop")
def get_feedback_learning_entries() -> list[dict[str, Any]]:
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM feedback_learning ORDER BY id DESC LIMIT 100").fetchall()
    return [dict(r) for r in rows]

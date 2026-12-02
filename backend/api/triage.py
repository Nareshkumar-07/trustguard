"""Patient & Nurse triage submission, case retrieval, live red-flag preview, and PDF export."""

from __future__ import annotations

import json
from typing import Any, Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import Response

from agents.audit_agent import query_audit_logs
from agents.intake_agent import SYMPTOM_PATTERNS, _extract_regex_items
from agents.orchestrator import run_triage_pipeline
from database.db import db_session
from database.models import IntakeRequest, UserPublic
from utils.pdf_export import generate_triage_pdf
from utils.security import get_optional_user

router = APIRouter(prefix="/api/triage", tags=["Triage"])

IMMEDIATE_PREVIEW_PATTERNS = {
    "chest pain",
    "shortness of breath",
    "facial droop",
    "arm weakness",
    "speech difficulty",
    "sudden severe headache",
    "blue lips / cyanosis",
    "seizure",
    "severe bleeding",
    "suicidal ideation",
    "fainting / syncope",
    "allergic swelling / throat tightness",
}


def _row_to_case(row: Any, review_row: Any = None) -> dict[str, Any]:
    return {
        "case_id": row["id"],
        "patient_name": row["patient_name"],
        "submitted_by": row["submitted_by"],
        "submitted_role": row["submitted_role"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
        "status": row["status"],
        "intake_raw": json.loads(row["intake_raw_json"]),
        "intake_structured": json.loads(row["intake_structured_json"]),
        "urgency_level": row["urgency_level"],
        "risk_score": row["risk_score"],
        "confidence_score": row["confidence_score"],
        "safety_status": row["safety_status"],
        "requires_human_review": bool(row["requires_human_review"]),
        "red_flags": json.loads(row["red_flags_json"]),
        "missing_info": json.loads(row["missing_info_json"]),
        "concerning_conditions": json.loads(row["concerning_conditions_json"]),
        "recommended_steps": json.loads(row["recommended_steps_json"]),
        "evidence": json.loads(row["evidence_json"]),
        "safety_findings": json.loads(row["safety_findings_json"]),
        "explanation": json.loads(row["explanation_json"]),
        "processing_time_ms": row["processing_time_ms"],
        "model_mode": row["model_mode"],
        "clinician_review": (
            {
                "review_id": review_row["id"],
                "action": review_row["action"],
                "reviewer_name": review_row["reviewer_name"],
                "original_urgency": review_row["original_urgency"],
                "final_urgency": review_row["final_urgency"],
                "clinical_notes": review_row["clinical_notes"],
                "requested_info": review_row["requested_info"],
                "updated_at": review_row["updated_at"],
            }
            if review_row
            else None
        ),
    }


@router.post("/live-check")
def live_red_flag_check(payload: dict[str, Any]) -> dict[str, Any]:
    """Instant non-persisted check while user types intake symptoms to surface emergency warnings early."""
    text = " ".join(
        [
            str(payload.get("chief_complaint", "")),
            " ".join(payload.get("symptoms", []) or []),
            str(payload.get("additional_notes", "")),
        ]
    )
    hits = _extract_regex_items(text, SYMPTOM_PATTERNS)
    emergency_hits = [h for h in hits if h in IMMEDIATE_PREVIEW_PATTERNS]
    age_months = payload.get("age_months")
    temp_c = (payload.get("vitals") or {}).get("temperature_c")
    if age_months is not None and int(age_months) < 3 and ("fever" in hits or (temp_c is not None and float(temp_c) >= 38.0)):
        emergency_hits.append("febrile infant under 3 months")
    return {
        "emergency_warning": len(emergency_hits) > 0,
        "detected_signals": emergency_hits,
        "message": (
            "Potential emergency red flags detected. If experiencing a life-threatening emergency, call 911 or seek immediate emergency care now."
            if emergency_hits
            else ""
        ),
    }


@router.post("/upload-report")
async def upload_report(file: UploadFile = File(...)) -> dict[str, str]:
    """Extract plain text from uploaded clinical note/report (.txt, .md, .csv, .json)."""
    raw_bytes = await file.read()
    if len(raw_bytes) > 2 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 2 MB limit.")
    try:
        text = raw_bytes.decode("utf-8", errors="replace")[:8000]
    except Exception:
        text = "[Binary attachment received - summary unavailable]"
    return {"filename": file.filename or "report.txt", "extracted_text": text}


@router.post("/submit")
def submit_triage(
    intake: IntakeRequest,
    user: Optional[UserPublic] = Depends(get_optional_user),
) -> dict[str, Any]:
    submitted_by = user.username if user else "guest_patient"
    submitted_role = user.role if user else "Patient"
    result = run_triage_pipeline(intake=intake, submitted_by=submitted_by, submitted_role=submitted_role, persist=True)
    return result


@router.get("/cases")
def list_cases(limit: int = 100) -> list[dict[str, Any]]:
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM cases ORDER BY created_at DESC LIMIT ?", (limit,)).fetchall()
        reviews = {
            r["case_id"]: r
            for r in conn.execute("SELECT * FROM clinician_reviews ORDER BY updated_at DESC").fetchall()
        }
    return [_row_to_case(r, reviews.get(r["id"])) for r in rows]


@router.get("/cases/{case_id}")
def get_case(case_id: str) -> dict[str, Any]:
    with db_session() as conn:
        row = conn.execute("SELECT * FROM cases WHERE id = ?", (case_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Case not found")
        review_row = conn.execute(
            "SELECT * FROM clinician_reviews WHERE case_id = ? ORDER BY updated_at DESC LIMIT 1",
            (case_id,),
        ).fetchone()
    case_dict = _row_to_case(row, review_row)
    case_dict["agent_trace"] = query_audit_logs(case_id=case_id, limit=50)[::-1]
    return case_dict


@router.get("/cases/{case_id}/pdf")
def download_case_pdf(case_id: str) -> Response:
    with db_session() as conn:
        row = conn.execute("SELECT * FROM cases WHERE id = ?", (case_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Case not found")
    case_dict = _row_to_case(row)
    pdf_bytes = generate_triage_pdf(case_dict)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="TrustGuard_{case_id}.pdf"'},
    )

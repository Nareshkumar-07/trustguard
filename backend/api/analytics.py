"""Clinical analytics dashboard metrics API."""

from __future__ import annotations

import json
from collections import Counter
from typing import Any, Optional

from fastapi import APIRouter

from database.db import db_session

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/summary")
def get_analytics_summary(urgency: Optional[str] = None) -> dict[str, Any]:
    with db_session() as conn:
        if urgency:
            cases = conn.execute("SELECT * FROM cases WHERE urgency_level = ?", (urgency,)).fetchall()
        else:
            cases = conn.execute("SELECT * FROM cases").fetchall()
        reviews = conn.execute("SELECT * FROM clinician_reviews").fetchall()

    total = len(cases)
    if total == 0:
        return {
            "total_cases": 0,
            "average_risk_score": 0.0,
            "average_confidence": 0.0,
            "escalation_rate_pct": 0.0,
            "clinician_override_rate_pct": 0.0,
            "avg_processing_time_ms": 0.0,
            "urgency_distribution": [],
            "safety_outcomes": [],
            "top_symptoms": [],
        }

    urgency_counts = Counter(c["urgency_level"] for c in cases)
    safety_counts = Counter(c["safety_status"] for c in cases)
    avg_risk = round(sum(float(c["risk_score"]) for c in cases) / total, 1)
    avg_conf = round(sum(float(c["confidence_score"]) for c in cases) / total, 1)
    avg_time = round(sum(float(c["processing_time_ms"]) for c in cases) / total, 2)
    escalated = sum(1 for c in cases if c["safety_status"] in ("NEEDS_HUMAN_REVIEW", "BLOCKED_UNSAFE") or c["requires_human_review"])
    escalation_rate = round((escalated / total) * 100.0, 1)

    reviewed_cases = [r for r in reviews if r["action"] in ("approved", "modified", "rejected", "resolved") and r["reviewer_username"] != "auto_safety_gate"]
    overrides = [r for r in reviewed_cases if r["action"] in ("modified", "rejected") or r["original_urgency"] != r["final_urgency"]]
    override_rate = round((len(overrides) / max(len(reviewed_cases), 1)) * 100.0, 1) if reviewed_cases else 0.0

    symptom_counter: Counter[str] = Counter()
    for c in cases:
        structured = json.loads(c["intake_structured_json"])
        for sym in structured.get("normalized_symptoms", []):
            symptom_counter[sym] += 1

    urgency_order = ["Immediate", "Urgent", "Semi-Urgent", "Routine"]
    urgency_dist = [{"name": u, "count": urgency_counts.get(u, 0)} for u in urgency_order]

    safety_order = ["PASSED", "PASSED_WITH_WARNINGS", "NEEDS_HUMAN_REVIEW", "BLOCKED_UNSAFE"]
    safety_dist = [{"name": s, "count": safety_counts.get(s, 0)} for s in safety_order]

    top_symptoms = [{"symptom": sym, "count": cnt} for sym, cnt in symptom_counter.most_common(10)]

    return {
        "total_cases": total,
        "average_risk_score": avg_risk,
        "average_confidence": avg_conf,
        "escalation_rate_pct": escalation_rate,
        "clinician_override_rate_pct": override_rate,
        "avg_processing_time_ms": avg_time,
        "urgency_distribution": urgency_dist,
        "safety_outcomes": safety_dist,
        "top_symptoms": top_symptoms,
    }

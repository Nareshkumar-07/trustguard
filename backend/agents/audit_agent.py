"""7. Audit Agent: immutable append-only logging and JSON/CSV export."""

from __future__ import annotations

import csv
import io
import json
import uuid
from datetime import datetime, timezone
from typing import Any, Optional

from agents.base import AgentExecutionResult
from database.db import db_session

AUDIT_SYSTEM_PROMPT = (
    "You are the TrustGuard Audit Agent. Persist an immutable, chronological execution trace "
    "for every agent step, tool invocation, retrieved evidence citation, safety gate verdict, "
    "confidence score, human decision, and final case outcome."
)


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def log_agent_step(
    case_id: str,
    step_order: int,
    result: AgentExecutionResult,
    human_decision: Optional[str] = None,
    final_outcome: Optional[str] = None,
) -> str:
    event_id = f"AUD-{uuid.uuid4().hex[:10].upper()}"
    now = _utc_now()
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO audit_logs (
                event_id, timestamp, case_id, agent_name, step_order,
                input_json, output_json, tool_calls_json, retrieved_evidence_json,
                confidence_score, safety_status, human_decision, final_outcome
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                event_id,
                now,
                case_id,
                result.agent_name,
                step_order,
                json.dumps(result.input_payload),
                json.dumps(result.output_payload),
                json.dumps(result.tool_calls),
                json.dumps(result.retrieved_evidence),
                result.confidence_score,
                result.safety_status,
                human_decision,
                final_outcome,
            ),
        )
    return event_id


def log_human_audit_event(
    case_id: str,
    reviewer: str,
    action: str,
    final_urgency: str,
    clinical_notes: str,
    requested_info: str = "",
) -> str:
    event_id = f"AUD-{uuid.uuid4().hex[:10].upper()}"
    now = _utc_now()
    with db_session() as conn:
        row = conn.execute(
            "SELECT COALESCE(MAX(step_order), 0) AS max_step FROM audit_logs WHERE case_id = ?",
            (case_id,),
        ).fetchone()
        next_step = int(row["max_step"]) + 1 if row else 1
        conn.execute(
            """
            INSERT INTO audit_logs (
                event_id, timestamp, case_id, agent_name, step_order,
                input_json, output_json, tool_calls_json, retrieved_evidence_json,
                confidence_score, safety_status, human_decision, final_outcome
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                event_id,
                now,
                case_id,
                "Audit Agent (Clinician Action)",
                next_step,
                json.dumps({"reviewer": reviewer, "requested_info": requested_info}),
                json.dumps({"action": action, "final_urgency": final_urgency, "clinical_notes": clinical_notes}),
                json.dumps([{"tool": "immutable_human_decision_recorder"}]),
                json.dumps([]),
                None,
                "HUMAN_REVIEWED",
                f"{action} ({reviewer})",
                f"Urgency={final_urgency}; Status={action}",
            ),
        )
    return event_id


def query_audit_logs(
    case_id: Optional[str] = None,
    agent_name: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 200,
) -> list[dict[str, Any]]:
    clauses: list[str] = []
    params: list[Any] = []
    if case_id:
        clauses.append("case_id = ?")
        params.append(case_id)
    if agent_name:
        clauses.append("agent_name LIKE ?")
        params.append(f"%{agent_name}%")
    if search:
        clauses.append("(case_id LIKE ? OR agent_name LIKE ? OR output_json LIKE ? OR human_decision LIKE ?)")
        like = f"%{search}%"
        params.extend([like, like, like, like])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"SELECT * FROM audit_logs {where_sql} ORDER BY id DESC LIMIT ?"
    params.append(limit)

    with db_session() as conn:
        rows = conn.execute(sql, params).fetchall()

    results = []
    for r in rows:
        results.append(
            {
                "id": r["id"],
                "event_id": r["event_id"],
                "timestamp": r["timestamp"],
                "case_id": r["case_id"],
                "agent_name": r["agent_name"],
                "step_order": r["step_order"],
                "input": json.loads(r["input_json"]),
                "output": json.loads(r["output_json"]),
                "tool_calls": json.loads(r["tool_calls_json"]),
                "retrieved_evidence": json.loads(r["retrieved_evidence_json"]),
                "confidence_score": r["confidence_score"],
                "safety_status": r["safety_status"],
                "human_decision": r["human_decision"],
                "final_outcome": r["final_outcome"],
            }
        )
    return results


def export_audit_csv(logs: list[dict[str, Any]]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "event_id",
            "timestamp",
            "case_id",
            "step_order",
            "agent_name",
            "confidence_score",
            "safety_status",
            "human_decision",
            "final_outcome",
            "tool_calls",
            "output_summary",
        ]
    )
    for item in logs:
        writer.writerow(
            [
                item["event_id"],
                item["timestamp"],
                item["case_id"],
                item["step_order"],
                item["agent_name"],
                item["confidence_score"] if item["confidence_score"] is not None else "",
                item["safety_status"] or "",
                item["human_decision"] or "",
                item["final_outcome"] or "",
                json.dumps(item["tool_calls"]),
                json.dumps(item["output"])[:500],
            ]
        )
    return buf.getvalue()

"""Multi-Agent Orchestrator implementing TrustGuard's 11-step safety-gated triage workflow."""

from __future__ import annotations

import asyncio
import json
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Callable, Optional

from agents.audit_agent import log_agent_step
from agents.base import AgentExecutionResult, llm_adapter
from agents.clinician_review_agent import run_clinician_review_agent
from agents.evidence_agent import run_evidence_agent
from agents.explanation_agent import run_explanation_agent
from agents.intake_agent import run_intake_agent
from agents.risk_agent import run_risk_agent
from agents.safety_verifier_agent import run_safety_verifier_agent
from database.db import db_session
from database.models import IntakeRequest


class RealtimeEventBus:
    """Simple async WebSocket broadcast bus for live case & agent progress updates."""

    def __init__(self) -> None:
        self._subscribers: set[asyncio.Queue[dict[str, Any]]] = set()

    def subscribe(self) -> asyncio.Queue[dict[str, Any]]:
        q: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=100)
        self._subscribers.add(q)
        return q

    def unsubscribe(self, q: asyncio.Queue[dict[str, Any]]) -> None:
        self._subscribers.discard(q)

    def publish_sync(self, event: dict[str, Any]) -> None:
        for q in list(self._subscribers):
            try:
                q.put_nowait(event)
            except asyncio.QueueFull:
                pass


event_bus = RealtimeEventBus()


def run_triage_pipeline(
    intake: IntakeRequest,
    submitted_by: str = "demo_patient",
    submitted_role: str = "Patient",
    case_id_override: Optional[str] = None,
    persist: bool = True,
    progress_cb: Optional[Callable[[str, str], None]] = None,
) -> dict[str, Any]:
    """Execute the complete TrustGuard multi-agent pipeline."""
    t0 = time.perf_counter()
    case_id = case_id_override or f"TG-{uuid.uuid4().hex[:8].upper()}"
    now = datetime.now(timezone.utc).isoformat()

    def _emit(step_name: str, status: str) -> None:
        if progress_cb:
            progress_cb(step_name, status)
        event_bus.publish_sync({"type": "agent_step", "case_id": case_id, "agent": step_name, "status": status, "timestamp": datetime.now(timezone.utc).isoformat()})

    # Step 1-2: Intake Agent
    _emit("Intake Agent", "running")
    intake_res = run_intake_agent(intake)
    structured_intake = intake_res.output_payload
    _emit("Intake Agent", "completed")

    # Step 3: Evidence Agent
    _emit("Evidence Agent", "running")
    evidence_res = run_evidence_agent(structured_intake)
    evidence = evidence_res.output_payload["citations"]
    _emit("Evidence Agent", "completed")

    # Step 4: Risk Agent
    _emit("Risk Agent", "running")
    risk_res = run_risk_agent(structured_intake, evidence)
    risk_output = risk_res.output_payload
    _emit("Risk Agent", "completed")

    # Step 5-9: Safety Verifier Agent
    _emit("Safety Verifier Agent", "running")
    safety_res = run_safety_verifier_agent(structured_intake, evidence, risk_output)
    safety_output = safety_res.output_payload
    _emit("Safety Verifier Agent", "completed")

    # Explanation Agent
    _emit("Explanation Agent", "running")
    explanation_res = run_explanation_agent(structured_intake, evidence, risk_output, safety_output)
    explanation_output = explanation_res.output_payload
    _emit("Explanation Agent", "completed")

    safety_status = safety_output["safety_status"]
    requires_human_review = bool(safety_output["requires_human_review"])
    case_status = "pending_clinician_review" if requires_human_review else "completed_verified"
    processing_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    model_mode = "mock" if llm_adapter.mock_mode else "openai"

    if persist:
        with db_session() as conn:
            conn.execute(
                """
                INSERT INTO cases (
                    id, patient_name, submitted_by, submitted_role, created_at, updated_at, status,
                    intake_raw_json, intake_structured_json, urgency_level, risk_score, confidence_score,
                    safety_status, requires_human_review, red_flags_json, missing_info_json,
                    concerning_conditions_json, recommended_steps_json, evidence_json,
                    safety_findings_json, explanation_json, processing_time_ms, model_mode
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    case_id,
                    intake.patient_name,
                    submitted_by,
                    submitted_role,
                    now,
                    now,
                    case_status,
                    intake.model_dump_json(),
                    json.dumps(structured_intake),
                    risk_output["urgency_level"],
                    risk_output["risk_score"],
                    risk_output["confidence_score"],
                    safety_status,
                    1 if requires_human_review else 0,
                    json.dumps(risk_output["red_flags"]),
                    json.dumps(structured_intake["missing_critical_info"]),
                    json.dumps(risk_output["concerning_conditions"]),
                    json.dumps(risk_output["recommended_next_steps"]),
                    json.dumps(evidence),
                    json.dumps(safety_output["findings"]),
                    json.dumps(explanation_output),
                    processing_ms,
                    model_mode,
                ),
            )

        # Step 10: Clinician Review Agent
        _emit("Clinician Review Agent", "running")
        review_res = run_clinician_review_agent(case_id, structured_intake, risk_output, safety_output, evidence)
        _emit("Clinician Review Agent", "completed")

        # Step 11: Audit Agent saves complete trace
        _emit("Audit Agent", "running")
        steps: list[AgentExecutionResult] = [
            intake_res,
            evidence_res,
            risk_res,
            safety_res,
            explanation_res,
            review_res,
        ]
        final_outcome = (
            f"Urgency={risk_output['urgency_level']}; Safety={safety_status}; "
            f"HumanReview={'Required' if requires_human_review else 'Optional'}"
        )
        for idx, step_res in enumerate(steps, start=1):
            log_agent_step(
                case_id=case_id,
                step_order=idx,
                result=step_res,
                human_decision="Pending Review" if requires_human_review else "Auto-Verified",
                final_outcome=final_outcome,
            )

        audit_meta_res = AgentExecutionResult(
            agent_name="Audit Agent",
            role="Immutable Execution Trace Persistence",
            system_prompt="Persist immutable end-to-end audit trail.",
            input_payload={"case_id": case_id, "steps_recorded": len(steps)},
            output_payload={"audit_complete": True, "final_outcome": final_outcome},
            tool_calls=[{"tool": "sqlite_immutable_audit_writer", "rows_inserted": len(steps) + 1}],
            retrieved_evidence=evidence,
            confidence_score=risk_output["confidence_score"],
            safety_status=safety_status,
        )
        log_agent_step(
            case_id=case_id,
            step_order=len(steps) + 1,
            result=audit_meta_res,
            human_decision="Pending Review" if requires_human_review else "Auto-Verified",
            final_outcome=final_outcome,
        )
        _emit("Audit Agent", "completed")
        event_bus.publish_sync({"type": "case_completed", "case_id": case_id, "urgency": risk_output["urgency_level"], "safety_status": safety_status})

    return {
        "case_id": case_id,
        "patient_name": intake.patient_name,
        "submitted_by": submitted_by,
        "submitted_role": submitted_role,
        "created_at": now,
        "updated_at": now,
        "status": case_status,
        "intake_raw": intake.model_dump(),
        "intake_structured": structured_intake,
        "urgency_level": risk_output["urgency_level"],
        "risk_score": risk_output["risk_score"],
        "confidence_score": risk_output["confidence_score"],
        "safety_status": safety_status,
        "requires_human_review": requires_human_review,
        "red_flags": risk_output["red_flags"],
        "missing_info": structured_intake["missing_critical_info"],
        "concerning_conditions": risk_output["concerning_conditions"],
        "recommended_steps": risk_output["recommended_next_steps"],
        "evidence": evidence,
        "safety_findings": safety_output["findings"],
        "explanation": explanation_output,
        "processing_time_ms": processing_ms,
        "model_mode": model_mode,
    }

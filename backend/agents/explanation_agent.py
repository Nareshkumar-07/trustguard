"""5. Explanation Agent: progressive-disclosure patient & clinician explanations."""

from __future__ import annotations

from typing import Any

from agents.base import AgentExecutionResult
from config import MANDATORY_DISCLAIMER

EXPLANATION_SYSTEM_PROMPT = (
    "You are the TrustGuard Explanation Agent. Produce a clear, empathetic, non-alarmist yet safety-conscious "
    "explanation tailored for both patients (concise progressive disclosure) and clinicians (structured reasoning). "
    "Always include why the urgency level was chosen, influencing symptoms, red flags, supporting evidence, "
    "missing information impact, recommended next steps, and the mandatory disclaimer."
)


def run_explanation_agent(
    structured_intake: dict[str, Any],
    evidence: list[dict[str, Any]],
    risk_output: dict[str, Any],
    safety_output: dict[str, Any],
) -> AgentExecutionResult:
    urgency = risk_output.get("urgency_level", "Routine")
    risk_score = risk_output.get("risk_score", 0.0)
    confidence = risk_output.get("confidence_score", 0.0)
    red_flags = risk_output.get("red_flags", [])
    symptoms = structured_intake.get("normalized_symptoms", [])
    missing_info = structured_intake.get("missing_critical_info", [])
    safety_status = safety_output.get("safety_status", "NEEDS_HUMAN_REVIEW")
    next_steps = risk_output.get("recommended_next_steps", [])
    rationale = risk_output.get("rationale", [])

    if safety_status == "BLOCKED_UNSAFE":
        short_summary = (
            "Safety verification blocked automated guidance due to an unsafe or conflicting signal. "
            "If this is a medical emergency, seek immediate emergency care or call 911. A clinician has been alerted."
        )
    elif urgency == "Immediate":
        short_summary = (
            f"Immediate emergency evaluation is recommended (Risk Score {risk_score}/100). "
            "Critical warning signs were detected and this case has been escalated for urgent clinician review."
        )
    elif urgency == "Urgent":
        short_summary = (
            f"Same-day Urgent clinical evaluation is recommended (Risk Score {risk_score}/100). "
            "Please arrange prompt medical assessment and watch closely for worsening symptoms."
        )
    elif urgency == "Semi-Urgent":
        short_summary = (
            f"Semi-Urgent outpatient evaluation within 24-48 hours is suggested (Risk Score {risk_score}/100). "
            "No immediate life-threatening red flags were detected."
        )
    else:
        short_summary = (
            f"Routine care and symptom monitoring is appropriate at this time (Risk Score {risk_score}/100). "
            "Seek medical care promptly if symptoms worsen or new warning signs appear."
        )

    why_selected = " ".join(rationale) if rationale else (
        f"Assigned {urgency} urgency based on reported symptoms ({', '.join(symptoms[:4]) or 'general presentation'}) "
        f"and clinical triage protocol matching."
    )

    if evidence:
        top_titles = [f"{e['title']} ({e['doc_id']}, relevance {int(e['relevance_score']*100)}%)" for e in evidence[:3]]
        evidence_summary = "Grounded against clinical triage references: " + "; ".join(top_titles) + "."
    else:
        evidence_summary = "No specific guideline passage matched; defaulted to conservative escalation protocol."

    if missing_info:
        missing_impact = (
            f"{len(missing_info)} important clinical detail(s) were missing ({'; '.join(missing_info[:3])}), "
            f"which lowered confidence to {confidence}% and informs clinician review."
        )
    else:
        missing_impact = "All core intake parameters were captured, supporting higher triage confidence."

    clinician_reasoning = (
        f"Multi-Agent Synthesis | Urgency: {urgency} | Risk: {risk_score}/100 | Confidence: {confidence}% | "
        f"Safety Gate: {safety_status}. Influencing symptoms: {', '.join(symptoms) or 'None parsed'}. "
        f"Red flags: {', '.join(red_flags) if red_flags else 'None detected'}. "
        f"Verification notes: {'; '.join(f['detail'] for f in safety_output.get('findings', []) if not f['passed']) or 'All checks passed.'}"
    )

    output_payload = {
        "short_summary": short_summary,
        "why_urgency_selected": why_selected,
        "influencing_symptoms": symptoms,
        "red_flags_explained": red_flags if red_flags else ["No immediate emergency red flags identified from provided data."],
        "supporting_evidence_summary": evidence_summary,
        "missing_information_impact": missing_impact,
        "next_steps": next_steps,
        "clinician_detailed_reasoning": clinician_reasoning,
        "disclaimer": MANDATORY_DISCLAIMER,
    }

    return AgentExecutionResult(
        agent_name="Explanation Agent",
        role="Progressive-Disclosure Clinical & Patient Explanation",
        system_prompt=EXPLANATION_SYSTEM_PROMPT,
        input_payload={"urgency": urgency, "safety_status": safety_status, "red_flags_count": len(red_flags)},
        output_payload=output_payload,
        tool_calls=[{"tool": "progressive_disclosure_formatter", "sections": 8}],
        retrieved_evidence=evidence,
        confidence_score=confidence,
        safety_status=safety_status,
    )

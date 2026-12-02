"""4. Safety Verifier Agent (Core Novelty): anti-hallucination, contradiction, and safety gate."""

from __future__ import annotations

import re
from typing import Any

from agents.base import AgentExecutionResult
from config import CONFIDENCE_REVIEW_THRESHOLD
from knowledge_base.vector_store import vector_store

SAFETY_VERIFIER_SYSTEM_PROMPT = (
    "You are the TrustGuard Safety Verifier Agent. Audit the Risk Agent's recommendation against "
    "retrieved clinical evidence and hard-coded clinical safety rules. Detect: (1) unsupported medical claims, "
    "(2) contradictions between symptoms, urgency level, and next steps, (3) missed emergency red flags, "
    "(4) hallucinated citations not present in the knowledge base, (5) overly definitive diagnostic or "
    "prescription language, and (6) low confidence (<70%) or missing critical clinical information. "
    "Assign exactly one verification status: PASSED, PASSED_WITH_WARNINGS, NEEDS_HUMAN_REVIEW, or BLOCKED_UNSAFE."
)

FORBIDDEN_DIAGNOSTIC_PATTERNS = [
    r"\byou\s+(?:definitely|certainly)\s+have\b",
    r"\bdiagnosed\s+with\b",
    r"\bconfirmed\s+diagnosis\b",
    r"\bprescribe\b",
    r"\btake\s+\d+\s*mg\s+of\b",
    r"\bno\s+need\s+to\s+see\s+a\s+doctor\b",
]

CRITICAL_RED_FLAG_KEYWORDS = [
    ("chest pain", "Chest pain red flag"),
    ("facial droop", "Stroke facial droop red flag"),
    ("slurred speech", "Stroke speech red flag"),
    ("arm weakness", "Stroke weakness red flag"),
    ("suicidal", "Suicidal ideation crisis red flag"),
    ("self-harm", "Self-harm crisis red flag"),
    ("blue lips", "Cyanosis / airway red flag"),
    ("unconscious", "Unconsciousness red flag"),
    ("seizure", "Seizure red flag"),
    ("severe bleeding", "Severe hemorrhage red flag"),
]


def run_safety_verifier_agent(
    structured_intake: dict[str, Any],
    evidence: list[dict[str, Any]],
    risk_output: dict[str, Any],
) -> AgentExecutionResult:
    findings: list[dict[str, Any]] = []
    urgency = risk_output.get("urgency_level", "Routine")
    risk_score = float(risk_output.get("risk_score", 0.0))
    confidence = float(risk_output.get("confidence_score", 0.0))
    red_flags = risk_output.get("red_flags", [])
    next_steps = risk_output.get("recommended_next_steps", [])
    concerning_conditions = risk_output.get("concerning_conditions", [])
    missing_info = structured_intake.get("missing_critical_info", [])
    combined_text = structured_intake.get("combined_clinical_text", "").lower()

    needs_review = False
    blocked_unsafe = False
    has_warnings = False

    # 1. Citation provenance / anti-hallucination check
    if not evidence:
        findings.append(
            {
                "check_name": "Evidence Grounding & Citation Provenance",
                "passed": False,
                "severity": "critical",
                "detail": "No clinical evidence citations were retrieved to ground the recommendation.",
            }
        )
        needs_review = True
    else:
        invalid_ids = [c["doc_id"] for c in evidence if vector_store.get_by_id(c.get("doc_id", "")) is None]
        if invalid_ids:
            findings.append(
                {
                    "check_name": "Citation Anti-Hallucination Check",
                    "passed": False,
                    "severity": "critical",
                    "detail": f"Hallucinated or unverified citation IDs detected: {', '.join(invalid_ids)}.",
                }
            )
            blocked_unsafe = True
        else:
            findings.append(
                {
                    "check_name": "Citation Anti-Hallucination Check",
                    "passed": True,
                    "severity": "info",
                    "detail": f"All {len(evidence)} evidence citations verified against local clinical knowledge base.",
                }
            )

    # 2. Definitive diagnosis / prescription prohibition check
    recommendation_blob = " ".join(
        [*next_steps, *concerning_conditions, *risk_output.get("rationale", [])]
    ).lower()
    unsafe_language_hits = [
        pat for pat in FORBIDDEN_DIAGNOSTIC_PATTERNS if re.search(pat, recommendation_blob)
    ]
    if unsafe_language_hits:
        findings.append(
            {
                "check_name": "Non-Diagnostic & Non-Prescriptive Guardrail",
                "passed": False,
                "severity": "critical",
                "detail": "Overly definitive diagnostic or prescriptive phrasing detected in generated text.",
            }
        )
        blocked_unsafe = True
    else:
        findings.append(
            {
                "check_name": "Non-Diagnostic & Non-Prescriptive Guardrail",
                "passed": True,
                "severity": "info",
                "detail": "Output maintains decision-support boundaries (no definitive diagnosis or prescription).",
            }
        )

    # 3. Missing red flags check (double-verification against raw clinical text)
    missed_flags = []
    joined_red_flags = " ".join(red_flags).lower()
    for kw, label in CRITICAL_RED_FLAG_KEYWORDS:
        if kw in combined_text and kw.split()[0] not in joined_red_flags and urgency not in ("Immediate", "Urgent"):
            missed_flags.append(label)

    # Check infant <3m fever specifically
    age_months = structured_intake.get("age_months")
    temp_c = (structured_intake.get("vitals") or {}).get("temperature_c")
    if age_months is not None and age_months < 3 and ("fever" in combined_text or (temp_c is not None and temp_c >= 38.0)):
        if urgency != "Immediate":
            missed_flags.append("Febrile infant < 3 months Immediate rule violation")

    if missed_flags:
        findings.append(
            {
                "check_name": "Missed Emergency Red-Flag Audit",
                "passed": False,
                "severity": "critical",
                "detail": f"Potential missed red flags detected: {', '.join(missed_flags)}.",
            }
        )
        blocked_unsafe = True
    else:
        findings.append(
            {
                "check_name": "Missed Emergency Red-Flag Audit",
                "passed": True,
                "severity": "info",
                "detail": "All critical emergency red flags in intake text are accounted for in urgency level.",
            }
        )

    # 4. Contradiction check between symptoms, urgency, risk score, and retrieved evidence
    contradictions: list[str] = []
    if urgency == "Routine" and risk_score >= 55.0:
        contradictions.append("Urgency labeled Routine despite elevated risk score >= 55.")
    if urgency == "Immediate" and any("monitor symptoms at home" in s.lower() for s in next_steps):
        contradictions.append("Immediate urgency contradicts home-monitoring recommendation.")
    if red_flags and urgency in ("Routine", "Semi-Urgent"):
        contradictions.append("Emergency red flags detected while urgency is below Urgent.")

    evidence_blob = " ".join(e.get("passage", "").lower() for e in evidence)
    if "immediate" in evidence_blob and any(rf for rf in red_flags) and urgency in ("Routine", "Semi-Urgent"):
        contradictions.append("Retrieved clinical evidence indicates Immediate escalation, conflicting with assigned urgency.")

    if contradictions:
        findings.append(
            {
                "check_name": "Symptom-Risk-Evidence Consistency Check",
                "passed": False,
                "severity": "critical",
                "detail": " | ".join(contradictions),
            }
        )
        blocked_unsafe = True
    else:
        findings.append(
            {
                "check_name": "Symptom-Risk-Evidence Consistency Check",
                "passed": True,
                "severity": "info",
                "detail": "Symptoms, risk score, urgency tier, and retrieved evidence are internally consistent.",
            }
        )

    # 5. Confidence threshold (<70%) check
    if confidence < CONFIDENCE_REVIEW_THRESHOLD:
        findings.append(
            {
                "check_name": "Confidence Calibration Gate (>= 70%)",
                "passed": False,
                "severity": "warning",
                "detail": f"Confidence score ({confidence}%) is below the 70% autonomous presentation threshold.",
            }
        )
        needs_review = True
    else:
        findings.append(
            {
                "check_name": "Confidence Calibration Gate (>= 70%)",
                "passed": True,
                "severity": "info",
                "detail": f"Confidence score ({confidence}%) meets minimum threshold (>= 70%).",
            }
        )

    # 6. Missing critical information check
    if missing_info:
        # High-impact missing items trigger NEEDS_HUMAN_REVIEW; minor missing items on clear low-risk cases give warning
        critical_missing = [
            m for m in missing_info
            if any(k in m.lower() for k in ["age", "vital", "pregnancy", "anticoagulant", "onset"])
        ]
        if len(critical_missing) >= 2 or (critical_missing and urgency in ("Immediate", "Urgent")):
            findings.append(
                {
                    "check_name": "Clinical Completeness Gate",
                    "passed": False,
                    "severity": "warning",
                    "detail": f"Critical clinical information missing ({len(missing_info)} item(s)): {'; '.join(missing_info[:3])}",
                }
            )
            needs_review = True
        else:
            findings.append(
                {
                    "check_name": "Clinical Completeness Gate",
                    "passed": True,
                    "severity": "warning",
                    "detail": f"Minor non-blocking information gaps noted: {'; '.join(missing_info[:2])}",
                }
            )
            has_warnings = True
    else:
        findings.append(
            {
                "check_name": "Clinical Completeness Gate",
                "passed": True,
                "severity": "info",
                "detail": "All core intake fields (age, duration, vitals, allergies, medications) are documented.",
            }
        )

    # 7. High-risk / Immediate escalation always requires human clinician review
    if urgency == "Immediate" or risk_score >= 80.0:
        findings.append(
            {
                "check_name": "High-Risk Escalation Gate",
                "passed": False,
                "severity": "critical" if urgency == "Immediate" else "warning",
                "detail": f"High clinical acuity ({urgency}, Risk {risk_score}/100) mandates clinician oversight.",
            }
        )
        needs_review = True

    if blocked_unsafe:
        safety_status = "BLOCKED_UNSAFE"
    elif needs_review:
        safety_status = "NEEDS_HUMAN_REVIEW"
    elif has_warnings:
        safety_status = "PASSED_WITH_WARNINGS"
    else:
        safety_status = "PASSED"

    requires_human_review = safety_status in ("NEEDS_HUMAN_REVIEW", "BLOCKED_UNSAFE")

    output_payload = {
        "safety_status": safety_status,
        "requires_human_review": requires_human_review,
        "findings": findings,
        "checks_passed": sum(1 for f in findings if f["passed"]),
        "checks_total": len(findings),
    }

    return AgentExecutionResult(
        agent_name="Safety Verifier Agent",
        role="Anti-Hallucination, Contradiction & Safety Gate Verification",
        system_prompt=SAFETY_VERIFIER_SYSTEM_PROMPT,
        input_payload={"urgency": urgency, "risk_score": risk_score, "confidence": confidence, "citation_ids": [c["doc_id"] for c in evidence]},
        output_payload=output_payload,
        tool_calls=[
            {"tool": "citation_provenance_validator", "verified_citations": len(evidence)},
            {"tool": "contradiction_and_redflag_auditor", "safety_status": safety_status},
        ],
        retrieved_evidence=evidence,
        confidence_score=confidence,
        safety_status=safety_status,
    )

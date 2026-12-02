# TrustGuard Core Novelties

Unlike a conventional medical chatbot that generates unverified free-text answers from a single prompt, TrustGuard enforces eight structural clinical-AI safeguards:

1. **Safety-Gated Triage Decision Pipeline**: Every recommendation must pass the independent `Safety Verifier Agent` before being presented as actionable decision support.
2. **Confidence- and Risk-Based Human Escalation**: Confidence below `70%`, critical missing clinical fields, or high acuity (`Immediate` / risk `>= 80`) automatically trigger `NEEDS_HUMAN_REVIEW`.
3. **Evidence-Grounded Recommendation Generation**: All triage reasoning is grounded in a local curated knowledge base (`KB-001` to `KB-024`) with traceable document IDs and relevance scores.
4. **Medical Hallucination and Contradiction Detection**: The Safety Verifier cross-checks every citation ID against the knowledge base, scans for forbidden definitive diagnoses or prescriptions, and flags inconsistencies between symptoms, urgency, and retrieved guidelines.
5. **Explainable Decision Trail**: Uses progressive disclosure—showing concise urgency, risk gauge, and next steps upfront while keeping detailed reasoning, safety checks, and full agent traces one click away.
6. **Clinician Feedback Learning Loop**: Every clinician approval, urgency modification, rejection, or information request (with mandatory justification for overrides) is persisted for continuous calibration review.
7. **End-to-End Auditability**: An append-only `audit_logs` table captures exact inputs, outputs, tool invocations, citations, confidence, and human outcomes, exportable as JSON or CSV.
8. **Multi-Agent Role Separation for Reliability**: Separating Intake, Evidence, Risk, Safety Verification, Explanation, Clinician Review, and Audit prevents single-prompt failure modes and isolates verification from generation.

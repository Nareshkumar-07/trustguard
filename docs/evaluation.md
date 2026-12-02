# TrustGuard Evaluation Methodology

## Benchmark Design

TrustGuard includes an automated evaluation suite (`backend/evaluation/evaluator.py`) testing **32 synthetic clinical scenarios** (`backend/evaluation/test_cases.py`) spanning all four urgency tiers (`Immediate`, `Urgent`, `Semi-Urgent`, `Routine`), pediatric febrile infants, anticoagulated head trauma, behavioral health crises, and intentionally incomplete intakes.

## Systems Compared

1. **Single-Agent Baseline**: Naive keyword/heuristic triage without RAG evidence grounding, vital/age rule checks, confidence calibration, or safety verification.
2. **TrustGuard Multi-Agent Safety-Gated System**: Full 7-agent pipeline with RAG citation verification, hard-coded clinical red-flag rules, and the Safety Verifier gate.

## 9 Measured Metrics

- **Triage Accuracy (%)**
- **Red-Flag Detection Recall (%)**
- **False Escalation Rate (%)**
- **Hallucination / Unsafe Output Rate (%)**
- **Evidence-Grounding Score (%)**
- **Average Confidence Calibration (%)**
- **Safety-Block Effectiveness (%)**
- **Estimated Clinician Override Rate (%)**
- **Average Processing Time (ms)**

Run the live evaluation either in the **Evaluation Lab** tab in the UI or via `GET /api/evaluation/benchmark`.

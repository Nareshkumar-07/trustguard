# TrustGuard: Safety-Gated Multi-Agent Clinical Triage & Decision-Support System

> **IMPORTANT CLINICAL BOUNDARY:** TrustGuard is a research/prototype clinical decision-support system. It must never claim to diagnose disease, prescribe medication, or replace a qualified clinician.  
> *“TrustGuard provides decision support only. A qualified clinician must review all recommendations before any clinical action.”*

## Overview

TrustGuard is a complete, runnable **Healthcare Agentic AI** application implementing an explainable, evidence-grounded, safety-gated multi-agent clinical triage pipeline with mandatory Human-in-the-Loop (HITL) escalation and immutable end-to-end auditability.

### Key Capabilities & 8 Core Novelties

1. **Safety-Gated Triage Decision Pipeline** — Automated recommendations must pass the Safety Verifier Agent before presentation.
2. **Confidence- and Risk-Based Human Escalation** — Cases with confidence `< 70%`, critical missing info, Immediate/high acuity, or safety conflicts automatically route to the Clinician Dashboard.
3. **Evidence-Grounded Recommendation Generation** — Local RAG over 24 curated clinical triage guidelines (`KB-001` through `KB-024`) with relevance scores and provenance metadata.
4. **Medical Hallucination & Contradiction Detection** — Validates citation IDs against the local KB, detects symptom-risk-evidence contradictions, catches missed red flags, and blocks definitive diagnostic or prescriptive phrasing.
5. **Explainable Decision Trail (Progressive Disclosure)** — Concise patient summary upfront with expandable clinical reasoning, safety checks, and full agent trace.
6. **Clinician Feedback Learning Loop** — Records clinician approvals, overrides, rejections, and info requests into `feedback_learning` for continuous governance.
7. **End-to-End Immutable Auditability** — Every agent step, input, output, tool call, evidence citation, and human decision is logged in SQLite and exportable as JSON or CSV.
8. **Multi-Agent Role Separation** — Seven specialized agents (`Intake`, `Evidence`, `Risk`, `Safety Verifier`, `Explanation`, `Clinician Review`, `Audit`) orchestrated deterministically.

## Architecture Diagram

```mermaid
flowchart LR
    P["Patient / Nurse Intake"] --> IA["1. Intake Agent"]
    IA --> EA["2. Evidence Agent (RAG KB)"]
    EA --> RA["3. Risk Agent (Rules + Scoring)"]
    RA --> SVA["4. Safety Verifier Agent"]
    SVA --> EX["5. Explanation Agent"]
    SVA -- "PASSED / PASSED_WITH_WARNINGS" --> UI["Triage Result UI + PDF"]
    SVA -- "NEEDS_HUMAN_REVIEW / BLOCKED_UNSAFE" --> CRA["6. Clinician Review Agent"]
    CRA --> CD["Clinician Dashboard (HITL)"]
    EX --> AA["7. Audit Agent (SQLite JSON/CSV)"]
    CD --> AA
```

## Quick One-Command Launch

### Option 1: Python (Cross-Platform)
```bash
python run.py
```

### Option 2: Windows
```bat
start.bat
```

### Option 3: macOS / Linux
```bash
chmod +x start.sh
./start.sh
```

The launcher checks Python & Node.js, sets up environments, initializes SQLite, indexes the 24 clinical guidelines, seeds 4 demo roles & 10 synthetic cases, starts FastAPI (`http://localhost:8000`) and React (`http://localhost:3000`), and opens the browser automatically.

> **Mock Mode vs OpenAI Mode:** If `OPENAI_API_KEY` is not set, TrustGuard runs in **Deterministic Mock Reasoning Mode** (labeled clearly in the UI) so every feature works offline end-to-end. Set `OPENAI_API_KEY` to enable live OpenAI GPT synthesis alongside the deterministic safety gates.

## Demo Credentials (Synthetic Data Only)

| Role | Username | Password |
| :--- | :--- | :--- |
| **Patient** | `patient.demo` | `Patient123!` |
| **Nurse** | `nurse.demo` | `Nurse123!` |
| **Clinician** | `clinician.demo` | `Clinician123!` |
| **Administrator** | `admin.demo` | `Admin123!` |

## API Endpoints

Interactive OpenAPI docs are available at `http://localhost:8000/docs`:
- `GET /api/health` — System health, mock mode status, KB count
- `POST /api/auth/login`, `GET /api/auth/demo-accounts` — Role-based authentication
- `POST /api/triage/live-check`, `POST /api/triage/submit`, `POST /api/triage/upload-report`
- `GET /api/triage/cases`, `GET /api/triage/cases/{case_id}`, `GET /api/triage/cases/{case_id}/pdf`
- `GET /api/clinician/queue`, `POST /api/clinician/cases/{case_id}/review`, `GET /api/clinician/feedback-loop`
- `GET /api/audit/logs`, `GET /api/audit/export/json`, `GET /api/audit/export/csv`
- `GET /api/analytics/summary`, `GET /api/knowledge/items`, `GET /api/evaluation/benchmark`
- `WS /ws/events` — Real-time agent and clinician review notifications

## Documentation

- [Architecture Specification](docs/architecture.md)
- [System Novelties](docs/novelty.md)
- [Evaluation Methodology](docs/evaluation.md)
- [User Guide](docs/user_guide.md)

## Limitations

- Intended strictly for research, education, and decision-support prototyping — **not** cleared for clinical diagnosis or autonomous care.
- Uses synthetic demo cases and a curated 24-document local guideline subset rather than live EHR/FHIR feeds.

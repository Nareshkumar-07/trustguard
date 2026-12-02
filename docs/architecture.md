# TrustGuard System Architecture

## 1. Multi-Agent Workflow (11-Step Execution)

1. **Intake Submission** — Patient or Nurse enters chief complaint, symptoms, duration, demographics, medical history, medications, allergies, vitals, and optional clinical report upload.
2. **Intake Agent** — Normalizes free-text symptoms into structured JSON, extracts inline temperature/SpO2/age-in-months, and flags missing critical fields (e.g., age, vitals, pregnancy status in female abdominal pain, anticoagulants in head trauma).
3. **Evidence Agent (RAG)** — Queries the hybrid TF-IDF + keyword-boosted vector store over 24 curated clinical guidelines (`knowledge_base/kb_data.json`), returning ranked passages with `doc_id`, `source`, `source_url`, `effective_date`, and `relevance_score`.
4. **Risk Agent** — Combines hard-coded emergency safety rules (ACS chest pain, BE-FAST stroke, hypoxia/cyanosis, suicidal ideation, febrile infant < 3 months, anaphylaxis, head trauma on anticoagulants) with vital sign thresholds and calibrated confidence scoring (`0-100`).
5. **Safety Verifier Agent** — Executes 7 independent verification checks:
   - Citation anti-hallucination verification against `vector_store`
   - Non-diagnostic & non-prescriptive phrasing guardrail
   - Missed emergency red-flag double-audit
   - Symptom-risk-evidence consistency check
   - Confidence threshold gate (`>= 70%`)
   - Clinical completeness gate
   - High-risk escalation gate
6. **Safety Gate Routing**:
   - `PASSED` → Present recommendation with citations and disclaimer.
   - `PASSED_WITH_WARNINGS` → Present recommendation with visible missing-info warnings.
   - `NEEDS_HUMAN_REVIEW` → Route to Clinician Dashboard with review banner.
   - `BLOCKED_UNSAFE` → Withhold automated final recommendation, show emergency escalation alert, route to Clinician Dashboard.
7. **Explanation Agent** — Formats progressive-disclosure summaries (concise patient card + expandable clinician reasoning).
8. **Clinician Review Agent** — Creates structured review tasks in `clinician_reviews` and records clinician feedback into `feedback_learning`.
9. **Audit Agent** — Appends immutable step-by-step records into `audit_logs` with JSON & CSV export.

## 2. Database Schema (SQLite)

- `users` (`id`, `username`, `password_hash`, `full_name`, `role`, `specialty`, `created_at`)
- `cases` (`id`, `patient_name`, `submitted_by`, `submitted_role`, `status`, `intake_raw_json`, `intake_structured_json`, `urgency_level`, `risk_score`, `confidence_score`, `safety_status`, `requires_human_review`, `red_flags_json`, `missing_info_json`, `concerning_conditions_json`, `recommended_steps_json`, `evidence_json`, `safety_findings_json`, `explanation_json`, `processing_time_ms`, `model_mode`)
- `clinician_reviews` (`id`, `case_id`, `reviewer_username`, `reviewer_name`, `action`, `original_urgency`, `final_urgency`, `clinical_notes`, `requested_info`, `created_at`, `updated_at`)
- `audit_logs` (`id`, `event_id`, `timestamp`, `case_id`, `agent_name`, `step_order`, `input_json`, `output_json`, `tool_calls_json`, `retrieved_evidence_json`, `confidence_score`, `safety_status`, `human_decision`, `final_outcome`)
- `feedback_learning` (`id`, `case_id`, `symptom_signature`, `ai_urgency`, `clinician_urgency`, `action`, `notes`, `created_at`)

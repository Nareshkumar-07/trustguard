# TrustGuard User Guide

## Patient / Nurse Workflow

1. Sign in on the Login page using the **Patient** (`patient.demo`) or **Nurse** (`nurse.demo`) demo card.
2. On **Triage Intake**, enter chief complaint, select symptoms (or use **Symptom Chat Mode**), add demographics/medications/allergies, optionally attach vitals or a `.txt` clinical note, and submit.
3. Watch for the live **Emergency Warning Banner** if critical red-flag terms are detected while typing.
4. Review your **Triage Result** (Urgency Badge, Risk Gauge, Confidence Meter, Safety Status, Citations, Expandable Reasoning) and download a **PDF Report** if needed.

## Clinician Workflow

1. Sign in as **Clinician** (`clinician.demo`).
2. Open **Clinician Review** and filter cases by urgency, safety status, minimum risk score, or date.
3. Inspect the AI recommendation side-by-side with retrieved clinical guideline evidence and the full agent trace.
4. Choose **Approve**, **Modify Urgency**, **Request More Info**, **Reject**, or **Mark Resolved** (clinical notes are mandatory when modifying or rejecting).

## Administrator Workflow

1. Sign in as **Administrator** (`admin.demo`).
2. Monitor **Analytics** for escalation rates, clinician override rates, urgency distributions, and latency.
3. Audit end-to-end execution provenance in **Audit Trail** and export **JSON** or **CSV** compliance logs.
4. Inspect benchmark performance in **Evaluation Lab** and browse guidelines in **Knowledge Base**.

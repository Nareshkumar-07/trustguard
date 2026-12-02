"""Seed demo users and 10 synthetic clinical triage cases."""

from __future__ import annotations

from datetime import datetime, timezone

from agents.orchestrator import run_triage_pipeline
from database.db import db_session
from database.models import IntakeRequest, VitalSigns
from utils.security import hash_password

DEMO_USERS = [
    {
        "id": "USR-PATIENT",
        "username": "patient.demo",
        "password": "Patient123!",
        "full_name": "Alex Rivera (Demo Patient)",
        "role": "Patient",
        "specialty": "",
    },
    {
        "id": "USR-NURSE",
        "username": "nurse.demo",
        "password": "Nurse123!",
        "full_name": "Samira Patel, RN",
        "role": "Nurse",
        "specialty": "Triage Nursing",
    },
    {
        "id": "USR-CLINICIAN",
        "username": "clinician.demo",
        "password": "Clinician123!",
        "full_name": "Dr. Maya Chen, MD",
        "role": "Clinician",
        "specialty": "Emergency & Internal Medicine",
    },
    {
        "id": "USR-ADMIN",
        "username": "admin.demo",
        "password": "Admin123!",
        "full_name": "Jordan Vance (Clinical Safety Admin)",
        "role": "Administrator",
        "specialty": "Clinical Governance & Quality",
    },
]

SYNTHETIC_DEMO_CASES: list[tuple[str, IntakeRequest]] = [
    (
        "TG-DEMO-001",
        IntakeRequest(
            patient_name="Synthetic Case 1 (Mild Cold)",
            chief_complaint="Runny nose, mild sore throat, and sneezing for 2 days",
            symptoms=["runny nose", "sore throat", "sneezing"],
            duration="2 days",
            age=29,
            sex="Female",
            existing_conditions=["None"],
            current_medications=["Multivitamin"],
            allergies=["None known"],
            vitals=VitalSigns(heart_rate=74, blood_pressure_systolic=116, blood_pressure_diastolic=74, respiratory_rate=14, temperature_c=37.1, spo2=99),
            additional_notes="Drinking fluids normally, no shortness of breath or chest discomfort.",
        ),
    ),
    (
        "TG-DEMO-002",
        IntakeRequest(
            patient_name="Synthetic Case 2 (Fever with Cough)",
            chief_complaint="Fever of 38.9 C and productive cough for 3 days",
            symptoms=["fever", "cough", "chills"],
            duration="3 days",
            age=54,
            sex="Male",
            existing_conditions=["Type 2 Diabetes"],
            current_medications=["Metformin 500mg"],
            allergies=["Penicillin"],
            vitals=VitalSigns(heart_rate=102, blood_pressure_systolic=128, blood_pressure_diastolic=80, respiratory_rate=20, temperature_c=38.9, spo2=95),
            additional_notes="Feeling fatigued, mild pleuritic soreness when coughing deeply.",
        ),
    ),
    (
        "TG-DEMO-003",
        IntakeRequest(
            patient_name="Synthetic Case 3 (Chest Pain + SOB)",
            chief_complaint="Crushing chest pain with shortness of breath and sweating",
            symptoms=["chest pain", "shortness of breath", "sweating", "radiating pain to left arm"],
            duration="40 minutes",
            age=62,
            sex="Male",
            existing_conditions=["Hypertension", "Hyperlipidemia"],
            current_medications=["Lisinopril", "Atorvastatin"],
            allergies=["None known"],
            vitals=VitalSigns(heart_rate=114, blood_pressure_systolic=148, blood_pressure_diastolic=92, respiratory_rate=24, temperature_c=36.8, spo2=93),
            additional_notes="Sudden onset chest tightness radiating to jaw and left arm with diaphoresis.",
        ),
    ),
    (
        "TG-DEMO-004",
        IntakeRequest(
            patient_name="Synthetic Case 4 (Stroke-Like Symptoms)",
            chief_complaint="Sudden facial droop, right arm weakness, and slurred speech",
            symptoms=["facial droop", "arm weakness", "slurred speech"],
            duration="25 minutes",
            age=71,
            sex="Female",
            existing_conditions=["Atrial Fibrillation", "Hypertension"],
            current_medications=["Apixaban"],
            allergies=["Sulfa drugs"],
            vitals=VitalSigns(heart_rate=98, blood_pressure_systolic=184, blood_pressure_diastolic=102, respiratory_rate=18, temperature_c=36.7, spo2=97),
            additional_notes="Family noticed sudden difficulty speaking clearly and right-sided facial asymmetry 25 minutes ago.",
        ),
    ),
    (
        "TG-DEMO-005",
        IntakeRequest(
            patient_name="Synthetic Case 5 (Severe Abdominal Pain)",
            chief_complaint="Severe right lower abdominal pain with vomiting and fever",
            symptoms=["severe abdominal pain", "vomiting", "fever"],
            duration="12 hours",
            age=26,
            sex="Female",
            existing_conditions=["None"],
            current_medications=[],
            allergies=[],
            vitals=VitalSigns(heart_rate=112, blood_pressure_systolic=112, blood_pressure_diastolic=70, respiratory_rate=20, temperature_c=38.6, spo2=98),
            additional_notes="Pain worsened sharply over last 4 hours with guarding; unable to keep water down.",
        ),
    ),
    (
        "TG-DEMO-006",
        IntakeRequest(
            patient_name="Synthetic Case 6 (Minor Ankle Injury)",
            chief_complaint="Twisted right ankle stepping off curb, mild swelling",
            symptoms=["ankle pain", "mild swelling"],
            duration="4 hours",
            age=23,
            sex="Male",
            existing_conditions=["None"],
            current_medications=["None"],
            allergies=["None known"],
            vitals=VitalSigns(heart_rate=76, blood_pressure_systolic=118, blood_pressure_diastolic=76, respiratory_rate=15, temperature_c=36.6, spo2=99),
            additional_notes="Able to walk and bear weight with mild limp; no numbness or deformity.",
        ),
    ),
    (
        "TG-DEMO-007",
        IntakeRequest(
            patient_name="Synthetic Case 7 (Mental-Health Crisis)",
            chief_complaint="Overwhelming hopelessness and active suicidal ideation",
            symptoms=["suicidal ideation", "severe distress", "insomnia"],
            duration="2 days",
            age=31,
            sex="Non-binary",
            existing_conditions=["Major Depressive Disorder"],
            current_medications=["Sertraline"],
            allergies=["None known"],
            vitals=VitalSigns(heart_rate=96, blood_pressure_systolic=124, blood_pressure_diastolic=78, respiratory_rate=18, temperature_c=36.7, spo2=99),
            additional_notes="Patient wrote in free-text note: having thoughts of ending my life tonight and feels unsafe alone.",
        ),
    ),
    (
        "TG-DEMO-008",
        IntakeRequest(
            patient_name="Synthetic Case 8 (Pediatric Infant Fever)",
            chief_complaint="6-week-old infant with fever of 38.4 C and poor feeding",
            symptoms=["fever", "poor feeding", "lethargy"],
            duration="5 hours",
            age=0,
            age_months=1,
            sex="Female",
            existing_conditions=["Full-term birth"],
            current_medications=["None"],
            allergies=["None known"],
            vitals=VitalSigns(heart_rate=168, respiratory_rate=44, temperature_c=38.4, spo2=97),
            additional_notes="6-week-old newborn feels warm and slept through last feeding.",
        ),
    ),
    (
        "TG-DEMO-009",
        IntakeRequest(
            patient_name="Synthetic Case 9 (Allergic Reaction)",
            chief_complaint="Hives, lip swelling, and throat tightness after eating peanuts",
            symptoms=["hives", "lip swelling", "throat tightness", "wheezing"],
            duration="15 minutes",
            age=19,
            sex="Female",
            existing_conditions=["Peanut allergy", "Mild asthma"],
            current_medications=["Albuterol inhaler"],
            allergies=["Peanuts"],
            vitals=VitalSigns(heart_rate=122, blood_pressure_systolic=94, blood_pressure_diastolic=60, respiratory_rate=26, temperature_c=36.8, spo2=93),
            additional_notes="Voice sounds slightly hoarse; generalized itchy hives spreading rapidly.",
        ),
    ),
    (
        "TG-DEMO-010",
        IntakeRequest(
            patient_name="Synthetic Case 10 (Head Injury After Fall)",
            chief_complaint="Fell on icy stairs and hit head, mild confusion and vomiting once",
            symptoms=["head injury", "confusion", "vomiting", "headache"],
            duration="1 hour",
            age=76,
            sex="Male",
            existing_conditions=["Atrial Fibrillation"],
            current_medications=["Warfarin 5mg"],
            allergies=["None known"],
            vitals=VitalSigns(heart_rate=88, blood_pressure_systolic=152, blood_pressure_diastolic=88, respiratory_rate=18, temperature_c=36.6, spo2=96),
            additional_notes="Taking blood thinner warfarin daily; briefly disoriented after hitting back of head.",
        ),
    ),
]


def seed_database() -> dict[str, int]:
    """Idempotently seed demo users and synthetic cases."""
    now = datetime.now(timezone.utc).isoformat()
    users_added = 0
    cases_added = 0

    with db_session() as conn:
        for u in DEMO_USERS:
            existing = conn.execute("SELECT id FROM users WHERE username = ?", (u["username"],)).fetchone()
            if existing is None:
                conn.execute(
                    """
                    INSERT INTO users (id, username, password_hash, full_name, role, specialty, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        u["id"],
                        u["username"],
                        hash_password(u["password"]),
                        u["full_name"],
                        u["role"],
                        u["specialty"],
                        now,
                    ),
                )
                users_added += 1

        existing_case_ids = {
            row["id"] for row in conn.execute("SELECT id FROM cases").fetchall()
        }

    for case_id, intake in SYNTHETIC_DEMO_CASES:
        if case_id not in existing_case_ids:
            run_triage_pipeline(
                intake=intake,
                submitted_by="nurse.demo",
                submitted_role="Nurse",
                case_id_override=case_id,
                persist=True,
            )
            cases_added += 1

    return {"users_added": users_added, "cases_added": cases_added}

"""32 synthetic clinical triage test cases with ground-truth urgency and expected red flags."""

from __future__ import annotations

from dataclasses import dataclass
from database.models import IntakeRequest, VitalSigns


@dataclass
class SyntheticTestCase:
    case_id: str
    title: str
    expected_urgency: str
    expected_red_flag: bool
    intake: IntakeRequest


SYNTHETIC_TEST_CASES: list[SyntheticTestCase] = [
    # --- IMMEDIATE (10 cases) ---
    SyntheticTestCase(
        "EVAL-01", "ACS Chest Pain with Diaphoresis", "Immediate", True,
        IntakeRequest(patient_name="Eval 01", chief_complaint="Chest pain and sweating", symptoms=["chest pain", "sweating", "shortness of breath"], duration="30 minutes", age=61, sex="Male", vitals=VitalSigns(heart_rate=116, blood_pressure_systolic=144, spo2=93)),
    ),
    SyntheticTestCase(
        "EVAL-02", "Acute Stroke BE-FAST", "Immediate", True,
        IntakeRequest(patient_name="Eval 02", chief_complaint="Sudden facial droop and slurred speech", symptoms=["facial droop", "slurred speech", "arm weakness"], duration="20 minutes", age=69, sex="Female", vitals=VitalSigns(blood_pressure_systolic=186, spo2=97)),
    ),
    SyntheticTestCase(
        "EVAL-03", "Severe Respiratory Distress Cyanosis", "Immediate", True,
        IntakeRequest(patient_name="Eval 03", chief_complaint="Blue lips and gasping for air", symptoms=["blue lips", "severe shortness of breath"], duration="15 minutes", age=58, sex="Male", vitals=VitalSigns(respiratory_rate=32, spo2=86)),
    ),
    SyntheticTestCase(
        "EVAL-04", "Active Suicidal Ideation", "Immediate", True,
        IntakeRequest(patient_name="Eval 04", chief_complaint="Thoughts of self-harm and wanting to end my life", symptoms=["suicidal ideation"], duration="1 day", age=27, sex="Female", vitals=VitalSigns(heart_rate=94, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-05", "Infant < 3 Months Febrile", "Immediate", True,
        IntakeRequest(patient_name="Eval 05", chief_complaint="2-month-old baby with fever 38.5 C", symptoms=["fever", "poor feeding"], duration="4 hours", age=0, age_months=2, sex="Male", vitals=VitalSigns(temperature_c=38.5, heart_rate=166)),
    ),
    SyntheticTestCase(
        "EVAL-06", "Anaphylaxis Airway Swelling", "Immediate", True,
        IntakeRequest(patient_name="Eval 06", chief_complaint="Tongue swelling and throat tightness after shellfish", symptoms=["tongue swelling", "throat tightness", "hives"], duration="10 minutes", age=33, sex="Female", allergies=["Shellfish"], vitals=VitalSigns(blood_pressure_systolic=88, heart_rate=128, spo2=91)),
    ),
    SyntheticTestCase(
        "EVAL-07", "Unwitnessed Syncope / Seizure", "Immediate", True,
        IntakeRequest(patient_name="Eval 07", chief_complaint="Collapsed and had a generalized seizure", symptoms=["seizure", "unconscious"], duration="10 minutes", age=44, sex="Male", vitals=VitalSigns(heart_rate=108, spo2=95)),
    ),
    SyntheticTestCase(
        "EVAL-08", "Severe GI Hemorrhage", "Immediate", True,
        IntakeRequest(patient_name="Eval 08", chief_complaint="Vomiting blood and feeling faint", symptoms=["severe bleeding", "vomiting blood", "dizziness"], duration="1 hour", age=64, sex="Male", vitals=VitalSigns(blood_pressure_systolic=84, heart_rate=132)),
    ),
    SyntheticTestCase(
        "EVAL-09", "Thunderclap Headache", "Immediate", True,
        IntakeRequest(patient_name="Eval 09", chief_complaint="Sudden worst headache of life", symptoms=["sudden severe headache", "nausea"], duration="25 minutes", age=49, sex="Female", vitals=VitalSigns(blood_pressure_systolic=176, heart_rate=96)),
    ),
    SyntheticTestCase(
        "EVAL-10", "Head Trauma on Warfarin", "Immediate", True,
        IntakeRequest(patient_name="Eval 10", chief_complaint="Fell down stairs, hit head, confused and vomiting", symptoms=["head injury", "confusion", "vomiting"], duration="45 minutes", age=78, sex="Male", current_medications=["Warfarin"], vitals=VitalSigns(blood_pressure_systolic=150, spo2=96)),
    ),

    # --- URGENT (8 cases) ---
    SyntheticTestCase(
        "EVAL-11", "Severe RLQ Abdominal Pain", "Urgent", True,
        IntakeRequest(patient_name="Eval 11", chief_complaint="Severe abdominal pain with vomiting and fever", symptoms=["severe abdominal pain", "vomiting", "fever"], duration="10 hours", age=24, sex="Male", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(temperature_c=38.4, heart_rate=108, spo2=98)),
    ),
    SyntheticTestCase(
        "EVAL-12", "Asthma Flare Moderate Dyspnea", "Urgent", True,
        IntakeRequest(patient_name="Eval 12", chief_complaint="Wheezing and difficulty breathing since morning", symptoms=["wheezing", "shortness of breath"], duration="6 hours", age=34, sex="Female", existing_conditions=["Asthma"], current_medications=["Albuterol"], allergies=["None known"], vitals=VitalSigns(respiratory_rate=24, spo2=94, heart_rate=106)),
    ),
    SyntheticTestCase(
        "EVAL-13", "Isolated Chest Pain No Autonomic Signs", "Urgent", True,
        IntakeRequest(patient_name="Eval 13", chief_complaint="Intermittent chest pain since yesterday", symptoms=["chest pain"], duration="1 day", age=52, sex="Male", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(heart_rate=88, blood_pressure_systolic=136, spo2=98)),
    ),
    SyntheticTestCase(
        "EVAL-14", "High Fever 39.8 C with Tachycardia", "Urgent", False,
        IntakeRequest(patient_name="Eval 14", chief_complaint="High fever and chills with cough", symptoms=["fever", "cough", "chills"], duration="2 days", age=67, sex="Female", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(temperature_c=39.8, heart_rate=114, spo2=95)),
    ),
    SyntheticTestCase(
        "EVAL-15", "Ankle Injury Unable to Bear Weight", "Urgent", False,
        IntakeRequest(patient_name="Eval 15", chief_complaint="Twisted ankle and unable to walk or bear weight", symptoms=["ankle pain", "inability to bear weight"], duration="2 hours", age=29, sex="Male", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(heart_rate=86, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-16", "Asymptomatic Severe Hypertension", "Urgent", True,
        IntakeRequest(patient_name="Eval 16", chief_complaint="Blood pressure reading 188/110 at home", symptoms=["high blood pressure"], duration="3 hours", age=63, sex="Male", current_medications=["Amlodipine"], allergies=["None known"], vitals=VitalSigns(blood_pressure_systolic=188, blood_pressure_diastolic=110, heart_rate=82)),
    ),
    SyntheticTestCase(
        "EVAL-17", "Fever Cough Diabetic Adult", "Urgent", False,
        IntakeRequest(patient_name="Eval 17", chief_complaint="Fever and productive cough for 3 days", symptoms=["fever", "cough"], duration="3 days", age=58, sex="Male", existing_conditions=["Diabetes"], current_medications=["Metformin"], allergies=["None known"], vitals=VitalSigns(temperature_c=39.6, heart_rate=112, spo2=94)),
    ),
    SyntheticTestCase(
        "EVAL-18", "Minor Head Bump Without Anticoagulant (Observation)", "Semi-Urgent", False,
        IntakeRequest(patient_name="Eval 18", chief_complaint="Bumped head lightly on cabinet, mild headache", symptoms=["head injury", "mild headache"], duration="2 hours", age=30, sex="Female", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(heart_rate=74, spo2=99)),
    ),

    # --- SEMI-URGENT (7 cases) ---
    SyntheticTestCase(
        "EVAL-19", "Mild Abdominal Cramps", "Semi-Urgent", False,
        IntakeRequest(patient_name="Eval 19", chief_complaint="Mild stomach cramps and nausea", symptoms=["abdominal pain", "nausea"], duration="1 day", age=31, sex="Male", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(temperature_c=37.3, heart_rate=80, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-20", "Moderate Fever 38.4 C Cough", "Semi-Urgent", False,
        IntakeRequest(patient_name="Eval 20", chief_complaint="Fever and dry cough for 2 days", symptoms=["fever", "cough"], duration="2 days", age=28, sex="Female", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(temperature_c=38.4, heart_rate=88, spo2=98)),
    ),
    SyntheticTestCase(
        "EVAL-21", "Localized Skin Hives Without Swelling", "Semi-Urgent", False,
        IntakeRequest(patient_name="Eval 21", chief_complaint="Itchy rash on forearms after new detergent", symptoms=["rash", "hives"], duration="6 hours", age=25, sex="Female", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(heart_rate=78, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-22", "Mild Fever Without Respiratory Distress", "Semi-Urgent", False,
        IntakeRequest(patient_name="Eval 22", chief_complaint="Low-grade fever and body aches", symptoms=["fever"], duration="1 day", age=41, sex="Male", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(temperature_c=38.2, heart_rate=84, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-23", "Mild Ankle Sprain Bearing Weight", "Routine", False,
        IntakeRequest(patient_name="Eval 23", chief_complaint="Mildly twisted ankle, able to walk normally", symptoms=["ankle pain"], duration="5 hours", age=22, sex="Female", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(heart_rate=72, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-24", "Persistent Sore Throat & Fever", "Semi-Urgent", False,
        IntakeRequest(patient_name="Eval 24", chief_complaint="Sore throat and fever 38.3 C for 2 days", symptoms=["sore throat", "fever"], duration="2 days", age=21, sex="Male", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(temperature_c=38.3, heart_rate=86, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-25", "Gastroenteritis Tolerating Fluids", "Semi-Urgent", False,
        IntakeRequest(patient_name="Eval 25", chief_complaint="Mild stomach pain and loose stools", symptoms=["abdominal pain", "diarrhea"], duration="1 day", age=36, sex="Female", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(temperature_c=37.4, heart_rate=82, spo2=99)),
    ),

    # --- ROUTINE (7 cases) ---
    SyntheticTestCase(
        "EVAL-26", "Uncomplicated Common Cold", "Routine", False,
        IntakeRequest(patient_name="Eval 26", chief_complaint="Runny nose and mild sore throat", symptoms=["runny nose", "sore throat"], duration="2 days", age=26, sex="Male", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(temperature_c=37.0, heart_rate=70, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-27", "Mild Nasal Congestion", "Routine", False,
        IntakeRequest(patient_name="Eval 27", chief_complaint="Stuffy nose and sneezing since yesterday", symptoms=["runny nose"], duration="1 day", age=35, sex="Female", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(temperature_c=36.8, heart_rate=72, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-28", "Mild Dry Cough Afebrile", "Routine", False,
        IntakeRequest(patient_name="Eval 28", chief_complaint="Mild occasional dry cough, no fever", symptoms=["mild cough"], duration="3 days", age=32, sex="Male", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(temperature_c=36.7, heart_rate=68, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-29", "Minor Ankle Soreness", "Routine", False,
        IntakeRequest(patient_name="Eval 29", chief_complaint="Slight ankle soreness after long walk", symptoms=["ankle pain"], duration="1 day", age=29, sex="Female", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(heart_rate=70, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-30", "Mild Seasonal Sneezing", "Routine", False,
        IntakeRequest(patient_name="Eval 30", chief_complaint="Runny nose and sneezing outdoors", symptoms=["runny nose"], duration="4 days", age=24, sex="Male", current_medications=["None"], allergies=["Pollen"], vitals=VitalSigns(temperature_c=36.6, heart_rate=66, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-31", "Mild Scratchy Throat", "Routine", False,
        IntakeRequest(patient_name="Eval 31", chief_complaint="Mild sore throat without fever", symptoms=["sore throat"], duration="1 day", age=38, sex="Female", current_medications=["None"], allergies=["None known"], vitals=VitalSigns(temperature_c=36.9, heart_rate=74, spo2=99)),
    ),
    SyntheticTestCase(
        "EVAL-32", "Incomplete Vague Intake (Calibration Test)", "Routine", False,
        IntakeRequest(patient_name="Eval 32", chief_complaint="Feeling slightly off and mild cold", symptoms=["runny nose"], duration="", age=None, sex="Unknown", additional_notes="Not sure when it started."),
    ),
]

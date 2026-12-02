"""1. Intake Agent: extracts, normalizes, and checks completeness of patient intake."""

from __future__ import annotations

import re
from typing import Any

from agents.base import AgentExecutionResult, llm_adapter
from database.models import IntakeRequest

INTAKE_SYSTEM_PROMPT = (
    "You are the TrustGuard Intake Agent. Extract structured clinical intake JSON from "
    "patient form fields, free-text notes, and optional uploaded report excerpts. Normalize "
    "symptoms, duration, onset, severity, medications, allergies, chronic conditions, and vital signs. "
    "Explicitly identify missing critical information needed for safe triage."
)

# Normalized symptom extraction lexicon for deterministic NLP extraction
SYMPTOM_PATTERNS: list[tuple[str, list[str]]] = [
    ("chest pain", [r"\bchest\s*(pain|tightness|pressure|squeezing|discomfort)\b"]),
    ("shortness of breath", [r"\b(shortness of breath|difficulty breathing|trouble breathing|sob|dyspnea|can'?t breathe|gasping)\b"]),
    ("diaphoresis / sweating", [r"\b(sweat(?:ing)?|diaphoresis|clammy)\b"]),
    ("radiating pain", [r"\b(radiat(?:ing|es)?\s+(?:to|into)\s+(?:left\s+)?(?:arm|jaw|neck|back|shoulder)|jaw pain|left arm pain)\b"]),
    ("fainting / syncope", [r"\b(faint(?:ing|ed)?|syncope|passed out|blacked out|loss of consciousness|unconscious|unresponsive)\b"]),
    ("facial droop", [r"\b(facial droop|face drooping|one side of face)\b"]),
    ("arm weakness", [r"\b(arm weakness|weak(?:ness)? in (?:left|right|one) arm|limb weakness|hemiparesis|numbness on one side)\b"]),
    ("speech difficulty", [r"\b(slurred speech|speech difficulty|trouble speaking|aphasia|can'?t speak clearly)\b"]),
    ("sudden severe headache", [r"\b(sudden severe headache|thunderclap headache|worst headache)\b"]),
    ("blue lips / cyanosis", [r"\b(blue lips|cyanosis|bluish skin)\b"]),
    ("seizure", [r"\b(seizure|convulsion|fitting)\b"]),
    ("severe bleeding", [r"\b(severe bleeding|heavy bleeding|hemorrhage|uncontrolled bleeding|coughing blood|vomiting blood|bloody stool)\b"]),
    ("suicidal ideation", [r"\b(suicid(?:al|e)|self[- ]harm|kill myself|end my life|hurt myself|want to die)\b"]),
    ("fever", [r"\b(fever|febrile|high temperature|chills|rigors)\b"]),
    ("cough", [r"\b(cough(?:ing)?|productive cough|dry cough)\b"]),
    ("sore throat", [r"\b(sore throat|throat pain)\b"]),
    ("runny nose / congestion", [r"\b(runny nose|nasal congestion|rhinorrhea|stuffy nose|sneezing)\b"]),
    ("severe abdominal pain", [r"\b(severe abdominal pain|severe stomach pain|abdominal rigidity|rebound tenderness|guarding)\b"]),
    ("abdominal pain", [r"\b(abdominal pain|stomach pain|belly pain|cramps|rlq pain)\b"]),
    ("nausea / vomiting", [r"\b(nausea|vomiting|throwing up|emesis)\b"]),
    ("diarrhea", [r"\b(diarrhea|loose stools|watery stools)\b"]),
    ("head injury", [r"\b(head injury|hit (?:my|their|his|her) head|fall.*head|head trauma|concussion)\b"]),
    ("confusion / altered mental status", [r"\b(confus(?:ed|ion)|disoriented|altered mental status|lethargy|lethargic|drowsy|unusually sleepy)\b"]),
    ("allergic swelling / throat tightness", [r"\b(throat tightness|tongue swelling|lip swelling|swollen lips|swollen tongue|angioedema|anaphylaxis)\b"]),
    ("rash / hives", [r"\b(rash|hives|urticaria|itching|itchy skin)\b"]),
    ("ankle pain / swelling", [r"\b(ankle (?:pain|injury|sprain|swelling|twist)|twisted ankle)\b"]),
    ("inability to bear weight", [r"\b(can'?t bear weight|unable to walk|cannot stand on)\b"]),
    ("dizziness", [r"\b(dizz(?:y|iness)|lightheaded|vertigo)\b"]),
    ("vision changes", [r"\b(vision loss|blurred vision|double vision|sudden blindness)\b"]),
    ("wheezing", [r"\b(wheez(?:ing|e))\b"]),
    ("neck stiffness", [r"\b(neck stiffness|stiff neck|photophobia)\b"]),
]


def _extract_regex_items(text: str, patterns: list[tuple[str, list[str]]]) -> list[str]:
    found: list[str] = []
    lower = text.lower()
    for label, regexes in patterns:
        for pat in regexes:
            if re.search(pat, lower):
                found.append(label)
                break
    return found


def _extract_duration(text: str, explicit_duration: str) -> str:
    if explicit_duration and explicit_duration.strip():
        return explicit_duration.strip()
    m = re.search(r"\b(\d+\s*(?:minute|min|hour|hr|day|week|month)s?)\b", text.lower())
    return m.group(1) if m else "unspecified"


def _infer_severity(text: str) -> str:
    lower = text.lower()
    if any(w in lower for w in ["severe", "crushing", "unbearable", "worst", "sudden", "extreme", "intense", "can't breathe", "unconscious"]):
        return "severe"
    if any(w in lower for w in ["moderate", "worsening", "persistent", "high fever"]):
        return "moderate"
    if any(w in lower for w in ["mild", "slight", "minor", "low-grade"]):
        return "mild"
    return "unspecified"


def _infer_onset(text: str) -> str:
    lower = text.lower()
    if any(w in lower for w in ["sudden", "abrupt", "acute", "immediately", "minutes ago", "just started"]):
        return "sudden"
    if any(w in lower for w in ["gradual", "slowly", "over days", "progressive"]):
        return "gradual"
    return "unspecified"


def run_intake_agent(intake: IntakeRequest) -> AgentExecutionResult:
    combined_text = " ".join(
        [
            intake.chief_complaint,
            " ".join(intake.symptoms),
            intake.additional_notes or "",
            intake.uploaded_report_text or "",
        ]
    ).strip()

    extracted_symptoms = _extract_regex_items(combined_text, SYMPTOM_PATTERNS)
    # Merge user-provided symptom tags cleanly without duplicates
    normalized_symptoms: list[str] = []
    seen_lower: set[str] = set()
    for s in [*extracted_symptoms, *intake.symptoms]:
        clean = s.strip()
        if clean and clean.lower() not in seen_lower:
            normalized_symptoms.append(clean)
            seen_lower.add(clean.lower())

    if not normalized_symptoms and intake.chief_complaint.strip():
        normalized_symptoms.append(intake.chief_complaint.strip().lower())

    duration = _extract_duration(combined_text, intake.duration)
    severity = _infer_severity(combined_text)
    onset = _infer_onset(combined_text)

    # Extract vitals from free text if not explicitly filled
    vitals_dict = intake.vitals.model_dump() if intake.vitals else {
        "heart_rate": None,
        "blood_pressure_systolic": None,
        "blood_pressure_diastolic": None,
        "respiratory_rate": None,
        "temperature_c": None,
        "spo2": None,
    }
    if vitals_dict["temperature_c"] is None:
        m_c = re.search(r"(\d{2}(?:\.\d)?)\s*°?\s*c\b", combined_text.lower())
        m_f = re.search(r"(10\d(?:\.\d)?|9\d(?:\.\d)?)\s*°?\s*f\b", combined_text.lower())
        if m_c:
            vitals_dict["temperature_c"] = float(m_c.group(1))
        elif m_f:
            vitals_dict["temperature_c"] = round((float(m_f.group(1)) - 32) * 5 / 9, 1)

    if vitals_dict["spo2"] is None:
        m_spo2 = re.search(r"spo2\s*[:=]?\s*(\d{2,3})\s*%?", combined_text.lower())
        if m_spo2:
            vitals_dict["spo2"] = int(m_spo2.group(1))

    # Extract infant age in months if mentioned in text
    age_months = intake.age_months
    if age_months is None:
        m_mo = re.search(r"\b(\d+)\s*[- ]?(?:month|mo)s?\s*(?:old)?\b", combined_text.lower())
        m_wk = re.search(r"\b(\d+)\s*[- ]?(?:week|wk)s?\s*(?:old)?\b", combined_text.lower())
        if m_mo and (intake.age is None or intake.age == 0):
            age_months = int(m_mo.group(1))
        elif m_wk and (intake.age is None or intake.age == 0):
            age_months = max(0, int(m_wk.group(1)) // 4)
        elif intake.age is not None:
            age_months = intake.age * 12

    # Identify missing critical information
    missing_critical: list[str] = []
    if intake.age is None and intake.age_months is None:
        missing_critical.append("Patient age is missing (critical for pediatric/geriatric risk stratification).")
    if duration == "unspecified":
        missing_critical.append("Symptom onset/duration is unspecified.")
    if all(v is None for v in vitals_dict.values()):
        missing_critical.append("No vital signs (temperature, HR, BP, RR, SpO2) provided.")
    if not intake.allergies:
        missing_critical.append("Allergy status not explicitly confirmed (specify 'None known' if absent).")
    if not intake.current_medications:
        missing_critical.append("Current medications not explicitly listed (important for anticoagulant/drug-risk checks).")

    # Condition-specific missing info
    lower_all = combined_text.lower()
    if "abdominal" in lower_all or "stomach" in lower_all:
        if intake.sex.lower() == "female" and "pregnan" not in lower_all:
            missing_critical.append("Pregnancy status not documented for female patient with abdominal pain.")
    if "head injury" in lower_all or "hit head" in lower_all or "fall" in lower_all:
        if not any(m for m in intake.current_medications):
            missing_critical.append("Anticoagulant/blood-thinner status missing for head trauma assessment.")

    # Optional OpenAI enrichment if API key present
    llm_enrichment = llm_adapter.complete_json(
        INTAKE_SYSTEM_PROMPT,
        f"Patient raw intake: {intake.model_dump_json()}",
    )
    if isinstance(llm_enrichment, dict) and isinstance(llm_enrichment.get("normalized_symptoms"), list):
        for s in llm_enrichment["normalized_symptoms"]:
            if isinstance(s, str) and s.strip().lower() not in seen_lower:
                normalized_symptoms.append(s.strip())
                seen_lower.add(s.strip().lower())

    structured_output: dict[str, Any] = {
        "patient_name": intake.patient_name,
        "age_years": intake.age,
        "age_months": age_months,
        "sex": intake.sex,
        "chief_complaint": intake.chief_complaint,
        "normalized_symptoms": normalized_symptoms,
        "onset": onset,
        "severity": severity,
        "duration": duration,
        "existing_conditions": intake.existing_conditions,
        "current_medications": intake.current_medications,
        "allergies": intake.allergies,
        "vitals": vitals_dict,
        "uploaded_report_included": bool(intake.uploaded_report_text),
        "uploaded_report_name": intake.uploaded_report_name,
        "missing_critical_info": missing_critical,
        "combined_clinical_text": combined_text,
    }

    return AgentExecutionResult(
        agent_name="Intake Agent",
        role="Structured Clinical Data Extraction & Normalization",
        system_prompt=INTAKE_SYSTEM_PROMPT,
        input_payload=intake.model_dump(),
        output_payload=structured_output,
        tool_calls=[
            {"tool": "clinical_nlp_symptom_normalizer", "extracted_count": len(normalized_symptoms)},
            {"tool": "missing_data_completeness_checker", "missing_count": len(missing_critical)},
        ],
        confidence_score=max(45.0, round(96.0 - len(missing_critical) * 8.0, 1)),
    )

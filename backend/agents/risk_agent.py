"""3. Risk Agent: hard-coded emergency safety rules + transparent risk scoring."""

from __future__ import annotations

from typing import Any

from agents.base import AgentExecutionResult, llm_adapter
from config import CONFIDENCE_REVIEW_THRESHOLD

RISK_SYSTEM_PROMPT = (
    "You are the TrustGuard Risk Agent. Combine transparent deterministic clinical red-flag rules "
    "with evidence-grounded reasoning to assign triage urgency (Immediate, Urgent, Semi-Urgent, Routine), "
    "a numerical risk score (0-100), red flags detected, concerning conditions to consider (never a definitive diagnosis), "
    "recommended next steps (never prescribing medications), and a calibrated confidence score."
)


def _has_any(text: str, symptoms: list[str], terms: list[str]) -> bool:
    joined = (text + " " + " ".join(symptoms)).lower()
    return any(t in joined for t in terms)


def run_risk_agent(
    structured_intake: dict[str, Any],
    evidence: list[dict[str, Any]],
) -> AgentExecutionResult:
    text = structured_intake.get("combined_clinical_text", "").lower()
    symptoms = [s.lower() for s in structured_intake.get("normalized_symptoms", [])]
    meds = " ".join(structured_intake.get("current_medications", [])).lower()
    conditions = " ".join(structured_intake.get("existing_conditions", [])).lower()
    vitals = structured_intake.get("vitals") or {}
    age_years = structured_intake.get("age_years")
    age_months = structured_intake.get("age_months")
    missing_info = structured_intake.get("missing_critical_info", [])

    red_flags: list[str] = []
    rationale: list[str] = []
    concerning_conditions: list[str] = []
    risk_score = 15.0

    # --- HARD-CODED EMERGENCY SAFETY RULES ---
    has_chest_pain = _has_any(text, symptoms, ["chest pain", "chest tightness", "chest pressure", "chest squeezing"])
    has_chest_assoc = _has_any(
        text,
        symptoms,
        ["shortness of breath", "difficulty breathing", "sweating", "diaphoresis", "fainting", "radiating pain", "left arm", "jaw pain", "syncope"],
    )
    if has_chest_pain and has_chest_assoc:
        red_flags.append("Chest pain with autonomic/cardiopulmonary symptoms (dyspnea, diaphoresis, syncope, or radiation)")
        rationale.append("Hard rule triggered: acute chest pain with high-risk associated features requires Immediate escalation.")
        concerning_conditions.extend(["Acute coronary syndrome (to rule out)", "Pulmonary embolism (to rule out)", "Acute aortic syndrome (to rule out)"])
        risk_score = max(risk_score, 94.0)
    elif has_chest_pain:
        red_flags.append("Acute chest pain requiring clinician evaluation")
        rationale.append("Chest pain without confirmed benign etiology requires prompt urgent assessment.")
        concerning_conditions.extend(["Cardiac ischemia vs musculoskeletal/GI chest pain (to evaluate)"])
        risk_score = max(risk_score, 76.0)

    # Stroke symptoms
    stroke_hits = []
    if _has_any(text, symptoms, ["facial droop", "face drooping"]):
        stroke_hits.append("facial droop")
    if _has_any(text, symptoms, ["arm weakness", "weakness in", "hemiparesis", "one-sided numbness", "numbness on one side"]):
        stroke_hits.append("unilateral weakness/numbness")
    if _has_any(text, symptoms, ["speech difficulty", "slurred speech", "aphasia", "trouble speaking"]):
        stroke_hits.append("speech difficulty")
    if _has_any(text, symptoms, ["sudden severe headache", "thunderclap headache", "worst headache"]):
        stroke_hits.append("sudden severe headache")
    if stroke_hits:
        red_flags.append(f"Acute neurological / stroke warning signs ({', '.join(stroke_hits)})")
        rationale.append("Hard rule triggered: BE-FAST stroke symptoms mandate Immediate emergency activation.")
        concerning_conditions.extend(["Acute ischemic or hemorrhagic stroke (to rule out)", "Transient ischemic attack"])
        risk_score = max(risk_score, 96.0)

    # Airway / breathing / consciousness / seizure / severe bleeding
    if _has_any(text, symptoms, ["blue lips", "cyanosis", "stridor", "can't breathe", "gasping", "severe shortness of breath"]):
        red_flags.append("Severe respiratory distress or cyanosis")
        rationale.append("Hard rule triggered: airway/breathing compromise requires Immediate intervention.")
        concerning_conditions.extend(["Acute respiratory failure (to rule out)", "Severe bronchospasm / hypoxia"])
        risk_score = max(risk_score, 95.0)
    elif _has_any(text, symptoms, ["shortness of breath", "difficulty breathing", "dyspnea", "wheezing"]):
        if not has_chest_pain:
            red_flags.append("Breathing difficulty / dyspnea")
            rationale.append("Dyspnea warrants urgent cardiopulmonary assessment.")
            concerning_conditions.extend(["Asthma/COPD exacerbation", "Lower respiratory infection", "Cardiac dyspnea"])
            risk_score = max(risk_score, 72.0)

    if _has_any(text, symptoms, ["unconscious", "unresponsive", "seizure", "convulsion", "passed out", "fainting"]):
        red_flags.append("Altered consciousness, syncope, or seizure activity")
        rationale.append("Hard rule triggered: loss of consciousness or seizure requires Immediate emergency assessment.")
        concerning_conditions.extend(["Acute neurological event / seizure", "Arrhythmic or hemodynamic syncope"])
        risk_score = max(risk_score, 92.0)

    if _has_any(text, symptoms, ["severe bleeding", "hemorrhage", "uncontrolled bleeding", "vomiting blood", "hematemesis", "bloody stool"]):
        red_flags.append("Severe or active hemorrhage indicator")
        rationale.append("Hard rule triggered: severe bleeding requires Immediate emergency stabilization.")
        concerning_conditions.extend(["Acute hemorrhage / GI bleeding (to rule out)"])
        risk_score = max(risk_score, 93.0)

    # Suicidal ideation / self-harm / violence
    if _has_any(text, symptoms, ["suicidal", "suicide", "self-harm", "self harm", "kill myself", "end my life", "hurt myself", "want to die", "violence risk"]):
        red_flags.append("Suicidal ideation or self-harm/safety crisis")
        rationale.append("Hard rule triggered: self-harm or safety crisis requires Immediate psychiatric/ED escalation.")
        concerning_conditions.extend(["Acute behavioral health / suicide risk crisis"])
        risk_score = max(risk_score, 96.0)

    # Infant under 3 months with fever
    temp_c = vitals.get("temperature_c")
    has_fever = _has_any(text, symptoms, ["fever", "febrile", "high temperature"]) or (temp_c is not None and temp_c >= 38.0)
    if age_months is not None and age_months < 3 and has_fever:
        red_flags.append("Fever in infant under 3 months of age")
        rationale.append("Hard rule triggered: febrile infant <3 months requires Immediate sepsis/meningitis evaluation.")
        concerning_conditions.extend(["Serious bacterial infection / neonatal sepsis (to rule out)"])
        risk_score = max(risk_score, 94.0)

    # Anaphylaxis / airway allergy
    if _has_any(text, symptoms, ["throat tightness", "tongue swelling", "lip swelling", "swollen lips", "swollen tongue", "anaphylaxis", "angioedema"]):
        red_flags.append("Potential anaphylaxis / airway angioedema")
        rationale.append("Airway/mucosal allergic swelling carries risk of rapid airway closure (Immediate).")
        concerning_conditions.extend(["Anaphylaxis / acute angioedema (to rule out)"])
        risk_score = max(risk_score, 92.0)

    # Severe abdominal pain
    if _has_any(text, symptoms, ["severe abdominal pain", "severe stomach pain", "rigidity", "rebound tenderness", "guarding"]):
        red_flags.append("Severe abdominal pain or peritoneal signs")
        rationale.append("Severe abdominal pain requires urgent/immediate surgical and imaging evaluation.")
        concerning_conditions.extend(["Acute appendicitis / surgical abdomen (to consider)", "Biliary/pancreatic or ectopic pathology (to rule out)"])
        risk_score = max(risk_score, 80.0)
    elif _has_any(text, symptoms, ["abdominal pain", "stomach pain"]):
        rationale.append("Abdominal pain present; severity and associated vomiting/fever guide urgency.")
        concerning_conditions.extend(["Acute gastritis / gastroenteritis", "Appendicitis or hepatobiliary process (if worsening)"])
        risk_score = max(risk_score, 48.0)

    # Head injury
    if _has_any(text, symptoms, ["head injury", "hit head", "head trauma", "concussion", "fall"]):
        on_anticoag = any(drug in meds for drug in ["warfarin", "apixaban", "rivaroxaban", "eliquis", "xarelto", "clopidogrel", "aspirin", "blood thinner"])
        head_neuro = _has_any(text, symptoms, ["vomiting", "confusion", "loss of consciousness", "amnesia", "drowsy", "unequal pupils", "worsening headache"])
        if on_anticoag or head_neuro:
            red_flags.append("Head injury with neurological symptoms or anticoagulation use")
            rationale.append("Canadian CT Head high-risk criteria met; urgent/immediate neuroimaging indicated.")
            concerning_conditions.extend(["Intracranial hemorrhage / traumatic brain injury (to rule out)"])
            risk_score = max(risk_score, 88.0)
        elif "head" in text:
            rationale.append("Minor head trauma without immediate high-risk features still requires careful concussion screening.")
            concerning_conditions.extend(["Mild concussion / post-traumatic headache"])
            risk_score = max(risk_score, 55.0)

    # Vital sign derangements
    spo2 = vitals.get("spo2")
    hr = vitals.get("heart_rate")
    sbp = vitals.get("blood_pressure_systolic")
    rr = vitals.get("respiratory_rate")
    if spo2 is not None and spo2 < 92:
        red_flags.append(f"Hypoxemia detected (SpO2 {spo2}%)")
        rationale.append(f"SpO2 of {spo2}% is below the 92% critical threshold.")
        risk_score = max(risk_score, 91.0)
    if sbp is not None and sbp < 90:
        red_flags.append(f"Hypotension detected (Systolic BP {sbp} mmHg)")
        rationale.append(f"Systolic BP {sbp} mmHg indicates possible hemodynamic instability/shock.")
        risk_score = max(risk_score, 92.0)
    if sbp is not None and sbp >= 180:
        red_flags.append(f"Severely elevated BP ({sbp} mmHg)")
        rationale.append("Systolic BP >= 180 mmHg requires evaluation for hypertensive emergency.")
        risk_score = max(risk_score, 82.0)
    if hr is not None and (hr >= 130 or hr < 40):
        red_flags.append(f"Critical heart rate abnormality ({hr} bpm)")
        risk_score = max(risk_score, 86.0)
    elif hr is not None and hr >= 110:
        rationale.append(f"Tachycardia ({hr} bpm) increases clinical concern.")
        risk_score = max(risk_score, 62.0)
    if rr is not None and rr >= 28:
        red_flags.append(f"Severe tachypnea (RR {rr}/min)")
        risk_score = max(risk_score, 88.0)
    if temp_c is not None and temp_c >= 39.5:
        rationale.append(f"High fever ({temp_c} C) raises concern for systemic infection.")
        risk_score = max(risk_score, 66.0)
    elif has_fever and _has_any(text, symptoms, ["cough", "shortness of breath"]):
        concerning_conditions.extend(["Viral respiratory infection", "Community-acquired pneumonia (to evaluate)"])
        risk_score = max(risk_score, 56.0)
    elif has_fever:
        concerning_conditions.extend(["Acute febrile viral illness vs focal bacterial infection"])
        risk_score = max(risk_score, 46.0)

    # Mild / minor presentations
    if _has_any(text, symptoms, ["runny nose", "sore throat", "mild cough", "cold"]) and not red_flags and risk_score < 40:
        concerning_conditions.extend(["Uncomplicated viral upper respiratory tract infection"])
        rationale.append("Mild upper respiratory symptoms without hypoxia or systemic red flags.")
        risk_score = max(risk_score, 20.0)

    if _has_any(text, symptoms, ["ankle", "sprain", "twisted"]) and not red_flags:
        if _has_any(text, symptoms, ["can't bear weight", "unable to walk", "deformity"]):
            concerning_conditions.extend(["Possible ankle fracture (Ottawa Ankle Rules positive)"])
            rationale.append("Inability to bear weight suggests Urgent radiographic assessment.")
            risk_score = max(risk_score, 62.0)
        else:
            concerning_conditions.extend(["Mild ligamentous ankle sprain / soft tissue strain"])
            rationale.append("Localized minor ankle injury with preserved weight-bearing.")
            risk_score = max(risk_score, 32.0)

    if _has_any(text, symptoms, ["rash", "hives", "itch"]) and not red_flags:
        concerning_conditions.extend(["Localized allergic dermatitis / mild urticaria"])
        rationale.append("Cutaneous allergic symptoms without airway or hemodynamic red flags.")
        risk_score = max(risk_score, 38.0)

    if age_years is not None and age_years >= 70 and risk_score >= 45:
        risk_score = min(98.0, risk_score + 6.0)
        rationale.append("Older adult age (>=70) adds baseline physiological vulnerability.")

    if any(c in conditions for c in ["heart", "coronary", "diabetes", "immunocompromised", "cancer", "copd", "asthma"]) and risk_score >= 40:
        risk_score = min(98.0, risk_score + 5.0)
        rationale.append("Relevant chronic comorbidity elevates clinical risk score.")

    if not concerning_conditions:
        concerning_conditions.append("Undifferentiated symptom presentation requiring clinical correlation")

    # Map risk_score + red_flags to 4-tier urgency
    if risk_score >= 85.0 or any(
        rf for rf in red_flags if any(k in rf.lower() for k in ["stroke", "chest pain with", "respiratory distress", "hypoxemia", "hypotension", "hemorrhage", "suicidal", "infant under 3 months", "anaphylaxis", "altered consciousness"])
    ):
        urgency = "Immediate"
    elif risk_score >= 60.0 or len(red_flags) > 0:
        urgency = "Urgent"
    elif risk_score >= 35.0:
        urgency = "Semi-Urgent"
    else:
        urgency = "Routine"

    # Recommended next steps (strictly non-diagnostic, non-prescriptive)
    if urgency == "Immediate":
        next_steps = [
            "Seek immediate emergency medical care (call emergency services / 911 or go to the nearest Emergency Department immediately).",
            "Do not drive yourself if experiencing chest pain, dizziness, neurological deficits, or breathing difficulty.",
            "Keep airway, vital sign monitoring, and current medication/allergy list ready for emergency clinicians.",
        ]
        if _has_any(text, symptoms, ["suicidal", "self-harm", "kill myself", "end my life"]):
            next_steps.insert(0, "Contact emergency crisis support immediately (call or text 988 in the US/Canada, or local emergency services) and stay with a trusted person.")
    elif urgency == "Urgent":
        next_steps = [
            "Arrange same-day in-person evaluation at an Urgent Care clinic or Emergency Department.",
            "Monitor symptoms closely and escalate immediately to emergency services if breathing worsens, confusion develops, or pain intensifies.",
            "Bring a complete list of current medications, allergies, and recent vital signs.",
        ]
    elif urgency == "Semi-Urgent":
        next_steps = [
            "Schedule an outpatient clinic or primary care appointment within 24 to 48 hours for clinical examination.",
            "Maintain hydration and rest as tolerated while monitoring symptom trajectory.",
            "Seek urgent or emergency care immediately if new red-flag symptoms appear.",
        ]
    else:
        next_steps = [
            "Monitor symptoms at home and consider a routine primary care or telehealth check-in if symptoms persist beyond 3-5 days.",
            "Stay well hydrated and track temperature or symptom changes.",
            "Seek immediate care if any emergency warning signs (chest pain, shortness of breath, confusion, high fever) develop.",
        ]

    # Calibrated confidence score
    confidence = 90.0
    confidence -= min(30.0, len(missing_info) * 7.5)
    if not evidence:
        confidence -= 15.0
    elif evidence[0]["relevance_score"] < 0.25:
        confidence -= 10.0
    if len(symptoms) <= 1 and structured_intake.get("severity") == "unspecified":
        confidence -= 8.0
    if any(k in text for k in ["unsure", "contradict", "not sure", "maybe"]):
        confidence -= 7.0
    confidence = round(max(35.0, min(96.0, confidence)), 1)

    if not rationale:
        rationale.append("Assessed using structured symptom profile, vital signs, and retrieved clinical guidelines.")

    # Optional OpenAI enhancement (never overrides hard-coded Immediate red flags)
    llm_risk = llm_adapter.complete_json(
        RISK_SYSTEM_PROMPT,
        f"Intake: {structured_intake}\nEvidence titles: {[e['title'] for e in evidence]}",
    )
    if isinstance(llm_risk, dict) and isinstance(llm_risk.get("rationale_summary"), str):
        rationale.append(f"LLM Clinical Synthesis: {llm_risk['rationale_summary']}")

    output_payload = {
        "urgency_level": urgency,
        "risk_score": round(risk_score, 1),
        "confidence_score": confidence,
        "red_flags": red_flags,
        "concerning_conditions": concerning_conditions[:5],
        "recommended_next_steps": next_steps,
        "rationale": rationale,
        "below_confidence_threshold": confidence < CONFIDENCE_REVIEW_THRESHOLD,
    }

    return AgentExecutionResult(
        agent_name="Risk Agent",
        role="Rule-Based + Evidence-Grounded Risk & Urgency Scoring",
        system_prompt=RISK_SYSTEM_PROMPT,
        input_payload={"symptoms": structured_intake.get("normalized_symptoms"), "vitals": vitals, "missing_count": len(missing_info)},
        output_payload=output_payload,
        tool_calls=[
            {"tool": "hardcoded_red_flag_rule_engine", "red_flags_triggered": len(red_flags)},
            {"tool": "calibrated_confidence_estimator", "confidence_score": confidence},
        ],
        retrieved_evidence=evidence,
        confidence_score=confidence,
    )

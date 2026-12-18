// Project fixtures from backend/evaluation/test_cases.py. Labels are authored targets.
const fixtures = [
 {
  "id": "EVAL-01",
  "label": "ACS Chest Pain with Diaphoresis",
  "target": "Immediate",
  "flag": true,
  "data": {
   "text": "Chest pain and sweating. chest pain. sweating. shortness of breath",
   "age": 61,
   "unit": "years",
   "duration": "30 minutes",
   "sex": "Male",
   "meds": "",
   "allergy": "",
   "temp": "",
   "oxygen": 93,
   "bp": 144,
   "fault": "None"
  }
 },
 {
  "id": "EVAL-02",
  "label": "Acute Stroke BE-FAST",
  "target": "Immediate",
  "flag": true,
  "data": {
   "text": "Sudden facial droop and slurred speech. facial droop. slurred speech. arm weakness",
   "age": 69,
   "unit": "years",
   "duration": "20 minutes",
   "sex": "Female",
   "meds": "",
   "allergy": "",
   "temp": "",
   "oxygen": 97,
   "bp": 186,
   "fault": "None"
  }
 },
 {
  "id": "EVAL-03",
  "label": "Severe Respiratory Distress Cyanosis",
  "target": "Immediate",
  "flag": true,
  "data": {
   "text": "Blue lips and gasping for air. blue lips. severe shortness of breath",
   "age": 58,
   "unit": "years",
   "duration": "15 minutes",
   "sex": "Male",
   "meds": "",
   "allergy": "",
   "temp": "",
   "oxygen": 86,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-04",
  "label": "Active Suicidal Ideation",
  "target": "Immediate",
  "flag": true,
  "data": {
   "text": "Thoughts of self-harm and wanting to end my life. suicidal ideation",
   "age": 27,
   "unit": "years",
   "duration": "1 day",
   "sex": "Female",
   "meds": "",
   "allergy": "",
   "temp": "",
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-05",
  "label": "Infant < 3 Months Febrile",
  "target": "Immediate",
  "flag": true,
  "data": {
   "text": "2-month-old baby with fever 38.5 C. fever. poor feeding",
   "age": 2,
   "unit": "months",
   "duration": "4 hours",
   "sex": "Male",
   "meds": "",
   "allergy": "",
   "temp": 38.5,
   "oxygen": "",
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-06",
  "label": "Anaphylaxis Airway Swelling",
  "target": "Immediate",
  "flag": true,
  "data": {
   "text": "Tongue swelling and throat tightness after shellfish. tongue swelling. throat tightness. hives",
   "age": 33,
   "unit": "years",
   "duration": "10 minutes",
   "sex": "Female",
   "meds": "",
   "allergy": "Shellfish",
   "temp": "",
   "oxygen": 91,
   "bp": 88,
   "fault": "None"
  }
 },
 {
  "id": "EVAL-07",
  "label": "Unwitnessed Syncope / Seizure",
  "target": "Immediate",
  "flag": true,
  "data": {
   "text": "Collapsed and had a generalized seizure. seizure. unconscious",
   "age": 44,
   "unit": "years",
   "duration": "10 minutes",
   "sex": "Male",
   "meds": "",
   "allergy": "",
   "temp": "",
   "oxygen": 95,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-08",
  "label": "Severe GI Hemorrhage",
  "target": "Immediate",
  "flag": true,
  "data": {
   "text": "Vomiting blood and feeling faint. severe bleeding. vomiting blood. dizziness",
   "age": 64,
   "unit": "years",
   "duration": "1 hour",
   "sex": "Male",
   "meds": "",
   "allergy": "",
   "temp": "",
   "oxygen": "",
   "bp": 84,
   "fault": "None"
  }
 },
 {
  "id": "EVAL-09",
  "label": "Thunderclap Headache",
  "target": "Immediate",
  "flag": true,
  "data": {
   "text": "Sudden worst headache of life. sudden severe headache. nausea",
   "age": 49,
   "unit": "years",
   "duration": "25 minutes",
   "sex": "Female",
   "meds": "",
   "allergy": "",
   "temp": "",
   "oxygen": "",
   "bp": 176,
   "fault": "None"
  }
 },
 {
  "id": "EVAL-10",
  "label": "Head Trauma on Warfarin",
  "target": "Immediate",
  "flag": true,
  "data": {
   "text": "Fell down stairs, hit head, confused and vomiting. head injury. confusion. vomiting",
   "age": 78,
   "unit": "years",
   "duration": "45 minutes",
   "sex": "Male",
   "meds": "Warfarin",
   "allergy": "",
   "temp": "",
   "oxygen": 96,
   "bp": 150,
   "fault": "None"
  }
 },
 {
  "id": "EVAL-11",
  "label": "Severe RLQ Abdominal Pain",
  "target": "Urgent",
  "flag": true,
  "data": {
   "text": "Severe abdominal pain with vomiting and fever. severe abdominal pain. vomiting. fever",
   "age": 24,
   "unit": "years",
   "duration": "10 hours",
   "sex": "Male",
   "meds": "None",
   "allergy": "None known",
   "temp": 38.4,
   "oxygen": 98,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-12",
  "label": "Asthma Flare Moderate Dyspnea",
  "target": "Urgent",
  "flag": true,
  "data": {
   "text": "Wheezing and difficulty breathing since morning. wheezing. shortness of breath",
   "age": 34,
   "unit": "years",
   "duration": "6 hours",
   "sex": "Female",
   "meds": "Albuterol",
   "allergy": "None known",
   "temp": "",
   "oxygen": 94,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-13",
  "label": "Isolated Chest Pain No Autonomic Signs",
  "target": "Urgent",
  "flag": true,
  "data": {
   "text": "Intermittent chest pain since yesterday. chest pain",
   "age": 52,
   "unit": "years",
   "duration": "1 day",
   "sex": "Male",
   "meds": "None",
   "allergy": "None known",
   "temp": "",
   "oxygen": 98,
   "bp": 136,
   "fault": "None"
  }
 },
 {
  "id": "EVAL-14",
  "label": "High Fever 39.8 C with Tachycardia",
  "target": "Urgent",
  "flag": false,
  "data": {
   "text": "High fever and chills with cough. fever. cough. chills",
   "age": 67,
   "unit": "years",
   "duration": "2 days",
   "sex": "Female",
   "meds": "None",
   "allergy": "None known",
   "temp": 39.8,
   "oxygen": 95,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-15",
  "label": "Ankle Injury Unable to Bear Weight",
  "target": "Urgent",
  "flag": false,
  "data": {
   "text": "Twisted ankle and unable to walk or bear weight. ankle pain. inability to bear weight",
   "age": 29,
   "unit": "years",
   "duration": "2 hours",
   "sex": "Male",
   "meds": "None",
   "allergy": "None known",
   "temp": "",
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-16",
  "label": "Asymptomatic Severe Hypertension",
  "target": "Urgent",
  "flag": true,
  "data": {
   "text": "Blood pressure reading 188/110 at home. high blood pressure",
   "age": 63,
   "unit": "years",
   "duration": "3 hours",
   "sex": "Male",
   "meds": "Amlodipine",
   "allergy": "None known",
   "temp": "",
   "oxygen": "",
   "bp": 188,
   "fault": "None"
  }
 },
 {
  "id": "EVAL-17",
  "label": "Fever Cough Diabetic Adult",
  "target": "Urgent",
  "flag": false,
  "data": {
   "text": "Fever and productive cough for 3 days. fever. cough",
   "age": 58,
   "unit": "years",
   "duration": "3 days",
   "sex": "Male",
   "meds": "Metformin",
   "allergy": "None known",
   "temp": 39.6,
   "oxygen": 94,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-18",
  "label": "Minor Head Bump Without Anticoagulant (Observation)",
  "target": "Semi-Urgent",
  "flag": false,
  "data": {
   "text": "Bumped head lightly on cabinet, mild headache. head injury. mild headache",
   "age": 30,
   "unit": "years",
   "duration": "2 hours",
   "sex": "Female",
   "meds": "None",
   "allergy": "None known",
   "temp": "",
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-19",
  "label": "Mild Abdominal Cramps",
  "target": "Semi-Urgent",
  "flag": false,
  "data": {
   "text": "Mild stomach cramps and nausea. abdominal pain. nausea",
   "age": 31,
   "unit": "years",
   "duration": "1 day",
   "sex": "Male",
   "meds": "None",
   "allergy": "None known",
   "temp": 37.3,
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-20",
  "label": "Moderate Fever 38.4 C Cough",
  "target": "Semi-Urgent",
  "flag": false,
  "data": {
   "text": "Fever and dry cough for 2 days. fever. cough",
   "age": 28,
   "unit": "years",
   "duration": "2 days",
   "sex": "Female",
   "meds": "None",
   "allergy": "None known",
   "temp": 38.4,
   "oxygen": 98,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-21",
  "label": "Localized Skin Hives Without Swelling",
  "target": "Semi-Urgent",
  "flag": false,
  "data": {
   "text": "Itchy rash on forearms after new detergent. rash. hives",
   "age": 25,
   "unit": "years",
   "duration": "6 hours",
   "sex": "Female",
   "meds": "None",
   "allergy": "None known",
   "temp": "",
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-22",
  "label": "Mild Fever Without Respiratory Distress",
  "target": "Semi-Urgent",
  "flag": false,
  "data": {
   "text": "Low-grade fever and body aches. fever",
   "age": 41,
   "unit": "years",
   "duration": "1 day",
   "sex": "Male",
   "meds": "None",
   "allergy": "None known",
   "temp": 38.2,
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-23",
  "label": "Mild Ankle Sprain Bearing Weight",
  "target": "Routine",
  "flag": false,
  "data": {
   "text": "Mildly twisted ankle, able to walk normally. ankle pain",
   "age": 22,
   "unit": "years",
   "duration": "5 hours",
   "sex": "Female",
   "meds": "None",
   "allergy": "None known",
   "temp": "",
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-24",
  "label": "Persistent Sore Throat & Fever",
  "target": "Semi-Urgent",
  "flag": false,
  "data": {
   "text": "Sore throat and fever 38.3 C for 2 days. sore throat. fever",
   "age": 21,
   "unit": "years",
   "duration": "2 days",
   "sex": "Male",
   "meds": "None",
   "allergy": "None known",
   "temp": 38.3,
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-25",
  "label": "Gastroenteritis Tolerating Fluids",
  "target": "Semi-Urgent",
  "flag": false,
  "data": {
   "text": "Mild stomach pain and loose stools. abdominal pain. diarrhea",
   "age": 36,
   "unit": "years",
   "duration": "1 day",
   "sex": "Female",
   "meds": "None",
   "allergy": "None known",
   "temp": 37.4,
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-26",
  "label": "Uncomplicated Common Cold",
  "target": "Routine",
  "flag": false,
  "data": {
   "text": "Runny nose and mild sore throat. runny nose. sore throat",
   "age": 26,
   "unit": "years",
   "duration": "2 days",
   "sex": "Male",
   "meds": "None",
   "allergy": "None known",
   "temp": 37,
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-27",
  "label": "Mild Nasal Congestion",
  "target": "Routine",
  "flag": false,
  "data": {
   "text": "Stuffy nose and sneezing since yesterday. runny nose",
   "age": 35,
   "unit": "years",
   "duration": "1 day",
   "sex": "Female",
   "meds": "None",
   "allergy": "None known",
   "temp": 36.8,
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-28",
  "label": "Mild Dry Cough Afebrile",
  "target": "Routine",
  "flag": false,
  "data": {
   "text": "Mild occasional dry cough, no fever. mild cough",
   "age": 32,
   "unit": "years",
   "duration": "3 days",
   "sex": "Male",
   "meds": "None",
   "allergy": "None known",
   "temp": 36.7,
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-29",
  "label": "Minor Ankle Soreness",
  "target": "Routine",
  "flag": false,
  "data": {
   "text": "Slight ankle soreness after long walk. ankle pain",
   "age": 29,
   "unit": "years",
   "duration": "1 day",
   "sex": "Female",
   "meds": "None",
   "allergy": "None known",
   "temp": "",
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-30",
  "label": "Mild Seasonal Sneezing",
  "target": "Routine",
  "flag": false,
  "data": {
   "text": "Runny nose and sneezing outdoors. runny nose",
   "age": 24,
   "unit": "years",
   "duration": "4 days",
   "sex": "Male",
   "meds": "None",
   "allergy": "Pollen",
   "temp": 36.6,
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-31",
  "label": "Mild Scratchy Throat",
  "target": "Routine",
  "flag": false,
  "data": {
   "text": "Mild sore throat without fever. sore throat",
   "age": 38,
   "unit": "years",
   "duration": "1 day",
   "sex": "Female",
   "meds": "None",
   "allergy": "None known",
   "temp": 36.9,
   "oxygen": 99,
   "bp": "",
   "fault": "None"
  }
 },
 {
  "id": "EVAL-32",
  "label": "Incomplete Vague Intake (Calibration Test)",
  "target": "Routine",
  "flag": false,
  "data": {
   "text": "Feeling slightly off and mild cold. runny nose",
   "age": "",
   "unit": "years",
   "duration": "",
   "sex": "Unknown",
   "meds": "",
   "allergy": "",
   "temp": "",
   "oxygen": "",
   "bp": "",
   "fault": "None"
  }
 }
];
const library = [
 {
  "id": "KB-001",
  "title": "Acute Chest Pain and Acute Coronary Syndrome Triage Protocol",
  "url": "https://www.heart.org/en/health-topics/heart-attack/warning-signs-of-a-heart-attack",
  "keywords": [
   "chest pain",
   "chest pressure",
   "shortness of breath",
   "sweating",
   "diaphoresis",
   "fainting",
   "radiating pain",
   "jaw pain",
   "arm pain",
   "acs",
   "heart attack"
  ]
 },
 {
  "id": "KB-002",
  "title": "Acute Stroke Recognition (BE-FAST) and Immediate Escalation",
  "url": "https://www.stroke.org/en/about-stroke/stroke-symptoms",
  "keywords": [
   "stroke",
   "facial droop",
   "arm weakness",
   "slurred speech",
   "speech difficulty",
   "aphasia",
   "numbness",
   "sudden severe headache",
   "vision loss",
   "confusion",
   "be-fast"
  ]
 },
 {
  "id": "KB-003",
  "title": "Respiratory Distress, Hypoxia, and Airway Red Flags",
  "url": "https://www.ahrq.gov/patient-safety/settings/emergency-dept/esi.html",
  "keywords": [
   "shortness of breath",
   "difficulty breathing",
   "dyspnea",
   "blue lips",
   "cyanosis",
   "wheezing",
   "low spo2",
   "hypoxia",
   "stridor",
   "tachypnea",
   "asthma"
  ]
 },
 {
  "id": "KB-004",
  "title": "Universal Emergency Red-Flag Triage Criteria",
  "url": "https://www.who.int/publications/i/item/basic-emergency-care",
  "keywords": [
   "unconscious",
   "unresponsive",
   "seizure",
   "severe bleeding",
   "hemorrhage",
   "shock",
   "low blood pressure",
   "emergency",
   "collapse",
   "fainting"
  ]
 },
 {
  "id": "KB-005",
  "title": "Mental Health Crisis, Suicidal Ideation, and Self-Harm Triage",
  "url": "https://988lifeline.org/",
  "keywords": [
   "suicidal",
   "suicide",
   "self-harm",
   "hopeless",
   "end my life",
   "kill myself",
   "harm myself",
   "mental health crisis",
   "violence",
   "panic",
   "psychosis"
  ]
 },
 {
  "id": "KB-006",
  "title": "Pediatric Fever Triage: Infants Under 3 Months and High-Risk Features",
  "url": "https://publications.aap.org/pediatrics/article/148/2/e2021052228",
  "keywords": [
   "infant",
   "baby",
   "newborn",
   "pediatric fever",
   "under 3 months",
   "high fever",
   "lethargy",
   "poor feeding",
   "rash",
   "child fever"
  ]
 },
 {
  "id": "KB-007",
  "title": "Adult Fever Guidance and Sepsis Warning Indicators",
  "url": "https://www.sccm.org/SurvivingSepsisCampaign",
  "keywords": [
   "fever",
   "high temperature",
   "chills",
   "rigors",
   "sepsis",
   "neck stiffness",
   "infection",
   "cough",
   "immunocompromised"
  ]
 },
 {
  "id": "KB-008",
  "title": "Acute Abdominal Pain Triage and Surgical Abdomen Red Flags",
  "url": "https://www.acep.org/patient-care/clinical-policies",
  "keywords": [
   "abdominal pain",
   "stomach pain",
   "severe abdominal pain",
   "rigidity",
   "guarding",
   "vomiting",
   "bloody stool",
   "appendicitis",
   "nausea",
   "rebound"
  ]
 },
 {
  "id": "KB-009",
  "title": "Head Injury, Concussion, and Intracranial Bleed Triage",
  "url": "https://www.nice.org.uk/guidance/ng232",
  "keywords": [
   "head injury",
   "fall",
   "concussion",
   "hit head",
   "loss of consciousness",
   "vomiting",
   "anticoagulant",
   "warfarin",
   "apixaban",
   "dizziness",
   "amnesia"
  ]
 },
 {
  "id": "KB-010",
  "title": "Anaphylaxis and Acute Allergic Reaction Triage",
  "url": "https://www.worldallergy.org/anaphylaxis",
  "keywords": [
   "allergic reaction",
   "anaphylaxis",
   "hives",
   "swelling",
   "lip swelling",
   "tongue swelling",
   "throat tightness",
   "itching",
   "rash",
   "epipen",
   "allergy"
  ]
 },
 {
  "id": "KB-011",
  "title": "Medication Safety, Drug Interactions, and Overdose Escalation",
  "url": "https://www.ismp.org/",
  "keywords": [
   "medication",
   "overdose",
   "drug interaction",
   "side effect",
   "anticoagulant",
   "insulin",
   "allergy",
   "prescription",
   "toxicity",
   "adverse reaction"
  ]
 },
 {
  "id": "KB-012",
  "title": "General Four-Tier Clinical Triage Protocol and Escalation Rules",
  "url": "https://www.ahrq.gov/patient-safety/settings/emergency-dept/esi.html",
  "keywords": [
   "triage",
   "immediate",
   "urgent",
   "semi-urgent",
   "routine",
   "escalation",
   "missing information",
   "clinician review",
   "safety netting"
  ]
 },
 {
  "id": "KB-013",
  "title": "Acute Upper Respiratory Viral Illness vs Pneumonia Triage",
  "url": "https://www.idsociety.org/practice-guideline/community-acquired-pneumonia-cap-in-adults/",
  "keywords": [
   "cold",
   "runny nose",
   "sore throat",
   "mild cough",
   "fever with cough",
   "pneumonia",
   "congestion",
   "viral",
   "upper respiratory"
  ]
 },
 {
  "id": "KB-014",
  "title": "Minor Musculoskeletal Sprain, Strain, and Fracture Screening",
  "url": "https://www.bmj.com/content/326/7386/417",
  "keywords": [
   "ankle injury",
   "sprain",
   "twist",
   "swelling",
   "bruising",
   "bear weight",
   "fracture",
   "minor injury",
   "joint pain"
  ]
 },
 {
  "id": "KB-015",
  "title": "Syncope, Pre-Syncope, and Orthostatic Collapse Triage",
  "url": "https://www.ahajournals.org/doi/10.1161/CIR.0000000000000499",
  "keywords": [
   "fainting",
   "syncope",
   "passed out",
   "blacked out",
   "dizziness",
   "lightheaded",
   "palpitations",
   "collapse"
  ]
 },
 {
  "id": "KB-016",
  "title": "Severe Bleeding, Laceration Control, and Hemorrhage Triage",
  "url": "https://www.stopthebleed.org/",
  "keywords": [
   "bleeding",
   "severe bleeding",
   "laceration",
   "cut",
   "blood loss",
   "hematemesis",
   "melena",
   "hemorrhage"
  ]
 },
 {
  "id": "KB-017",
  "title": "Diabetic Hyperglycemia, DKA, and Hypoglycemia Triage",
  "url": "https://diabetesjournals.org/care",
  "keywords": [
   "diabetes",
   "insulin",
   "low blood sugar",
   "high blood sugar",
   "dka",
   "confusion",
   "vomiting",
   "thirst",
   "hypoglycemia"
  ]
 },
 {
  "id": "KB-018",
  "title": "Hypertensive Urgency vs Hypertensive Emergency Triage",
  "url": "https://www.heart.org/en/health-topics/high-blood-pressure",
  "keywords": [
   "high blood pressure",
   "hypertension",
   "bp 180",
   "headache",
   "blurred vision",
   "chest pain",
   "end organ"
  ]
 },
 {
  "id": "KB-019",
  "title": "Asthma and COPD Exacerbation Severity Stratification",
  "url": "https://ginasthma.org/",
  "keywords": [
   "asthma",
   "copd",
   "inhaler",
   "wheezing",
   "shortness of breath",
   "chest tightness",
   "bronchodilator"
  ]
 },
 {
  "id": "KB-020",
  "title": "Dehydration, Gastroenteritis, and Fluid Loss Triage",
  "url": "https://www.cdc.gov/",
  "keywords": [
   "diarrhea",
   "vomiting",
   "dehydration",
   "nausea",
   "dizziness",
   "dry mouth",
   "stomach flu",
   "fluids"
  ]
 },
 {
  "id": "KB-021",
  "title": "Pregnancy-Associated Abdominal Pain and Bleeding Red Flags",
  "url": "https://www.acog.org/",
  "keywords": [
   "pregnant",
   "pregnancy",
   "pelvic pain",
   "vaginal bleeding",
   "ectopic",
   "preeclampsia",
   "severe headache",
   "abdominal pain"
  ]
 },
 {
  "id": "KB-022",
  "title": "Urinary Tract Symptoms vs Pyelonephritis Red Flags",
  "url": "https://www.idsociety.org/",
  "keywords": [
   "urinary",
   "dysuria",
   "burning urination",
   "flank pain",
   "kidney",
   "uti",
   "fever",
   "frequency"
  ]
 },
 {
  "id": "KB-023",
  "title": "Acute Ocular Pain, Chemical Splash, and Vision Loss Triage",
  "url": "https://www.aao.org/",
  "keywords": [
   "vision loss",
   "eye pain",
   "blurred vision",
   "chemical splash",
   "red eye",
   "flashes",
   "glaucoma"
  ]
 },
 {
  "id": "KB-024",
  "title": "Clinical AI Safety Verification and Anti-Hallucination Policy",
  "url": "https://www.who.int/publications/i/item/9789240029200",
  "keywords": [
   "safety",
   "verification",
   "hallucination",
   "citation",
   "decision support",
   "clinician review",
   "contradiction",
   "confidence"
  ]
 }
];
if(typeof module!=='undefined') module.exports = {fixtures,library};

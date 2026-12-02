export type UserRole = "Patient" | "Nurse" | "Clinician" | "Administrator";
export type UrgencyLevel = "Immediate" | "Urgent" | "Semi-Urgent" | "Routine";
export type SafetyStatus = "PASSED" | "PASSED_WITH_WARNINGS" | "NEEDS_HUMAN_REVIEW" | "BLOCKED_UNSAFE";

export interface User {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  specialty: string;
}

export interface DemoAccount {
  username: string;
  password: string;
  full_name: string;
  role: UserRole;
  specialty: string;
}

export interface VitalSigns {
  heart_rate?: number | null;
  blood_pressure_systolic?: number | null;
  blood_pressure_diastolic?: number | null;
  respiratory_rate?: number | null;
  temperature_c?: number | null;
  spo2?: number | null;
}

export interface IntakePayload {
  patient_name: string;
  chief_complaint: string;
  symptoms: string[];
  duration: string;
  age?: number | null;
  age_months?: number | null;
  sex: string;
  existing_conditions: string[];
  current_medications: string[];
  allergies: string[];
  vitals?: VitalSigns | null;
  additional_notes: string;
  uploaded_report_text?: string | null;
  uploaded_report_name?: string | null;
}

export interface EvidenceCitation {
  doc_id: string;
  title: string;
  category: string;
  source: string;
  source_url: string;
  effective_date: string;
  passage: string;
  relevance_score: number;
}

export interface SafetyFinding {
  check_name: string;
  passed: boolean;
  severity: "info" | "warning" | "critical";
  detail: string;
}

export interface ExplanationOutput {
  short_summary: string;
  why_urgency_selected: string;
  influencing_symptoms: string[];
  red_flags_explained: string[];
  supporting_evidence_summary: string;
  missing_information_impact: string;
  next_steps: string[];
  clinician_detailed_reasoning: string;
  disclaimer: string;
}

export interface ClinicianReview {
  review_id: string;
  action: "pending" | "approved" | "modified" | "rejected" | "more_info_requested" | "resolved";
  reviewer_name: string;
  original_urgency: UrgencyLevel;
  final_urgency: UrgencyLevel;
  clinical_notes: string;
  requested_info: string;
  updated_at: string;
}

export interface AuditLogEntry {
  id: number;
  event_id: string;
  timestamp: string;
  case_id: string;
  agent_name: string;
  step_order: number;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  tool_calls: Array<Record<string, unknown>>;
  retrieved_evidence: EvidenceCitation[];
  confidence_score: number | null;
  safety_status: string | null;
  human_decision: string | null;
  final_outcome: string | null;
}

export interface TriageCase {
  case_id: string;
  patient_name: string;
  submitted_by: string;
  submitted_role: string;
  created_at: string;
  updated_at: string;
  status: string;
  intake_raw: IntakePayload;
  intake_structured: Record<string, unknown>;
  urgency_level: UrgencyLevel;
  risk_score: number;
  confidence_score: number;
  safety_status: SafetyStatus;
  requires_human_review: boolean;
  red_flags: string[];
  missing_info: string[];
  concerning_conditions: string[];
  recommended_steps: string[];
  evidence: EvidenceCitation[];
  safety_findings: SafetyFinding[];
  explanation: ExplanationOutput;
  processing_time_ms: number;
  model_mode: string;
  clinician_review?: ClinicianReview | null;
  agent_trace?: AuditLogEntry[];
}

export interface KnowledgeItem {
  doc_id: string;
  title: string;
  category: string;
  content: string;
  source: string;
  source_url: string;
  effective_date: string;
  keywords: string[];
}

export interface AnalyticsSummary {
  total_cases: number;
  average_risk_score: number;
  average_confidence: number;
  escalation_rate_pct: number;
  clinician_override_rate_pct: number;
  avg_processing_time_ms: number;
  urgency_distribution: Array<{ name: string; count: number }>;
  safety_outcomes: Array<{ name: string; count: number }>;
  top_symptoms: Array<{ symptom: string; count: number }>;
}

export interface EvaluationMetrics {
  triage_accuracy_pct: number;
  red_flag_recall_pct: number;
  false_escalation_rate_pct: number;
  hallucination_rate_pct: number;
  evidence_grounding_score_pct: number;
  confidence_calibration_pct: number;
  avg_processing_time_ms: number;
  clinician_override_rate_pct: number;
  safety_block_effectiveness_pct: number;
}

export interface EvaluationBenchmark {
  total_test_cases: number;
  baseline: EvaluationMetrics;
  trustguard: EvaluationMetrics;
  cases: Array<{
    case_id: string;
    title: string;
    expected_urgency: string;
    expected_red_flag: boolean;
    baseline_urgency: string;
    trustguard_urgency: string;
    trustguard_safety_status: string;
    trustguard_confidence: number;
    trustguard_correct: boolean;
    baseline_correct: boolean;
  }>;
}

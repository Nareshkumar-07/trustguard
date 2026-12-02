import type {
  AnalyticsSummary,
  AuditLogEntry,
  DemoAccount,
  EvaluationBenchmark,
  IntakePayload,
  KnowledgeItem,
  TriageCase,
  UrgencyLevel,
  User,
} from "./types";

const API_BASE = "/api";

function getToken(): string | null {
  return localStorage.getItem("trustguard_token");
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      msg = err.detail || msg;
    } catch {
      // ignore parse failure
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () =>
    request<{ status: string; mock_mode: boolean; knowledge_base_count: number; disclaimer: string }>("/health"),

  getDemoAccounts: () => request<DemoAccount[]>("/auth/demo-accounts"),

  login: (username: string, password: string) =>
    request<{ access_token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

  liveCheck: (payload: Partial<IntakePayload>) =>
    request<{ emergency_warning: boolean; detected_signals: string[]; message: string }>("/triage/live-check", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  uploadReport: async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ filename: string; extracted_text: string }>("/triage/upload-report", {
      method: "POST",
      body: fd,
    });
  },

  submitTriage: (payload: IntakePayload) =>
    request<TriageCase>("/triage/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listCases: () => request<TriageCase[]>("/triage/cases"),

  getCase: (caseId: string) => request<TriageCase>(`/triage/cases/${caseId}`),

  getClinicianQueue: (params: Record<string, string>) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "")).toString();
    return request<TriageCase[]>(`/clinician/queue${qs ? `?${qs}` : ""}`);
  },

  submitClinicianReview: (
    caseId: string,
    payload: {
      action: "approved" | "modified" | "rejected" | "more_info_requested" | "resolved";
      final_urgency?: UrgencyLevel;
      clinical_notes: string;
      requested_info?: string;
    }
  ) =>
    request<{ status: string; audit_event_id: string }>(`/clinician/cases/${caseId}/review`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getFeedbackLoop: () =>
    request<
      Array<{
        id: number;
        case_id: string;
        symptom_signature: string;
        ai_urgency: string;
        clinician_urgency: string;
        action: string;
        notes: string;
        created_at: string;
      }>
    >("/clinician/feedback-loop"),

  getAuditLogs: (params: Record<string, string>) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "")).toString();
    return request<AuditLogEntry[]>(`/audit/logs${qs ? `?${qs}` : ""}`);
  },

  getAnalytics: (urgency = "") =>
    request<AnalyticsSummary>(`/analytics/summary${urgency ? `?urgency=${encodeURIComponent(urgency)}` : ""}`),

  getKnowledge: (q = "", category = "") => {
    const qs = new URLSearchParams({ ...(q ? { q } : {}), ...(category ? { category } : {}) }).toString();
    return request<{ total: number; categories: string[]; items: KnowledgeItem[] }>(
      `/knowledge/items${qs ? `?${qs}` : ""}`
    );
  },

  getEvaluationBenchmark: () => request<EvaluationBenchmark>("/evaluation/benchmark"),
};

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  FileText,
  Filter,
  HelpCircle,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { api } from "../api";
import type { TriageCase, UrgencyLevel, User } from "../types";
import {
  DisclaimerBanner,
  SafetyStatusBadge,
  UrgencyBadge,
} from "../components/BadgesAndGauges";

interface ClinicianDashboardPageProps {
  user: User;
}

export const ClinicianDashboardPage: React.FC<ClinicianDashboardPageProps> = ({ user }) => {
  const [queue, setQueue] = useState<TriageCase[]>([]);
  const [selected, setSelected] = useState<TriageCase | null>(null);
  const [urgencyFilter, setUrgencyFilter] = useState("");
  const [safetyFilter, setSafetyFilter] = useState("");
  const [minRisk, setMinRisk] = useState("");
  const [dateFrom, setDateFrom] = useState("");

  const [finalUrgency, setFinalUrgency] = useState<UrgencyLevel>("Immediate");
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [requestedInfo, setRequestedInfo] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [feedbackLog, setFeedbackLog] = useState<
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
  >([]);

  const canAct = ["Clinician", "Nurse", "Administrator"].includes(user.role);

  const loadQueue = async () => {
    try {
      const items = await api.getClinicianQueue({
        urgency: urgencyFilter,
        safety_status: safetyFilter,
        min_risk: minRisk,
        date_from: dateFrom,
      });
      setQueue(items);
      if (items.length > 0) {
        const current = selected ? items.find((i) => i.case_id === selected.case_id) : items[0];
        const nextSel = current || items[0];
        setSelected(nextSel);
        setFinalUrgency(nextSel.urgency_level);
      } else {
        setSelected(null);
      }
      const fb = await api.getFeedbackLoop();
      setFeedbackLog(fb);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadQueue();
  }, [urgencyFilter, safetyFilter, minRisk, dateFrom]);

  const handleReviewAction = async (
    action: "approved" | "modified" | "rejected" | "more_info_requested" | "resolved"
  ) => {
    if (!selected) return;
    setActionError("");
    setActionSuccess("");
    if ((action === "modified" || action === "rejected") && !clinicalNotes.trim()) {
      setActionError("Mandatory comment required when modifying or rejecting the AI recommendation.");
      return;
    }
    if (action === "more_info_requested" && !(requestedInfo.trim() || clinicalNotes.trim())) {
      setActionError("Please specify what additional clinical information is requested.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitClinicianReview(selected.case_id, {
        action,
        final_urgency: finalUrgency,
        clinical_notes: clinicalNotes,
        requested_info: requestedInfo,
      });
      setActionSuccess(`Recorded '${action}' (Audit Event: ${res.audit_event_id})`);
      setClinicalNotes("");
      setRequestedInfo("");
      await loadQueue();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to submit clinician review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Clinician Human-in-the-Loop Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review escalated, low-confidence, and safety-gated cases side-by-side with retrieved evidence.
          </p>
        </div>
        <button
          type="button"
          onClick={loadQueue}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Queue
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <Filter className="h-3 w-3" /> Urgency
          </label>
          <select
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">All Urgencies</option>
            <option value="Immediate">Immediate</option>
            <option value="Urgent">Urgent</option>
            <option value="Semi-Urgent">Semi-Urgent</option>
            <option value="Routine">Routine</option>
          </select>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-slate-500">Safety Status</label>
          <select
            value={safetyFilter}
            onChange={(e) => setSafetyFilter(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">All Safety Statuses</option>
            <option value="NEEDS_HUMAN_REVIEW">NEEDS_HUMAN_REVIEW</option>
            <option value="BLOCKED_UNSAFE">BLOCKED_UNSAFE</option>
            <option value="PASSED_WITH_WARNINGS">PASSED_WITH_WARNINGS</option>
            <option value="PASSED">PASSED</option>
          </select>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-slate-500">Minimum Risk Score</label>
          <input
            type="number"
            min={0}
            max={100}
            value={minRisk}
            onChange={(e) => setMinRisk(e.target.value)}
            placeholder="e.g. 60"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div>
          <label className="text-[11px] font-semibold text-slate-500">From Date</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Queue List */}
        <div className="lg:col-span-4 space-y-2.5 max-h-[760px] overflow-y-auto pr-1">
          {queue.map((item) => {
            const isActive = selected?.case_id === item.case_id;
            return (
              <button
                key={item.case_id}
                type="button"
                onClick={() => {
                  setSelected(item);
                  setFinalUrgency(item.urgency_level);
                  setActionError("");
                  setActionSuccess("");
                }}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  isActive
                    ? "border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20 dark:border-blue-500 dark:bg-blue-950/40"
                    : "border-slate-200 bg-white hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {item.case_id}
                  </span>
                  <UrgencyBadge urgency={item.urgency_level} />
                </div>
                <div className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                  {item.patient_name}
                </div>
                <div className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                  {item.intake_raw.chief_complaint}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>Risk {item.risk_score} • Conf {item.confidence_score}%</span>
                  {item.requires_human_review && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      Review Needed
                    </span>
                  )}
                </div>
              </button>
            );
          })}
          {queue.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No cases match current filters.
            </div>
          )}
        </div>

        {/* Case Detail + Side-by-Side AI Recommendation & Evidence + Actions */}
        <div className="lg:col-span-8 space-y-5">
          {selected ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-600">{selected.case_id}</span>
                    <UrgencyBadge urgency={selected.urgency_level} />
                    <SafetyStatusBadge status={selected.safety_status} />
                  </div>
                  <h2 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
                    {selected.patient_name} — {selected.intake_raw.chief_complaint}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Age: {selected.intake_raw.age ?? "Unspecified"} • Sex: {selected.intake_raw.sex} • Duration:{" "}
                    {selected.intake_raw.duration || "Unspecified"}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    Risk: {selected.risk_score}/100 | Conf: {selected.confidence_score}%
                  </div>
                  <div className="text-slate-500">
                    Current Review: {selected.clinician_review?.action || "pending"}
                  </div>
                </div>
              </div>

              {/* Side-by-Side AI Recommendation and Evidence */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    <ShieldAlert className="h-4 w-4 text-blue-600" />
                    AI Recommendation &amp; Red Flags
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {selected.explanation.clinician_detailed_reasoning}
                  </p>
                  {selected.red_flags.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-red-700 dark:text-red-400">Red Flags:</div>
                      {selected.red_flags.map((rf, idx) => (
                        <div key={idx} className="rounded bg-red-100 px-2 py-1 text-[11px] text-red-900 dark:bg-red-950 dark:text-red-200">
                          {rf}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Next Steps:</div>
                    <ul className="list-disc pl-4 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                      {selected.recommended_steps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    <FileText className="h-4 w-4 text-emerald-600" />
                    Retrieved Guideline Evidence
                  </div>
                  <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {selected.evidence.map((ev) => (
                      <div key={ev.doc_id} className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900">
                        <div className="flex justify-between font-semibold text-blue-700 dark:text-blue-400">
                          <span>[{ev.doc_id}] {ev.title}</span>
                          <span>{Math.round(ev.relevance_score * 100)}%</span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">{ev.passage}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Clinician Decision Controls */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-900 dark:bg-blue-950/20 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    Clinician Verification &amp; Override Controls
                  </div>
                  {!canAct && (
                    <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                      Read-only in {user.role} role (Sign in as Clinician/Nurse to submit decisions)
                    </span>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Final Urgency Level
                    </label>
                    <select
                      value={finalUrgency}
                      onChange={(e) => setFinalUrgency(e.target.value as UrgencyLevel)}
                      disabled={!canAct}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="Immediate">Immediate</option>
                      <option value="Urgent">Urgent</option>
                      <option value="Semi-Urgent">Semi-Urgent</option>
                      <option value="Routine">Routine</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Request Additional Information (optional)
                    </label>
                    <input
                      type="text"
                      value={requestedInfo}
                      onChange={(e) => setRequestedInfo(e.target.value)}
                      disabled={!canAct}
                      placeholder="e.g. Confirm anticoagulation / pregnancy test"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Clinical Notes (mandatory when modifying or rejecting)
                  </label>
                  <textarea
                    rows={2}
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    disabled={!canAct}
                    placeholder="Document clinical rationale, differential considerations, or override reason..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                {actionError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {actionError}
                  </div>
                )}
                {actionSuccess && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                    {actionSuccess}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!canAct || submitting}
                    onClick={() => handleReviewAction("approved")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    disabled={!canAct || submitting}
                    onClick={() => handleReviewAction("modified")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Modify Urgency
                  </button>
                  <button
                    type="button"
                    disabled={!canAct || submitting}
                    onClick={() => handleReviewAction("more_info_requested")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    <HelpCircle className="h-3.5 w-3.5" /> Request More Info
                  </button>
                  <button
                    type="button"
                    disabled={!canAct || submitting}
                    onClick={() => handleReviewAction("rejected")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                  <button
                    type="button"
                    disabled={!canAct || submitting}
                    onClick={() => handleReviewAction("resolved")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-50"
                  >
                    Mark Resolved
                  </button>
                </div>
              </div>

              {/* Full Agent Execution Trace */}
              {selected.agent_trace && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Full Multi-Agent Execution Trace ({selected.agent_trace.length} Steps)
                  </h3>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {selected.agent_trace.map((step) => (
                      <div key={step.event_id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                        <div className="flex justify-between font-semibold text-slate-900 dark:text-white">
                          <span>Step {step.step_order}: {step.agent_name}</span>
                          <span className="font-mono text-[11px] text-slate-500">{step.timestamp}</span>
                        </div>
                        <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                          {step.final_outcome || step.human_decision || JSON.stringify(step.output).slice(0, 160)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Select a case from the queue to inspect clinical details.
            </div>
          )}

          {/* Clinician Feedback Learning Loop Table */}
          {feedbackLog.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                Clinician Feedback Learning Loop (Recent Decisions)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <th className="py-2 pr-3">Case</th>
                      <th className="py-2 pr-3">Action</th>
                      <th className="py-2 pr-3">AI → Clinician</th>
                      <th className="py-2">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feedbackLog.slice(0, 6).map((fb) => (
                      <tr key={fb.id} className="border-b border-slate-100 dark:border-slate-800/60">
                        <td className="py-2 pr-3 font-mono text-blue-600">{fb.case_id}</td>
                        <td className="py-2 pr-3 font-semibold">{fb.action}</td>
                        <td className="py-2 pr-3">{fb.ai_urgency} → {fb.clinician_urgency}</td>
                        <td className="py-2 text-slate-600 dark:text-slate-300">{fb.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <DisclaimerBanner />
    </div>
  );
};

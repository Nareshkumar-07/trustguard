import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { jsPDF } from "jspdf";
import { api } from "../api";
import type { EvidenceCitation, TriageCase } from "../types";
import {
  ConfidenceMeter,
  DisclaimerBanner,
  MANDATORY_DISCLAIMER,
  RiskGauge,
  SafetyStatusBadge,
  UrgencyBadge,
} from "../components/BadgesAndGauges";

interface ResultPageProps {
  triageCase: TriageCase | null;
  onSelectCase: (c: TriageCase) => void;
}

export const ResultPage: React.FC<ResultPageProps> = ({ triageCase, onSelectCase }) => {
  const [recentCases, setRecentCases] = useState<TriageCase[]>([]);
  const [showReasoning, setShowReasoning] = useState(false);
  const [selectedCitation, setSelectedCitation] = useState<EvidenceCitation | null>(null);
  const [activeCase, setActiveCase] = useState<TriageCase | null>(triageCase);

  useEffect(() => {
    setActiveCase(triageCase);
    if (triageCase && !triageCase.agent_trace) {
      api.getCase(triageCase.case_id).then(setActiveCase).catch(() => {});
    }
  }, [triageCase]);

  useEffect(() => {
    api.listCases().then((list) => {
      setRecentCases(list);
      if (!triageCase && list.length > 0) {
        api.getCase(list[0].case_id).then(setActiveCase).catch(() => setActiveCase(list[0]));
      }
    }).catch(() => {});
  }, [triageCase]);

  const handleDownloadPdf = async () => {
    if (!activeCase) return;
    try {
      const resp = await fetch(`/api/triage/cases/${activeCase.case_id}/pdf`);
      if (resp.ok) {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `TrustGuard_${activeCase.case_id}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }
    } catch {
      // fall through to client-side jsPDF
    }
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("TrustGuard Clinical Triage Report", 14, 18);
    doc.setFontSize(10);
    doc.text(`Case ID: ${activeCase.case_id} | Urgency: ${activeCase.urgency_level} | Risk: ${activeCase.risk_score}/100`, 14, 28);
    doc.text(`Safety Status: ${activeCase.safety_status} | Confidence: ${activeCase.confidence_score}%`, 14, 35);
    doc.text(doc.splitTextToSize(activeCase.explanation.short_summary, 180), 14, 46);
    doc.text(doc.splitTextToSize(`DISCLAIMER: ${MANDATORY_DISCLAIMER}`, 180), 14, 260);
    doc.save(`TrustGuard_${activeCase.case_id}.pdf`);
  };

  if (!activeCase) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        No triage case selected yet. Submit a new Patient Triage Intake to view results.
      </div>
    );
  }

  const isBlocked = activeCase.safety_status === "BLOCKED_UNSAFE";

  return (
    <div className="space-y-6">
      {/* Header + Case Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">{activeCase.case_id}</span>
            <span>•</span>
            <span>{activeCase.patient_name}</span>
            <span>•</span>
            <span>{activeCase.processing_time_ms} ms</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            Triage Decision-Support Result
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeCase.case_id}
            onChange={(e) => {
              api.getCase(e.target.value).then((c) => {
                setActiveCase(c);
                onSelectCase(c);
              });
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {recentCases.map((c) => (
              <option key={c.case_id} value={c.case_id}>
                {c.case_id} — {c.patient_name} ({c.urgency_level})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Safety Escalation Banners */}
      {isBlocked && (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-red-400 bg-red-50 p-5 text-red-900 dark:border-red-700 dark:bg-red-950/80 dark:text-red-100">
          <ShieldAlert className="h-6 w-6 shrink-0 text-red-600" />
          <div className="space-y-1 text-sm">
            <div className="font-bold">BLOCKED BY SAFETY GATE — EMERGENCY ESCALATION</div>
            <p>
              TrustGuard’s Safety Verifier Agent blocked an autonomous final recommendation due to a safety or
              consistency conflict. If this is a medical emergency, seek immediate emergency care (call 911). This case
              has been routed to the Clinician Dashboard for mandatory human review.
            </p>
          </div>
        </div>
      )}

      {!isBlocked && activeCase.requires_human_review && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="text-sm">
            <span className="font-bold">Clinician Review Required: </span>
            This case was automatically escalated to the Clinician Dashboard due to{" "}
            {activeCase.confidence_score < 70
              ? "confidence below 70%, "
              : ""}
            {activeCase.missing_info.length > 0 ? "missing critical clinical details, or " : ""}
            high clinical acuity ({activeCase.urgency_level}).
          </div>
        </div>
      )}

      {activeCase.safety_status === "PASSED_WITH_WARNINGS" && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <span className="font-semibold">Passed with Warnings: </span>
            Non-blocking information gaps were detected. Review the Missing Information section below.
          </div>
        </div>
      )}

      {/* Top Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Assigned Urgency &amp; Safety Gate
          </div>
          <div className="my-4 flex flex-wrap items-center gap-3">
            <UrgencyBadge urgency={activeCase.urgency_level} large />
            <SafetyStatusBadge status={activeCase.safety_status} />
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300">
            Status:{" "}
            <span className="font-semibold">
              {activeCase.clinician_review ? activeCase.clinician_review.action.replace(/_/g, " ") : activeCase.status}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Clinical Risk Score
            </div>
            <p className="mt-2 max-w-[140px] text-xs text-slate-500 dark:text-slate-400">
              Combined rule-based red flags, vitals, and guideline acuity.
            </p>
          </div>
          <RiskGauge score={activeCase.risk_score} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-center space-y-4">
          <ConfidenceMeter confidence={activeCase.confidence_score} />
          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>Reasoning Engine</span>
            <span className="font-semibold uppercase text-slate-700 dark:text-slate-200">
              {activeCase.model_mode === "mock" ? "Deterministic Mock Mode" : "OpenAI GPT"}
            </span>
          </div>
        </div>
      </div>

      {/* Concise Main Decision Card + Recommended Next Steps */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <Sparkles className="h-4 w-4 text-blue-600" />
            Why this recommendation?
          </div>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {activeCase.explanation.short_summary}
          </p>
          <p className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
            {activeCase.explanation.why_urgency_selected}
          </p>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Possible Concerning Conditions to Consider (Not a Diagnosis)
            </div>
            <div className="flex flex-wrap gap-2">
              {activeCase.concerning_conditions.map((cond) => (
                <span
                  key={cond}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {cond}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Recommended Next Steps
          </div>
          {isBlocked ? (
            <p className="text-sm text-red-700 dark:text-red-300">
              Automated next-step guidance is withheld by the Safety Verifier. A qualified clinician must review this
              case. Seek immediate emergency care if symptoms are severe.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {activeCase.recommended_steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Red Flags & Missing Information */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            Red Flags Detected
          </div>
          {activeCase.red_flags.length === 0 ? (
            <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-400">
              No immediate emergency red flags detected from current intake data.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {activeCase.red_flags.map((rf, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
                >
                  {rf}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <HelpCircle className="h-4 w-4 text-amber-600" />
            Missing Information
          </div>
          {activeCase.missing_info.length === 0 ? (
            <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-400">
              All core clinical intake fields were provided.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {activeCase.missing_info.map((mi, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                >
                  {mi}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Supporting Evidence Citations */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <FileText className="h-4 w-4 text-blue-600" />
            Supporting Evidence ({activeCase.evidence.length} Citations)
          </div>
          <span className="text-xs text-slate-500">Click any citation to inspect passage &amp; provenance</span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {activeCase.evidence.map((ev) => (
            <button
              key={ev.doc_id}
              type="button"
              onClick={() => setSelectedCitation(selectedCitation?.doc_id === ev.doc_id ? null : ev)}
              className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-left transition hover:border-blue-400 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-blue-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                  {ev.doc_id}
                </span>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {Math.round(ev.relevance_score * 100)}% match
                </span>
              </div>
              <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">{ev.title}</div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {ev.source} • Effective {ev.effective_date || "N/A"}
              </div>
              {selectedCitation?.doc_id === ev.doc_id && (
                <div className="mt-3 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:text-slate-300 space-y-2">
                  <p>{ev.passage}</p>
                  <a
                    href={ev.source_url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Reference Source <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Progressive Disclosure: Expandable Multi-Agent Reasoning & Safety Checks */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setShowReasoning((v) => !v)}
          className="flex w-full items-center justify-between px-6 py-4 text-left"
        >
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Expandable Multi-Agent Reasoning, Safety Gate Checks &amp; Execution Trace
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Progressive disclosure for clinicians &amp; auditors ({activeCase.safety_findings.length} safety checks)
            </div>
          </div>
          {showReasoning ? <ChevronUp className="h-5 w-5 text-slate-500" /> : <ChevronDown className="h-5 w-5 text-slate-500" />}
        </button>

        {showReasoning && (
          <div className="border-t border-slate-200 p-6 space-y-6 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Safety Verifier Gate Audit
              </h3>
              <div className="space-y-2">
                {activeCase.safety_findings.map((f, i) => (
                  <div
                    key={i}
                    className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-xs ${
                      f.passed
                        ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/30"
                        : f.severity === "critical"
                        ? "border-red-200 bg-red-50/60 dark:border-red-900 dark:bg-red-950/40"
                        : "border-amber-200 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/40"
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{f.check_name}</div>
                      <div className="mt-0.5 text-slate-600 dark:text-slate-300">{f.detail}</div>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 font-bold ${
                        f.passed ? "bg-emerald-100 text-emerald-800" : "bg-amber-200 text-amber-900"
                      }`}
                    >
                      {f.passed ? "PASS" : f.severity.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {activeCase.agent_trace && activeCase.agent_trace.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Agent-by-Agent Execution Trace
                </h3>
                <div className="space-y-2">
                  {activeCase.agent_trace.map((step) => (
                    <div
                      key={step.event_id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          Step {step.step_order}: {step.agent_name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">{step.event_id}</span>
                      </div>
                      <div className="mt-1 text-slate-600 dark:text-slate-300">
                        Tools: {step.tool_calls.map((t) => String(t.tool)).join(", ") || "none"}
                        {step.confidence_score !== null ? ` • Confidence: ${step.confidence_score}%` : ""}
                        {step.safety_status ? ` • Safety: ${step.safety_status}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <DisclaimerBanner />
    </div>
  );
};

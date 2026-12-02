import React, { useEffect, useState } from "react";
import { Download, FileJson, Search, ShieldCheck } from "lucide-react";
import { api } from "../api";
import type { AuditLogEntry } from "../types";
import { DisclaimerBanner } from "../components/BadgesAndGauges";

export const AuditTrailPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [caseFilter, setCaseFilter] = useState("");
  const [agentFilter, setAgentFilter] = useState("");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const loadLogs = () => {
    api
      .getAuditLogs({ case_id: caseFilter, agent_name: agentFilter, search })
      .then(setLogs)
      .catch(() => {});
  };

  useEffect(() => {
    loadLogs();
  }, [caseFilter, agentFilter, search]);

  const exportUrl = (fmt: "json" | "csv") => {
    const qs = new URLSearchParams({
      ...(caseFilter ? { case_id: caseFilter } : {}),
      ...(search ? { search } : {}),
    }).toString();
    return `/api/audit/export/${fmt}${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Immutable Audit Trail</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            End-to-end chronological trace of every agent step, evidence citation, safety gate, and clinician decision.
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={exportUrl("json")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileJson className="h-4 w-4 text-blue-600" /> Export JSON
          </a>
          <a
            href={exportUrl("csv")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-4 w-4" /> Export CSV
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search outputs, decisions, IDs..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <input
          type="text"
          value={caseFilter}
          onChange={(e) => setCaseFilter(e.target.value)}
          placeholder="Filter by Case ID (e.g. TG-DEMO-003)"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
        />
        <select
          value={agentFilter}
          onChange={(e) => setAgentFilter(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">All Agents</option>
          <option value="Intake Agent">Intake Agent</option>
          <option value="Evidence Agent">Evidence Agent</option>
          <option value="Risk Agent">Risk Agent</option>
          <option value="Safety Verifier Agent">Safety Verifier Agent</option>
          <option value="Explanation Agent">Explanation Agent</option>
          <option value="Clinician Review Agent">Clinician Review Agent</option>
          <option value="Audit Agent">Audit Agent</option>
        </select>
      </div>

      {/* Timeline List */}
      <div className="space-y-3">
        {logs.map((log) => {
          const expanded = expandedId === log.id;
          return (
            <div
              key={log.event_id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => setExpandedId(expanded ? null : log.id)}
                className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-lg bg-blue-50 px-2 py-1 font-mono text-[11px] font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {log.case_id}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900 dark:text-white">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Step {log.step_order}: {log.agent_name}
                  </span>
                  {log.safety_status && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {log.safety_status}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  {log.human_decision && <span className="font-medium text-blue-700 dark:text-blue-400">{log.human_decision}</span>}
                  <span className="font-mono text-[11px]">{new Date(log.timestamp).toLocaleString()}</span>
                </div>
              </button>

              {expanded && (
                <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-xs md:grid-cols-2 dark:border-slate-800">
                  <div>
                    <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Agent Input</div>
                    <pre className="max-h-48 overflow-auto rounded-xl bg-slate-50 p-3 text-[11px] dark:bg-slate-950">
                      {JSON.stringify(log.input, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Agent Output</div>
                    <pre className="max-h-48 overflow-auto rounded-xl bg-slate-50 p-3 text-[11px] dark:bg-slate-950">
                      {JSON.stringify(log.output, null, 2)}
                    </pre>
                  </div>
                  <div className="md:col-span-2 flex flex-wrap gap-4 text-[11px] text-slate-600 dark:text-slate-400">
                    <span>Event ID: <strong className="font-mono">{log.event_id}</strong></span>
                    <span>Confidence: <strong>{log.confidence_score ?? "N/A"}</strong></span>
                    <span>Citations: <strong>{log.retrieved_evidence.map((e) => e.doc_id).join(", ") || "None"}</strong></span>
                    <span>Final Outcome: <strong>{log.final_outcome || "N/A"}</strong></span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {logs.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            No audit records match your search criteria.
          </div>
        )}
      </div>

      <DisclaimerBanner />
    </div>
  );
};

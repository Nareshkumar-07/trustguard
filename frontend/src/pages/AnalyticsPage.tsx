import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, Clock, ShieldAlert, TrendingUp } from "lucide-react";
import { api } from "../api";
import type { AnalyticsSummary } from "../types";
import { DisclaimerBanner } from "../components/BadgesAndGauges";

const URGENCY_COLORS = ["#dc2626", "#d97706", "#0284c7", "#059669"];
const SAFETY_COLORS = ["#059669", "#eab308", "#f97316", "#dc2626"];

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [urgencyFilter, setUrgencyFilter] = useState("");

  useEffect(() => {
    api.getAnalytics(urgencyFilter).then(setData).catch(() => {});
  }, [urgencyFilter]);

  if (!data) {
    return <div className="text-sm text-slate-500">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Clinical Triage Analytics</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time operational metrics, safety-gate outcomes, and clinician override rates.
          </p>
        </div>
        <select
          value={urgencyFilter}
          onChange={(e) => setUrgencyFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">All Urgency Tiers</option>
          <option value="Immediate">Immediate</option>
          <option value="Urgent">Urgent</option>
          <option value="Semi-Urgent">Semi-Urgent</option>
          <option value="Routine">Routine</option>
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Cases</span>
            <Activity className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{data.total_cases}</div>
          <div className="mt-1 text-xs text-slate-500">Avg Confidence: {data.average_confidence}%</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Average Risk Score</span>
            <TrendingUp className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{data.average_risk_score}</div>
          <div className="mt-1 text-xs text-slate-500">Scale 0–100</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Human Escalation Rate</span>
            <ShieldAlert className="h-4 w-4 text-red-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{data.escalation_rate_pct}%</div>
          <div className="mt-1 text-xs text-slate-500">Override Rate: {data.clinician_override_rate_pct}%</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Avg Processing Time</span>
            <Clock className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{data.avg_processing_time_ms} ms</div>
          <div className="mt-1 text-xs text-slate-500">7-Agent Pipeline Latency</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Cases by Urgency Level</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.urgency_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {data.urgency_distribution.map((_, idx) => (
                    <Cell key={idx} fill={URGENCY_COLORS[idx % URGENCY_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Safety Verification Outcomes</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.safety_outcomes.filter((s) => s.count > 0)}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label={(entry) => `${entry.name}: ${entry.count}`}
                >
                  {data.safety_outcomes.map((_, idx) => (
                    <Cell key={idx} fill={SAFETY_COLORS[idx % SAFETY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Symptoms */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Most Common Normalized Symptoms</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.top_symptoms} layout="vertical" margin={{ left: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="symptom" width={140} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#2563eb" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <DisclaimerBanner />
    </div>
  );
};

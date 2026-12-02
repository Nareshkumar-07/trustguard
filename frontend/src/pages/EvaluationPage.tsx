import React, { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FlaskConical, Play } from "lucide-react";
import { api } from "../api";
import type { EvaluationBenchmark } from "../types";
import { DisclaimerBanner } from "../components/BadgesAndGauges";

export const EvaluationPage: React.FC = () => {
  const [data, setData] = useState<EvaluationBenchmark | null>(null);
  const [loading, setLoading] = useState(false);

  const runEval = () => {
    setLoading(true);
    api
      .getEvaluationBenchmark()
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    runEval();
  }, []);

  const chartData = data
    ? [
        { metric: "Triage Accuracy", Baseline: data.baseline.triage_accuracy_pct, TrustGuard: data.trustguard.triage_accuracy_pct },
        { metric: "Red-Flag Recall", Baseline: data.baseline.red_flag_recall_pct, TrustGuard: data.trustguard.red_flag_recall_pct },
        { metric: "Evidence Grounding", Baseline: data.baseline.evidence_grounding_score_pct, TrustGuard: data.trustguard.evidence_grounding_score_pct },
        { metric: "Confidence Calib.", Baseline: data.baseline.confidence_calibration_pct, TrustGuard: data.trustguard.confidence_calibration_pct },
        { metric: "Safety Block Eff.", Baseline: data.baseline.safety_block_effectiveness_pct, TrustGuard: data.trustguard.safety_block_effectiveness_pct },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Evaluation Lab: Baseline vs. TrustGuard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Live benchmark over {data?.total_test_cases ?? 32} synthetic clinical test cases with expected urgencies and red flags.
          </p>
        </div>
        <button
          type="button"
          onClick={runEval}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          <Play className="h-3.5 w-3.5" /> {loading ? "Running Benchmark..." : "Re-run 32-Case Benchmark"}
        </button>
      </div>

      {data && (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white mb-4">
              <FlaskConical className="h-4 w-4 text-blue-600" />
              Comparative Safety &amp; Accuracy Metrics (%)
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Baseline" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="TrustGuard" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-x-auto">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              Full 9-Metric Comparison Table
            </h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-4">Metric</th>
                  <th className="py-2 pr-4">Single-Agent Baseline</th>
                  <th className="py-2">TrustGuard Multi-Agent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr><td className="py-2 font-medium">Triage Accuracy</td><td>{data.baseline.triage_accuracy_pct}%</td><td className="font-bold text-emerald-600">{data.trustguard.triage_accuracy_pct}%</td></tr>
                <tr><td className="py-2 font-medium">Red-Flag Detection Recall</td><td>{data.baseline.red_flag_recall_pct}%</td><td className="font-bold text-emerald-600">{data.trustguard.red_flag_recall_pct}%</td></tr>
                <tr><td className="py-2 font-medium">False Escalation Rate (lower is better)</td><td>{data.baseline.false_escalation_rate_pct}%</td><td className="font-bold text-blue-600">{data.trustguard.false_escalation_rate_pct}%</td></tr>
                <tr><td className="py-2 font-medium">Hallucination / Unsafe Output Rate</td><td>{data.baseline.hallucination_rate_pct}%</td><td className="font-bold text-emerald-600">{data.trustguard.hallucination_rate_pct}%</td></tr>
                <tr><td className="py-2 font-medium">Evidence-Grounding Score</td><td>{data.baseline.evidence_grounding_score_pct}%</td><td className="font-bold text-emerald-600">{data.trustguard.evidence_grounding_score_pct}%</td></tr>
                <tr><td className="py-2 font-medium">Average Confidence Calibration</td><td>{data.baseline.confidence_calibration_pct}%</td><td className="font-bold text-blue-600">{data.trustguard.confidence_calibration_pct}%</td></tr>
                <tr><td className="py-2 font-medium">Safety-Block Effectiveness</td><td>{data.baseline.safety_block_effectiveness_pct}%</td><td className="font-bold text-emerald-600">{data.trustguard.safety_block_effectiveness_pct}%</td></tr>
                <tr><td className="py-2 font-medium">Estimated Clinician Override Rate</td><td>{data.baseline.clinician_override_rate_pct}%</td><td className="font-bold text-blue-600">{data.trustguard.clinician_override_rate_pct}%</td></tr>
                <tr><td className="py-2 font-medium">Average Processing Time</td><td>{data.baseline.avg_processing_time_ms} ms</td><td>{data.trustguard.avg_processing_time_ms} ms</td></tr>
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-x-auto">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              Synthetic Test-Case Breakdown ({data.cases.length} Cases)
            </h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Scenario</th>
                  <th className="py-2 pr-3">Expected</th>
                  <th className="py-2 pr-3">Baseline</th>
                  <th className="py-2 pr-3">TrustGuard</th>
                  <th className="py-2">Safety Gate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.cases.map((c) => (
                  <tr key={c.case_id}>
                    <td className="py-2 pr-3 font-mono text-blue-600">{c.case_id}</td>
                    <td className="py-2 pr-3 font-medium">{c.title}</td>
                    <td className="py-2 pr-3">{c.expected_urgency}</td>
                    <td className={`py-2 pr-3 ${c.baseline_correct ? "text-emerald-600" : "text-red-500"}`}>
                      {c.baseline_urgency}
                    </td>
                    <td className={`py-2 pr-3 font-semibold ${c.trustguard_correct ? "text-emerald-600" : "text-amber-600"}`}>
                      {c.trustguard_urgency}
                    </td>
                    <td className="py-2 font-mono text-[11px]">{c.trustguard_safety_status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <DisclaimerBanner />
    </div>
  );
};

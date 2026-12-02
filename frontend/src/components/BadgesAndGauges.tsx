import React from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck, Info } from "lucide-react";
import type { SafetyStatus, UrgencyLevel } from "../types";

export const MANDATORY_DISCLAIMER =
  "TrustGuard provides decision support only. A qualified clinician must review all recommendations before any clinical action.";

export const UrgencyBadge: React.FC<{ urgency: UrgencyLevel; large?: boolean }> = ({ urgency, large }) => {
  const styles: Record<UrgencyLevel, string> = {
    Immediate: "bg-red-100 text-red-800 border-red-300 dark:bg-red-950/70 dark:text-red-200 dark:border-red-700",
    Urgent: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700",
    "Semi-Urgent": "bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-700",
    Routine: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${styles[urgency]} ${
        large ? "px-4 py-1.5 text-base" : "px-2.5 py-0.5 text-xs"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          urgency === "Immediate"
            ? "bg-red-600 animate-pulse"
            : urgency === "Urgent"
            ? "bg-amber-500"
            : urgency === "Semi-Urgent"
            ? "bg-sky-500"
            : "bg-emerald-500"
        }`}
      />
      {urgency}
    </span>
  );
};

export const SafetyStatusBadge: React.FC<{ status: SafetyStatus }> = ({ status }) => {
  const map: Record<SafetyStatus, { cls: string; icon: React.ReactNode; label: string }> = {
    PASSED: {
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
      icon: <ShieldCheck className="h-3.5 w-3.5" />,
      label: "PASSED",
    },
    PASSED_WITH_WARNINGS: {
      cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
      icon: <Info className="h-3.5 w-3.5" />,
      label: "PASSED WITH WARNINGS",
    },
    NEEDS_HUMAN_REVIEW: {
      cls: "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-700",
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
      label: "NEEDS HUMAN REVIEW",
    },
    BLOCKED_UNSAFE: {
      cls: "bg-red-100 text-red-900 border-red-300 dark:bg-red-950/80 dark:text-red-200 dark:border-red-700",
      icon: <ShieldAlert className="h-3.5 w-3.5" />,
      label: "BLOCKED UNSAFE",
    },
  };
  const item = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${item.cls}`}>
      {item.icon}
      {item.label}
    </span>
  );
};

export const RiskGauge: React.FC<{ score: number }> = ({ score }) => {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const color =
    clamped >= 80 ? "#dc2626" : clamped >= 55 ? "#d97706" : clamped >= 35 ? "#0284c7" : "#059669";

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative h-32 w-32">
        <svg className="h-32 w-32 -rotate-90 transform" viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r={radius}
            stroke="currentColor"
            strokeWidth="10"
            fill="transparent"
            className="text-slate-200 dark:text-slate-800"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-slate-900 dark:text-white">{Math.round(clamped)}</span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Risk / 100
          </span>
        </div>
      </div>
    </div>
  );
};

export const ConfidenceMeter: React.FC<{ confidence: number }> = ({ confidence }) => {
  const clamped = Math.max(0, Math.min(100, confidence));
  const barColor =
    clamped >= 80 ? "bg-emerald-500" : clamped >= 70 ? "bg-sky-500" : "bg-amber-500";
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700 dark:text-slate-300">Model Confidence</span>
        <span className="font-bold text-slate-900 dark:text-white">{clamped.toFixed(1)}%</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className={`h-full rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${clamped}%` }} />
      </div>
      <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span>0%</span>
        <span className={clamped < 70 ? "font-semibold text-amber-600 dark:text-amber-400" : ""}>
          70% Safety Gate Threshold
        </span>
        <span>100%</span>
      </div>
    </div>
  );
};

export const DisclaimerBanner: React.FC = () => (
  <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/80 p-4 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200">
    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
    <div>
      <span className="font-semibold">Clinical Decision Support Boundary: </span>
      {MANDATORY_DISCLAIMER}
    </div>
  </div>
);

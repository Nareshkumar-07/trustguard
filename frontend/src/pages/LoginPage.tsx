import React, { useEffect, useState } from "react";
import { ShieldCheck, Stethoscope, UserCheck, HeartPulse, Lock, ArrowRight } from "lucide-react";
import { api } from "../api";
import type { DemoAccount, User, UserRole } from "../types";
import { DisclaimerBanner } from "../components/BadgesAndGauges";

interface LoginPageProps {
  onLogin: (user: User, token: string) => void;
}

const ROLE_ICONS: Record<UserRole, React.ReactNode> = {
  Patient: <HeartPulse className="h-5 w-5 text-sky-600" />,
  Nurse: <UserCheck className="h-5 w-5 text-emerald-600" />,
  Clinician: <Stethoscope className="h-5 w-5 text-blue-600" />,
  Administrator: <ShieldCheck className="h-5 w-5 text-indigo-600" />,
};

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [selectedRole, setSelectedRole] = useState<UserRole>("Patient");
  const [username, setUsername] = useState("patient.demo");
  const [password, setPassword] = useState("Patient123!");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getDemoAccounts().then(setDemoAccounts).catch(() => {});
  }, []);

  const handleSelectDemo = (acc: DemoAccount) => {
    setSelectedRole(acc.role);
    setUsername(acc.username);
    setPassword(acc.password);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.login(username, password);
      onLogin(res.user, res.access_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 px-4 py-10 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="text-center space-y-3">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-semibold text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200">
            <ShieldCheck className="h-4 w-4" />
            Safety-Gated Multi-Agent Clinical Decision Support
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            TrustGuard Clinical Triage
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Evidence-grounded multi-agent clinical triage with anti-hallucination safety verification,
            risk-based human-in-the-loop escalation, and immutable auditability.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* Role Selector & Demo Credentials */}
          <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Select Role &amp; Demo Credentials
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Click any role card to auto-fill synthetic demo credentials for testing the workflow.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {demoAccounts.map((acc) => {
                const active = selectedRole === acc.role;
                return (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => handleSelectDemo(acc)}
                    className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition ${
                      active
                        ? "border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20 dark:border-blue-500 dark:bg-blue-950/40"
                        : "border-slate-200 hover:border-blue-300 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                        {ROLE_ICONS[acc.role]}
                        {acc.role}
                      </span>
                      {active && (
                        <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                          Selected
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">{acc.full_name}</div>
                    <div className="w-full rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      <div>user: {acc.username}</div>
                      <div>pass: {acc.password}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Login Form */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <Lock className="h-4 w-4 text-blue-600" />
              Sign In as {selectedRole}
            </div>
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Enter TrustGuard Workspace"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        <DisclaimerBanner />
      </div>
    </div>
  );
};

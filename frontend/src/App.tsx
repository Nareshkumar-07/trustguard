import React, { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileSearch,
  FlaskConical,
  LogOut,
  Moon,
  PlusCircle,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { api } from "./api";
import type { TriageCase, User } from "./types";
import { LoginPage } from "./pages/LoginPage";
import { IntakePage } from "./pages/IntakePage";
import { ResultPage } from "./pages/ResultPage";
import { ClinicianDashboardPage } from "./pages/ClinicianDashboardPage";
import { AuditTrailPage } from "./pages/AuditTrailPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { KnowledgeBasePage } from "./pages/KnowledgeBasePage";
import { EvaluationPage } from "./pages/EvaluationPage";

type PageKey =
  | "intake"
  | "result"
  | "clinician"
  | "audit"
  | "analytics"
  | "knowledge"
  | "evaluation";

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem("trustguard_user");
    return raw ? (JSON.parse(raw) as User) : null;
  });
  const [activePage, setActivePage] = useState<PageKey>("intake");
  const [selectedCase, setSelectedCase] = useState<TriageCase | null>(null);
  const [mockMode, setMockMode] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [liveToast, setLiveToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    api
      .health()
      .then((h) => setMockMode(h.mock_mode))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${window.location.host}/ws/events`);
    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === "case_completed") {
          setLiveToast(`Case ${msg.case_id} triaged (${msg.urgency} • ${msg.safety_status})`);
          setTimeout(() => setLiveToast(null), 5000);
        } else if (msg.type === "clinician_review") {
          setLiveToast(`Clinician ${msg.action} on ${msg.case_id}`);
          setTimeout(() => setLiveToast(null), 5000);
        }
      } catch {
        // ignore heartbeat/invalid frames
      }
    };
    return () => ws.close();
  }, [user]);

  const handleLogin = (loggedInUser: User, token: string) => {
    localStorage.setItem("trustguard_token", token);
    localStorage.setItem("trustguard_user", JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    if (loggedInUser.role === "Clinician") setActivePage("clinician");
    else if (loggedInUser.role === "Administrator") setActivePage("analytics");
    else setActivePage("intake");
  };

  const handleLogout = () => {
    localStorage.removeItem("trustguard_token");
    localStorage.removeItem("trustguard_user");
    setUser(null);
  };

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const navItems: Array<{ key: PageKey; label: string; icon: React.ReactNode }> = [
    { key: "intake", label: "Triage Intake", icon: <PlusCircle className="h-4 w-4" /> },
    { key: "result", label: "Triage Result", icon: <Activity className="h-4 w-4" /> },
    { key: "clinician", label: "Clinician Review", icon: <ClipboardCheck className="h-4 w-4" /> },
    { key: "audit", label: "Audit Trail", icon: <FileSearch className="h-4 w-4" /> },
    { key: "analytics", label: "Analytics", icon: <BarChart3 className="h-4 w-4" /> },
    { key: "knowledge", label: "Knowledge Base", icon: <BookOpen className="h-4 w-4" /> },
    { key: "evaluation", label: "Evaluation Lab", icon: <FlaskConical className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight">TrustGuard</span>
                {mockMode && (
                  <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    Mock Reasoning Mode
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Safety-Gated Multi-Agent Clinical Decision Support
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right text-xs">
              <div className="font-semibold text-slate-800 dark:text-slate-200">{user.full_name}</div>
              <div className="text-[11px] text-blue-600 dark:text-blue-400">{user.role}</div>
            </div>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              title="Toggle theme"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2">
          {navItems.map((item) => {
            const active = activePage === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActivePage(item.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {liveToast && (
        <div className="fixed bottom-4 right-4 z-50 rounded-xl border border-blue-200 bg-white px-4 py-3 text-xs font-semibold text-slate-800 shadow-lg dark:border-blue-800 dark:bg-slate-900 dark:text-slate-100">
          Realtime Update: {liveToast}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6">
        {activePage === "intake" && (
          <IntakePage
            onTriageComplete={(result) => {
              setSelectedCase(result);
              setActivePage("result");
            }}
          />
        )}
        {activePage === "result" && (
          <ResultPage triageCase={selectedCase} onSelectCase={setSelectedCase} />
        )}
        {activePage === "clinician" && <ClinicianDashboardPage user={user} />}
        {activePage === "audit" && <AuditTrailPage />}
        {activePage === "analytics" && <AnalyticsPage />}
        {activePage === "knowledge" && <KnowledgeBasePage />}
        {activePage === "evaluation" && <EvaluationPage />}
      </main>
    </div>
  );
};
export default App;

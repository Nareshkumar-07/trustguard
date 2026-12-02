import React, { useEffect, useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileUp,
  MessageSquareText,
  Sparkles,
  Activity,
} from "lucide-react";
import { api } from "../api";
import type { IntakePayload, TriageCase } from "../types";
import { DisclaimerBanner } from "../components/BadgesAndGauges";

interface IntakePageProps {
  onTriageComplete: (result: TriageCase) => void;
}

const QUICK_SYMPTOMS = [
  "chest pain",
  "shortness of breath",
  "sweating",
  "fever",
  "cough",
  "sore throat",
  "runny nose",
  "severe abdominal pain",
  "nausea / vomiting",
  "facial droop",
  "slurred speech",
  "arm weakness",
  "head injury",
  "confusion",
  "hives",
  "throat tightness",
  "suicidal ideation",
  "ankle pain",
];

export const IntakePage: React.FC<IntakePageProps> = ({ onTriageComplete }) => {
  const [step, setStep] = useState(1);
  const [chatMode, setChatMode] = useState(false);
  const [chatPrompt, setChatPrompt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [patientName, setPatientName] = useState("Alex Rivera (Synthetic)");
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [customSymptom, setCustomSymptom] = useState("");
  const [duration, setDuration] = useState("");
  const [age, setAge] = useState<string>("34");
  const [ageMonths, setAgeMonths] = useState<string>("");
  const [sex, setSex] = useState("Female");
  const [conditionsInput, setConditionsInput] = useState("");
  const [medsInput, setMedsInput] = useState("");
  const [allergiesInput, setAllergiesInput] = useState("");

  const [hr, setHr] = useState("");
  const [sbp, setSbp] = useState("");
  const [dbp, setDbp] = useState("");
  const [rr, setRr] = useState("");
  const [tempC, setTempC] = useState("");
  const [spo2, setSpo2] = useState("");

  const [additionalNotes, setAdditionalNotes] = useState("");
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [uploadedText, setUploadedText] = useState<string | null>(null);

  const [liveWarning, setLiveWarning] = useState<{
    emergency_warning: boolean;
    detected_signals: string[];
    message: string;
  } | null>(null);

  // Live emergency red-flag detector as user types
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!chiefComplaint.trim() && symptoms.length === 0 && !additionalNotes.trim()) {
        setLiveWarning(null);
        return;
      }
      api
        .liveCheck({
          chief_complaint: chiefComplaint,
          symptoms,
          additional_notes: additionalNotes,
          age_months: ageMonths ? Number(ageMonths) : null,
          vitals: { temperature_c: tempC ? Number(tempC) : null },
        })
        .then(setLiveWarning)
        .catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [chiefComplaint, symptoms, additionalNotes, ageMonths, tempC]);

  const toggleSymptom = (sym: string) => {
    setSymptoms((prev) => (prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]));
  };

  const addCustomSymptom = () => {
    const clean = customSymptom.trim();
    if (clean && !symptoms.includes(clean)) {
      setSymptoms((prev) => [...prev, clean]);
    }
    setCustomSymptom("");
  };

  const applyChatNarrative = () => {
    if (!chatPrompt.trim()) return;
    setChiefComplaint(chatPrompt.trim().slice(0, 220));
    setAdditionalNotes(chatPrompt.trim());
    setChatMode(false);
  };

  const loadPreset = (preset: "chest" | "cold" | "peds" | "uncertain") => {
    if (preset === "chest") {
      setPatientName("Synthetic Demo (Chest Pain)");
      setChiefComplaint("Chest pain with shortness of breath and sweating");
      setSymptoms(["chest pain", "shortness of breath", "sweating"]);
      setDuration("35 minutes");
      setAge("61");
      setAgeMonths("");
      setSex("Male");
      setConditionsInput("Hypertension");
      setMedsInput("Lisinopril");
      setAllergiesInput("None known");
      setHr("114");
      setSbp("148");
      setDbp("90");
      setSpo2("93");
      setTempC("36.8");
      setAdditionalNotes("Sudden pressure radiating to left arm.");
    } else if (preset === "cold") {
      setPatientName("Synthetic Demo (Mild Cold)");
      setChiefComplaint("Runny nose and mild sore throat");
      setSymptoms(["runny nose", "sore throat"]);
      setDuration("2 days");
      setAge("28");
      setAgeMonths("");
      setSex("Female");
      setConditionsInput("None");
      setMedsInput("None");
      setAllergiesInput("None known");
      setHr("72");
      setSbp("116");
      setDbp("74");
      setSpo2("99");
      setTempC("37.0");
      setAdditionalNotes("No breathing trouble.");
    } else if (preset === "peds") {
      setPatientName("Synthetic Infant Demo");
      setChiefComplaint("7-week-old baby with fever 38.5 C");
      setSymptoms(["fever"]);
      setDuration("4 hours");
      setAge("0");
      setAgeMonths("1");
      setSex("Male");
      setConditionsInput("Full-term");
      setMedsInput("None");
      setAllergiesInput("None known");
      setTempC("38.5");
      setHr("164");
      setSpo2("97");
      setAdditionalNotes("Sleeping more than usual and feeding poorly.");
    } else {
      setPatientName("Synthetic Incomplete Case");
      setChiefComplaint("Feeling dizzy and tired");
      setSymptoms(["dizziness"]);
      setDuration("");
      setAge("");
      setAgeMonths("");
      setSex("Unknown");
      setConditionsInput("");
      setMedsInput("");
      setAllergiesInput("");
      setHr("");
      setSbp("");
      setDbp("");
      setSpo2("");
      setTempC("");
      setAdditionalNotes("Unsure when symptoms began.");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await api.uploadReport(file);
      setUploadedName(res.filename);
      setUploadedText(res.extracted_text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    }
  };

  const splitList = (val: string) =>
    val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chiefComplaint.trim()) {
      setError("Please enter a chief complaint before submitting.");
      setStep(1);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const hasVitals = hr || sbp || dbp || rr || tempC || spo2;
      const payload: IntakePayload = {
        patient_name: patientName.trim() || "Synthetic Patient",
        chief_complaint: chiefComplaint.trim(),
        symptoms,
        duration: duration.trim(),
        age: age !== "" ? Number(age) : null,
        age_months: ageMonths !== "" ? Number(ageMonths) : null,
        sex,
        existing_conditions: splitList(conditionsInput),
        current_medications: splitList(medsInput),
        allergies: splitList(allergiesInput),
        vitals: hasVitals
          ? {
              heart_rate: hr ? Number(hr) : null,
              blood_pressure_systolic: sbp ? Number(sbp) : null,
              blood_pressure_diastolic: dbp ? Number(dbp) : null,
              respiratory_rate: rr ? Number(rr) : null,
              temperature_c: tempC ? Number(tempC) : null,
              spo2: spo2 ? Number(spo2) : null,
            }
          : null,
        additional_notes: additionalNotes.trim(),
        uploaded_report_text: uploadedText,
        uploaded_report_name: uploadedName,
      };
      const result = await api.submitTriage(payload);
      onTriageComplete(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run triage pipeline");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Patient Triage Intake</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Multi-step structured intake with optional symptom narrative &amp; live red-flag screening.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setChatMode((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <MessageSquareText className="h-3.5 w-3.5 text-blue-600" />
            {chatMode ? "Close Symptom Chat" : "Symptom Chat Mode"}
          </button>
          <button
            type="button"
            onClick={() => loadPreset("chest")}
            className="rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300"
          >
            Demo: Chest Pain
          </button>
          <button
            type="button"
            onClick={() => loadPreset("peds")}
            className="rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
          >
            Demo: Infant Fever
          </button>
          <button
            type="button"
            onClick={() => loadPreset("uncertain")}
            className="rounded-xl border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Demo: Low-Confidence
          </button>
          <button
            type="button"
            onClick={() => loadPreset("cold")}
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            Demo: Mild Cold
          </button>
        </div>
      </div>

      {/* Live Emergency Warning Banner */}
      {liveWarning?.emergency_warning && (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-red-400 bg-red-50 p-4 text-red-900 shadow-sm dark:border-red-700 dark:bg-red-950/70 dark:text-red-100">
          <AlertOctagon className="mt-0.5 h-6 w-6 shrink-0 text-red-600 animate-pulse" />
          <div className="space-y-1 text-sm">
            <div className="font-bold">Immediate Emergency Warning Detected</div>
            <p>{liveWarning.message}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {liveWarning.detected_signals.map((sig) => (
                <span key={sig} className="rounded-md bg-red-200/80 px-2 py-0.5 text-xs font-semibold text-red-900 dark:bg-red-900 dark:text-red-100">
                  {sig}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Optional Symptom Chat Narrative Box */}
      {chatMode && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5 dark:border-blue-900 dark:bg-blue-950/30">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-900 dark:text-blue-200">
            <Sparkles className="h-4 w-4 text-blue-600" />
            Describe Your Symptoms in Plain Language (Intake Agent NLP Extraction)
          </div>
          <textarea
            rows={3}
            value={chatPrompt}
            onChange={(e) => setChatPrompt(e.target.value)}
            placeholder="Example: My 70-year-old father suddenly started having slurred speech and weakness in his right arm 20 minutes ago..."
            className="mt-3 w-full rounded-xl border border-blue-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={applyChatNarrative}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Populate Intake From Narrative
            </button>
          </div>
        </div>
      )}

      {/* Stepper Indicator */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { num: 1, title: "1. Symptoms & Complaint" },
          { num: 2, title: "2. History, Meds & Allergies" },
          { num: 3, title: "3. Vitals, Notes & Submit" },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() => setStep(item.num)}
            className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
              step === item.num
                ? "border-blue-500 bg-blue-600 text-white shadow-sm"
                : step > item.num
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
            }`}
          >
            {item.title}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-6"
      >
        {step === 1 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Patient Label (Synthetic)
                </label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Duration / Onset
                </label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 2 hours, 3 days"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Chief Complaint <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={chiefComplaint}
                onChange={(e) => setChiefComplaint(e.target.value)}
                placeholder="Primary reason for seeking clinical triage..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Select Present Symptoms
              </label>
              <div className="flex flex-wrap gap-2">
                {QUICK_SYMPTOMS.map((sym) => {
                  const selected = symptoms.includes(sym);
                  return (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => toggleSymptom(sym)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        selected
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {sym}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={customSymptom}
                  onChange={(e) => setCustomSymptom(e.target.value)}
                  placeholder="Add custom symptom..."
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={addCustomSymptom}
                  className="rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white dark:bg-slate-700"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Age (Years)</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g. 45 (0 for infant)"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Infant Age (Months, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  max={36}
                  value={ageMonths}
                  onChange={(e) => setAgeMonths(e.target.value)}
                  placeholder="For infants < 3 yrs"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Sex</label>
                <select
                  value={sex}
                  onChange={(e) => setSex(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option>Female</option>
                  <option>Male</option>
                  <option>Non-binary</option>
                  <option>Unknown</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Existing Medical Conditions (comma-separated)
              </label>
              <input
                type="text"
                value={conditionsInput}
                onChange={(e) => setConditionsInput(e.target.value)}
                placeholder="e.g. Hypertension, Type 2 Diabetes, Asthma"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Current Medications (comma-separated)
                </label>
                <input
                  type="text"
                  value={medsInput}
                  onChange={(e) => setMedsInput(e.target.value)}
                  placeholder="e.g. Warfarin, Metformin, None"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Allergies (comma-separated)
                </label>
                <input
                  type="text"
                  value={allergiesInput}
                  onChange={(e) => setAllergiesInput(e.target.value)}
                  placeholder="e.g. Penicillin, Peanuts, None known"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <Activity className="h-4 w-4 text-blue-600" />
                Vital Signs (optional — missing vitals are flagged by the Safety Gate)
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-[11px] text-slate-500">Heart Rate (bpm)</label>
                  <input type="number" value={hr} onChange={(e) => setHr(e.target.value)} placeholder="e.g. 82" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Systolic BP (mmHg)</label>
                  <input type="number" value={sbp} onChange={(e) => setSbp(e.target.value)} placeholder="e.g. 122" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Diastolic BP (mmHg)</label>
                  <input type="number" value={dbp} onChange={(e) => setDbp(e.target.value)} placeholder="e.g. 78" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Respiratory Rate (/min)</label>
                  <input type="number" value={rr} onChange={(e) => setRr(e.target.value)} placeholder="e.g. 16" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Temperature (°C)</label>
                  <input type="number" step="0.1" value={tempC} onChange={(e) => setTempC(e.target.value)} placeholder="e.g. 37.2" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">SpO2 (%)</label>
                  <input type="number" value={spo2} onChange={(e) => setSpo2(e.target.value)} placeholder="e.g. 98" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Additional Clinical Notes
              </label>
              <textarea
                rows={3}
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Onset details, triggers, or contextual notes..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="rounded-xl border border-dashed border-slate-300 p-4 dark:border-slate-700">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <FileUp className="h-4 w-4 text-blue-600" />
                  <span>{uploadedName ? `Attached: ${uploadedName}` : "Optional: Upload clinical report or discharge note (.txt, .md, .csv)"}</span>
                </div>
                <input type="file" accept=".txt,.md,.csv,.json" onChange={handleFileUpload} className="hidden" />
                <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  Choose File
                </span>
              </label>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(3, s + 1))}
              className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Continue <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? "Running 7-Agent Safety Pipeline..." : "Run Safety-Gated Triage"}
            </button>
          )}
        </div>
      </form>

      <DisclaimerBanner />
    </div>
  );
};

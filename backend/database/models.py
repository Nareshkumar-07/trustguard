"""Pydantic data models for TrustGuard API and multi-agent pipeline."""

from __future__ import annotations

from typing import Any, Literal, Optional
from pydantic import BaseModel, Field

UrgencyLevel = Literal["Immediate", "Urgent", "Semi-Urgent", "Routine"]
SafetyStatus = Literal["PASSED", "PASSED_WITH_WARNINGS", "NEEDS_HUMAN_REVIEW", "BLOCKED_UNSAFE"]
ReviewAction = Literal["approved", "modified", "rejected", "more_info_requested", "resolved"]
UserRole = Literal["Patient", "Nurse", "Clinician", "Administrator"]


class VitalSigns(BaseModel):
    heart_rate: Optional[int] = Field(None, ge=20, le=260, description="Beats per minute")
    blood_pressure_systolic: Optional[int] = Field(None, ge=40, le=280)
    blood_pressure_diastolic: Optional[int] = Field(None, ge=20, le=180)
    respiratory_rate: Optional[int] = Field(None, ge=4, le=80)
    temperature_c: Optional[float] = Field(None, ge=30.0, le=45.0)
    spo2: Optional[int] = Field(None, ge=40, le=100, description="Oxygen saturation %")


class IntakeRequest(BaseModel):
    patient_name: str = Field(default="Synthetic Patient", min_length=1, max_length=120)
    chief_complaint: str = Field(..., min_length=2, max_length=500)
    symptoms: list[str] = Field(default_factory=list)
    duration: str = Field(default="")
    age: Optional[int] = Field(None, ge=0, le=120)
    age_months: Optional[int] = Field(None, ge=0, le=1440, description="Optional precise age in months for infants")
    sex: str = Field(default="Unknown")
    existing_conditions: list[str] = Field(default_factory=list)
    current_medications: list[str] = Field(default_factory=list)
    allergies: list[str] = Field(default_factory=list)
    vitals: Optional[VitalSigns] = None
    additional_notes: str = Field(default="")
    uploaded_report_text: Optional[str] = Field(default=None, description="Extracted or pasted clinical note/report")
    uploaded_report_name: Optional[str] = None


class EvidenceCitation(BaseModel):
    doc_id: str
    title: str
    category: str
    source: str
    source_url: str
    effective_date: str
    passage: str
    relevance_score: float


class SafetyFinding(BaseModel):
    check_name: str
    passed: bool
    severity: Literal["info", "warning", "critical"]
    detail: str


class ExplanationOutput(BaseModel):
    short_summary: str
    why_urgency_selected: str
    influencing_symptoms: list[str]
    red_flags_explained: list[str]
    supporting_evidence_summary: str
    missing_information_impact: str
    next_steps: list[str]
    clinician_detailed_reasoning: str
    disclaimer: str


class ClinicianActionRequest(BaseModel):
    action: ReviewAction
    final_urgency: Optional[UrgencyLevel] = None
    clinical_notes: str = ""
    requested_info: str = ""


class LoginRequest(BaseModel):
    username: str
    password: str


class UserPublic(BaseModel):
    id: str
    username: str
    full_name: str
    role: UserRole
    specialty: str = ""

"""SQLite database initialization and connection management."""

from __future__ import annotations

import os
import sqlite3
from contextlib import contextmanager
from typing import Iterator

from config import DB_PATH


def get_connection() -> sqlite3.Connection:
    db_path = os.getenv("TRUSTGUARD_DB_PATH") or str(DB_PATH)
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


@contextmanager
def db_session() -> Iterator[sqlite3.Connection]:
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create database tables if they do not exist."""
    with db_session() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                full_name TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('Patient', 'Nurse', 'Clinician', 'Administrator')),
                specialty TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS cases (
                id TEXT PRIMARY KEY,
                patient_name TEXT NOT NULL,
                submitted_by TEXT NOT NULL,
                submitted_role TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                status TEXT NOT NULL,
                intake_raw_json TEXT NOT NULL,
                intake_structured_json TEXT NOT NULL,
                urgency_level TEXT NOT NULL,
                risk_score REAL NOT NULL,
                confidence_score REAL NOT NULL,
                safety_status TEXT NOT NULL,
                requires_human_review INTEGER NOT NULL DEFAULT 0,
                red_flags_json TEXT NOT NULL,
                missing_info_json TEXT NOT NULL,
                concerning_conditions_json TEXT NOT NULL,
                recommended_steps_json TEXT NOT NULL,
                evidence_json TEXT NOT NULL,
                safety_findings_json TEXT NOT NULL,
                explanation_json TEXT NOT NULL,
                processing_time_ms REAL NOT NULL DEFAULT 0.0,
                model_mode TEXT NOT NULL DEFAULT 'mock'
            );

            CREATE TABLE IF NOT EXISTS clinician_reviews (
                id TEXT PRIMARY KEY,
                case_id TEXT NOT NULL,
                reviewer_username TEXT NOT NULL,
                reviewer_name TEXT NOT NULL,
                action TEXT NOT NULL CHECK(action IN ('pending', 'approved', 'modified', 'rejected', 'more_info_requested', 'resolved')),
                original_urgency TEXT NOT NULL,
                final_urgency TEXT NOT NULL,
                clinical_notes TEXT DEFAULT '',
                requested_info TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY(case_id) REFERENCES cases(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_id TEXT UNIQUE NOT NULL,
                timestamp TEXT NOT NULL,
                case_id TEXT NOT NULL,
                agent_name TEXT NOT NULL,
                step_order INTEGER NOT NULL,
                input_json TEXT NOT NULL,
                output_json TEXT NOT NULL,
                tool_calls_json TEXT NOT NULL,
                retrieved_evidence_json TEXT NOT NULL,
                confidence_score REAL,
                safety_status TEXT,
                human_decision TEXT,
                final_outcome TEXT
            );

            CREATE TABLE IF NOT EXISTS feedback_learning (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                case_id TEXT NOT NULL,
                symptom_signature TEXT NOT NULL,
                ai_urgency TEXT NOT NULL,
                clinician_urgency TEXT NOT NULL,
                action TEXT NOT NULL,
                notes TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_cases_created_at ON cases(created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_cases_urgency ON cases(urgency_level);
            CREATE INDEX IF NOT EXISTS idx_cases_safety ON cases(safety_status);
            CREATE INDEX IF NOT EXISTS idx_audit_case_id ON audit_logs(case_id);
            CREATE INDEX IF NOT EXISTS idx_reviews_case_id ON clinician_reviews(case_id);
            """
        )

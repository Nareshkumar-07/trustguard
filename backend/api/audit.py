"""Immutable audit trail search and JSON/CSV export API."""

from __future__ import annotations

import json
from typing import Optional

from fastapi import APIRouter
from fastapi.responses import Response

from agents.audit_agent import export_audit_csv, query_audit_logs

router = APIRouter(prefix="/api/audit", tags=["Audit Trail"])


@router.get("/logs")
def list_audit_logs(
    case_id: Optional[str] = None,
    agent_name: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 200,
) -> list[dict]:
    return query_audit_logs(case_id=case_id, agent_name=agent_name, search=search, limit=limit)


@router.get("/export/json")
def export_audit_json(case_id: Optional[str] = None, search: Optional[str] = None) -> Response:
    logs = query_audit_logs(case_id=case_id, search=search, limit=1000)
    return Response(
        content=json.dumps(logs, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": 'attachment; filename="trustguard_audit_trail.json"'},
    )


@router.get("/export/csv")
def export_audit_csv_endpoint(case_id: Optional[str] = None, search: Optional[str] = None) -> Response:
    logs = query_audit_logs(case_id=case_id, search=search, limit=1000)
    csv_text = export_audit_csv(logs)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="trustguard_audit_trail.csv"'},
    )

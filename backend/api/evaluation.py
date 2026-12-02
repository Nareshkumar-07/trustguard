"""Evaluation benchmark API comparing Single-Agent Baseline vs TrustGuard."""

from __future__ import annotations

from fastapi import APIRouter

from evaluation.evaluator import run_benchmark

router = APIRouter(prefix="/api/evaluation", tags=["Evaluation"])


@router.get("/benchmark")
def get_benchmark() -> dict:
    return run_benchmark()

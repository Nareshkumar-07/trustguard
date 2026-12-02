"""TrustGuard FastAPI backend entry point."""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from agents.orchestrator import event_bus
from api import analytics, audit, auth, clinician, evaluation, knowledge, triage
from config import MANDATORY_DISCLAIMER, MOCK_MODE
from database.db import init_db
from database.seed import seed_database
from knowledge_base.vector_store import vector_store


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    kb_count = vector_store.load()
    seed_stats = seed_database()
    print(f"[TrustGuard] Knowledge base loaded: {kb_count} guidelines")
    print(f"[TrustGuard] Database seeded: {seed_stats}")
    print(f"[TrustGuard] Reasoning mode: {'MOCK_ENGINE' if MOCK_MODE else 'OPENAI_GPT'}")
    yield


app = FastAPI(
    title="TrustGuard Clinical Triage & Decision-Support API",
    description="Safety-Gated Multi-Agent Clinical Triage and Decision-Support System with Human-in-the-Loop Verification",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(triage.router)
app.include_router(clinician.router)
app.include_router(audit.router)
app.include_router(analytics.router)
app.include_router(knowledge.router)
app.include_router(evaluation.router)


@app.get("/api/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "TrustGuard",
        "mock_mode": MOCK_MODE,
        "knowledge_base_count": len(vector_store.documents),
        "disclaimer": MANDATORY_DISCLAIMER,
    }


@app.websocket("/ws/events")
async def websocket_events(websocket: WebSocket) -> None:
    await websocket.accept()
    queue = event_bus.subscribe()
    try:
        await websocket.send_json({"type": "connected", "mock_mode": MOCK_MODE})
        while True:
            try:
                event = await asyncio.wait_for(queue.get(), timeout=20.0)
                await websocket.send_json(event)
            except asyncio.TimeoutError:
                await websocket.send_json({"type": "heartbeat"})
    except WebSocketDisconnect:
        pass
    finally:
        event_bus.unsubscribe(queue)

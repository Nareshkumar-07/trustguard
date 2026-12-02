"""2. Evidence Agent: RAG retrieval over curated clinical guidelines."""

from __future__ import annotations

from typing import Any

from agents.base import AgentExecutionResult
from knowledge_base.vector_store import vector_store

EVIDENCE_SYSTEM_PROMPT = (
    "You are the TrustGuard Evidence Agent. Query the curated local clinical knowledge base "
    "using RAG to retrieve relevant triage guidelines, red-flag symptom rules, emergency protocols, "
    "and medication/allergy safety rules. Return evidence passages with source title, document ID, "
    "source URL, effective date, and relevance score. Never fabricate citations."
)


def run_evidence_agent(structured_intake: dict[str, Any], top_k: int = 4) -> AgentExecutionResult:
    query_parts = [
        structured_intake.get("chief_complaint", ""),
        " ".join(structured_intake.get("normalized_symptoms", [])),
        " ".join(structured_intake.get("existing_conditions", [])),
        " ".join(structured_intake.get("current_medications", [])),
        structured_intake.get("combined_clinical_text", ""),
    ]
    age_months = structured_intake.get("age_months")
    if age_months is not None and age_months < 3:
        query_parts.append("infant under 3 months pediatric fever newborn")

    query = " ".join(p for p in query_parts if p).strip()
    retrieved = vector_store.search(query=query, top_k=top_k)

    # Always ensure general protocol citation is available if query had sparse matches
    if not retrieved:
        retrieved = vector_store.search(query="general triage protocols escalation", top_k=2)

    output_payload = {
        "query_summary": query[:280],
        "citation_count": len(retrieved),
        "citations": retrieved,
        "grounding_available": len(retrieved) > 0,
    }

    top_rel = retrieved[0]["relevance_score"] if retrieved else 0.3
    confidence = round(min(97.0, max(50.0, top_rel * 100.0)), 1)

    return AgentExecutionResult(
        agent_name="Evidence Agent",
        role="RAG Clinical Guideline Retrieval",
        system_prompt=EVIDENCE_SYSTEM_PROMPT,
        input_payload={"chief_complaint": structured_intake.get("chief_complaint"), "symptoms": structured_intake.get("normalized_symptoms")},
        output_payload=output_payload,
        tool_calls=[{"tool": "clinical_vector_store.search", "query_len": len(query), "top_k": top_k, "hits": len(retrieved)}],
        retrieved_evidence=retrieved,
        confidence_score=confidence,
    )

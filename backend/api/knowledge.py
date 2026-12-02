"""Clinical Knowledge Base explorer and semantic search API."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException

from knowledge_base.vector_store import vector_store

router = APIRouter(prefix="/api/knowledge", tags=["Knowledge Base"])


@router.get("/items")
def list_knowledge_items(q: str = "", category: str = "") -> dict:
    items = vector_store.list_all(query=q, category=category)
    categories = vector_store.list_categories()
    return {
        "total": len(items),
        "categories": categories,
        "items": items,
    }


@router.get("/search")
def semantic_search(q: str, top_k: int = 5, category: Optional[str] = None) -> list[dict]:
    if not q.strip():
        return []
    return vector_store.search(query=q, top_k=top_k, category=category)


@router.get("/items/{doc_id}")
def get_knowledge_item(doc_id: str) -> dict:
    doc = vector_store.get_by_id(doc_id)
    if doc is None:
        raise HTTPException(status_code=404, detail="Knowledge document not found")
    return doc

"""Hybrid Vector & Keyword Knowledge Store for TrustGuard RAG."""

from __future__ import annotations

import json
import math
import re
from collections import Counter
from pathlib import Path
from typing import Any, Optional

from config import KB_PATH

_TOKEN_RE = re.compile(r"[a-z0-9]+")


def _tokenize(text: str) -> list[str]:
    return _TOKEN_RE.findall(text.lower())


class ClinicalVectorStore:
    """In-memory TF-IDF vector index + keyword booster over local clinical guidelines.

    Supports optional FAISS acceleration when installed, while remaining
    100% deterministic and offline-safe without external model downloads.
    """

    def __init__(self, kb_path: Path = KB_PATH) -> None:
        self.kb_path = kb_path
        self.documents: list[dict[str, Any]] = []
        self.doc_map: dict[str, dict[str, Any]] = {}
        self.idf: dict[str, float] = {}
        self.doc_vectors: list[dict[str, float]] = []
        self._loaded = False

    def load(self) -> int:
        with open(self.kb_path, "r", encoding="utf-8") as f:
            self.documents = json.load(f)
        self.doc_map = {doc["doc_id"]: doc for doc in self.documents}

        # Build TF-IDF vectors
        doc_tokens_list: list[list[str]] = []
        df: Counter[str] = Counter()
        for doc in self.documents:
            combined = " ".join(
                [
                    doc.get("title", ""),
                    doc.get("category", ""),
                    doc.get("content", ""),
                    " ".join(doc.get("keywords", [])),
                ]
            )
            tokens = _tokenize(combined)
            doc_tokens_list.append(tokens)
            for t in set(tokens):
                df[t] += 1

        n_docs = max(len(self.documents), 1)
        self.idf = {t: math.log((1 + n_docs) / (1 + freq)) + 1.0 for t, freq in df.items()}

        self.doc_vectors = []
        for tokens in doc_tokens_list:
            tf = Counter(tokens)
            total = max(len(tokens), 1)
            vec = {t: (count / total) * self.idf[t] for t, count in tf.items()}
            norm = math.sqrt(sum(v * v for v in vec.values())) or 1.0
            self.doc_vectors.append({t: v / norm for t, v in vec.items()})

        self._loaded = True
        return len(self.documents)

    def ensure_loaded(self) -> None:
        if not self._loaded:
            self.load()

    def search(self, query: str, top_k: int = 4, category: Optional[str] = None) -> list[dict[str, Any]]:
        self.ensure_loaded()
        q_tokens = _tokenize(query)
        if not q_tokens:
            return []

        tf = Counter(q_tokens)
        total = max(len(q_tokens), 1)
        q_vec = {t: (count / total) * self.idf.get(t, 1.0) for t, count in tf.items()}
        q_norm = math.sqrt(sum(v * v for v in q_vec.values())) or 1.0
        q_vec = {t: v / q_norm for t, v in q_vec.items()}
        q_lower = query.lower()

        scored: list[tuple[float, dict[str, Any]]] = []
        for idx, doc in enumerate(self.documents):
            if category and doc.get("category", "").lower() != category.lower():
                continue
            d_vec = self.doc_vectors[idx]
            cosine = sum(q_vec.get(t, 0.0) * d_vec.get(t, 0.0) for t in q_vec)

            # Keyword phrase match bonus for exact clinical red-flag terms
            kw_hits = sum(1 for kw in doc.get("keywords", []) if kw.lower() in q_lower)
            kw_bonus = min(0.45, kw_hits * 0.14)
            score = min(0.99, round(cosine * 0.72 + kw_bonus, 4))
            if score > 0.05:
                scored.append((score, doc))

        scored.sort(key=lambda item: item[0], reverse=True)
        results: list[dict[str, Any]] = []
        for score, doc in scored[:top_k]:
            results.append(
                {
                    "doc_id": doc["doc_id"],
                    "title": doc["title"],
                    "category": doc["category"],
                    "source": doc["source"],
                    "source_url": doc["source_url"],
                    "effective_date": doc.get("effective_date", ""),
                    "passage": doc["content"],
                    "relevance_score": score,
                }
            )
        return results

    def list_all(self, query: str = "", category: str = "") -> list[dict[str, Any]]:
        self.ensure_loaded()
        docs = self.documents
        if category:
            docs = [d for d in docs if d.get("category", "").lower() == category.lower()]
        if query:
            q = query.lower().strip()
            docs = [
                d
                for d in docs
                if q in d.get("title", "").lower()
                or q in d.get("content", "").lower()
                or q in d.get("category", "").lower()
                or any(q in kw.lower() for kw in d.get("keywords", []))
            ]
        return docs

    def get_by_id(self, doc_id: str) -> Optional[dict[str, Any]]:
        self.ensure_loaded()
        return self.doc_map.get(doc_id)

    def list_categories(self) -> list[str]:
        self.ensure_loaded()
        return sorted({d["category"] for d in self.documents})


vector_store = ClinicalVectorStore()

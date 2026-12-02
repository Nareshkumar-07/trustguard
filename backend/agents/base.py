"""Base agent definitions and LLM adapter (OpenAI or deterministic clinical mock)."""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass, field
from typing import Any, Optional

from config import MOCK_MODE, OPENAI_API_KEY, OPENAI_MODEL

logger = logging.getLogger("trustguard.agents")


@dataclass
class AgentExecutionResult:
    agent_name: str
    role: str
    system_prompt: str
    input_payload: dict[str, Any]
    output_payload: dict[str, Any]
    tool_calls: list[dict[str, Any]] = field(default_factory=list)
    retrieved_evidence: list[dict[str, Any]] = field(default_factory=list)
    confidence_score: Optional[float] = None
    safety_status: Optional[str] = None


class LLMAdapter:
    """Provides optional OpenAI GPT JSON completion with deterministic mock fallback."""

    def __init__(self) -> None:
        self.mock_mode = MOCK_MODE
        self._client = None
        if not self.mock_mode and OPENAI_API_KEY:
            try:
                from openai import OpenAI

                self._client = OpenAI(api_key=OPENAI_API_KEY)
            except Exception as exc:
                logger.warning("OpenAI client unavailable (%s); falling back to mock mode.", exc)
                self.mock_mode = True

    def complete_json(self, system_prompt: str, user_prompt: str) -> Optional[dict[str, Any]]:
        if self.mock_mode or self._client is None:
            return None
        try:
            response = self._client.chat.completions.create(
                model=OPENAI_MODEL,
                temperature=0.1,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            )
            content = response.choices[0].message.content or "{}"
            return json.loads(content)
        except Exception as exc:
            logger.warning("OpenAI API call failed (%s); falling back to deterministic engine.", exc)
            return None


llm_adapter = LLMAdapter()

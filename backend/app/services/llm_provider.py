# LLM Provider with Lightweight Mode toggle
# Set LIGHTWEIGHT_MODE=true in environment to use mock responses
import os
import json
from typing import List, Dict, Any, Optional

LIGHTWEIGHT_MODE = os.getenv("LIGHTWEIGHT_MODE", "true").lower() == "true"

# Try to import litellm if not in lightweight mode
if not LIGHTWEIGHT_MODE:
    try:
        from litellm import completion, embedding
        print("LLM Provider: Using litellm for AI features")
    except ImportError:
        print("Warning: litellm not installed. Falling back to lightweight mode.")
        LIGHTWEIGHT_MODE = True

class LLMProvider:
    def __init__(self, model: str = "gpt-3.5-turbo"):
        self.default_model = model

    def chat(self, messages: List[Dict[str, str]], model: Optional[str] = None) -> str:
        """
        LLM chat completion - uses real LLM or mock based on mode.
        """
        if LIGHTWEIGHT_MODE:
            # Return mock structured response
            mock_response = {
                "summary": "System is operating normally. (Lightweight Mode - Mock Response)",
                "insights": ["Mock insight: Latency is within acceptable range.", "Mock insight: No critical errors detected."],
                "recommendations": ["Enable Full Mode for real AI analysis."],
                "failure_clusters": [{"name": "None", "count": 0, "description": "No failures in mock mode."}],
                "root_cause_analysis": ["Mock mode active - no real analysis performed."]
            }
            return json.dumps(mock_response)
        else:
            response = completion(
                model=model or self.default_model,
                messages=messages
            )
            return response.choices[0].message.content

    def get_embedding(self, text: str, model: str = "text-embedding-ada-002") -> List[float]:
        """
        Get text embedding - uses real API or mock based on mode.
        """
        if LIGHTWEIGHT_MODE:
            return [0.0] * 1536
        else:
            response = embedding(
                model=model,
                input=[text]
            )
            return response.data[0].embedding

# Global instance
llm_service = LLMProvider()

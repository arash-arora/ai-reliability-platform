from langflow.custom import Component
from langflow.schema import Data
from typing import Optional, Dict, Any
import requests
import os

class AgentOpsGovernance(Component):
    display_name = "AgentOps Governance"
    description = "Checks agent actions against AI Insights Tower policies."
    icon = "shield"

    def build_config(self):
        return {
            "api_url": {"display_name": "Insights Platform URL", "value": "http://localhost:8000"},
            "agent_name": {"display_name": "Agent Name", "value": "LangFlow-Bot"},
            "input_text": {"display_name": "User Input", "multiline": True},
            "output_text": {"display_name": "Agent Response (Optional)", "multiline": True},
        }

    def build(
        self,
        api_url: str,
        agent_name: str,
        input_text: str,
        output_text: Optional[str] = ""
    ) -> Data:
        
        # 1. Construct Payload
        payload = {
            "agent": agent_name,
            "action": "chat_completion",
            "input_text": input_text,
            "output_text": output_text or "",
            "metadata": {"source": "langflow"}
        }

        try:
            # 2. Call Governance API
            response = requests.post(f"{api_url}/governance/evaluate", json=payload)
            response.raise_for_status()
            result = response.json()
            
            allowed = result.get("allowed", True)
            violations = result.get("violations", [])

            # 3. Return Result
            if not allowed:
                # Store violation in data
                return Data(
                    value=f"BLOCKED: {', '.join(violations)}",
                    status="blocked"
                )
            
            return Data(
                value=output_text if output_text else input_text,
                status="allowed"
            )

        except Exception as e:
            return Data(value=f"Governance Check Failed: {str(e)}", status="error")

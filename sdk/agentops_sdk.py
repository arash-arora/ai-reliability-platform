"""
AgentOps Policy Enforcer SDK

This SDK provides easy integration with the AI Insights Tower governance system.
It allows agents to automatically enforce policies like PII masking, rate limiting,
human-in-the-loop approvals, and audit logging.

Installation:
    pip install requests

Usage:
    from agentops_sdk import PolicyEnforcer
    
    enforcer = PolicyEnforcer(api_url="http://localhost:8000", agent_name="MyAgent")
    
    # Decorator pattern
    @enforcer.apply_policies
    def my_agent_function(input_text):
        return llm.chat(input_text)
    
    # Manual evaluation
    result = enforcer.evaluate(action="classify", output_text=response)
"""

import requests
from functools import wraps
from typing import Dict, Any, Optional, Callable
import json


class PolicyEnforcer:
    """
    SDK for enforcing governance policies on AI agents.
    
    Attributes:
        api_url: The base URL of the AI Insights Tower backend
        agent_name: The name of this agent for audit logging
    """
    
    def __init__(self, api_url: str = "http://localhost:8000", agent_name: str = "DefaultAgent"):
        self.api_url = api_url.rstrip('/')
        self.agent_name = agent_name
        self._session = requests.Session()
    
    def evaluate(
        self,
        action: str,
        input_text: Optional[str] = None,
        output_text: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Evaluate policies against an agent action.
        
        Args:
            action: The action being performed (e.g., "classify_incident", "escalate")
            input_text: The input text to the agent (for pre-action checks)
            output_text: The output text from the agent (for post-action checks)
            metadata: Additional context for policy evaluation
        
        Returns:
            dict with keys:
                - allowed: bool - Whether the action is allowed
                - blocked_by: str|None - Name of blocking policy
                - requires_approval: bool - Whether HITL approval is needed
                - modifications: dict - Any modifications made (e.g., PII masking)
                - modified_output: str - The output after applying modifications
        """
        try:
            response = self._session.post(
                f"{self.api_url}/governance/policies/evaluate",
                json={
                    "agent": self.agent_name,
                    "action": action,
                    "input_text": input_text or "",
                    "output_text": output_text or "",
                    "metadata": metadata or {}
                },
                timeout=10
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            # Fail open - if the policy server is unavailable, allow the action
            # In production, you may want to fail closed instead
            print(f"[PolicyEnforcer] Warning: Could not reach policy server: {e}")
            return {
                "allowed": True,
                "blocked_by": None,
                "requires_approval": False,
                "modifications": {},
                "modified_output": output_text or "",
                "error": str(e)
            }
    
    def log_action(
        self,
        action: str,
        status: str = "success",
        user: str = "system",
        details: Optional[Dict[str, Any]] = None
    ) -> bool:
        """
        Log an action to the audit trail.
        
        Args:
            action: Description of the action taken
            status: One of "success", "blocked", "review"
            user: The user who triggered this action
            details: Additional details to log
        
        Returns:
            bool indicating success
        """
        try:
            response = self._session.post(
                f"{self.api_url}/governance/audit-logs",
                json={
                    "agent": self.agent_name,
                    "action": action,
                    "user": user,
                    "status": status,
                    "details": details or {}
                },
                timeout=5
            )
            response.raise_for_status()
            return True
        except requests.exceptions.RequestException as e:
            print(f"[PolicyEnforcer] Warning: Could not log action: {e}")
            return False
    
    def request_approval(
        self,
        action: str,
        context: Optional[Dict[str, Any]] = None,
        timeout_seconds: int = 300
    ) -> Dict[str, Any]:
        """
        Request human-in-the-loop approval for an action.
        
        Args:
            action: The action requiring approval
            context: Additional context for the approver
            timeout_seconds: How long to wait for approval
        
        Returns:
            dict with approval status
        """
        # In production, this would create a pending approval request
        # and wait for human response via webhook or polling
        self.log_action(
            action=f"HITL approval requested: {action}",
            status="review",
            details=context
        )
        
        return {
            "status": "pending",
            "action": action,
            "message": "Approval request submitted. Check the governance dashboard."
        }
    
    def get_policies(self) -> list:
        """Get all active policies for this agent."""
        try:
            response = self._session.get(
                f"{self.api_url}/governance/policies",
                timeout=10
            )
            response.raise_for_status()
            policies = response.json()
            # Filter to policies that apply to this agent
            return [
                p for p in policies 
                if "All Agents" in p.get("applied_to", []) or self.agent_name in p.get("applied_to", [])
            ]
        except requests.exceptions.RequestException as e:
            print(f"[PolicyEnforcer] Warning: Could not fetch policies: {e}")
            return []
    
    def apply_policies(self, func: Callable) -> Callable:
        """
        Decorator to automatically apply policies to an agent function.
        
        The decorated function should return a string (the agent's output).
        Policies will be applied to both input and output.
        
        Example:
            @enforcer.apply_policies
            def classify_incident(input_text):
                return llm.chat(input_text)
        """
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Get input text from first argument or keyword
            input_text = args[0] if args else kwargs.get('input_text', '')
            
            # Pre-action evaluation
            pre_check = self.evaluate(
                action=func.__name__,
                input_text=str(input_text),
                metadata={"phase": "pre-action"}
            )
            
            if not pre_check.get("allowed", True):
                self.log_action(
                    action=f"{func.__name__} blocked",
                    status="blocked",
                    details={"reason": pre_check.get("blocked_by")}
                )
                raise PolicyBlockedError(
                    f"Action blocked by policy: {pre_check.get('blocked_by')}"
                )
            
            if pre_check.get("requires_approval"):
                approval = self.request_approval(
                    action=func.__name__,
                    context={"input": str(input_text)[:500]}
                )
                # In production, you would wait for approval here
                # For now, we proceed with a warning
                print(f"[PolicyEnforcer] HITL approval requested for {func.__name__}")
            
            # Execute the function
            result = func(*args, **kwargs)
            
            # Post-action evaluation (apply modifications like PII masking)
            post_check = self.evaluate(
                action=func.__name__,
                output_text=str(result),
                metadata={"phase": "post-action"}
            )
            
            # Log the action
            self.log_action(
                action=func.__name__,
                status="success",
                details={
                    "modifications": post_check.get("modifications", {}),
                    "input_length": len(str(input_text)),
                    "output_length": len(str(result))
                }
            )
            
            # Return modified output if any modifications were applied
            return post_check.get("modified_output", result)
        
        return wrapper


class PolicyBlockedError(Exception):
    """Raised when an action is blocked by a governance policy."""
    pass


# Convenience function for quick setup
def create_enforcer(api_url: str = "http://localhost:8000", agent_name: str = "DefaultAgent") -> PolicyEnforcer:
    """Create a PolicyEnforcer instance."""
    return PolicyEnforcer(api_url=api_url, agent_name=agent_name)


# Example usage
if __name__ == "__main__":
    # Initialize the enforcer
    enforcer = PolicyEnforcer(
        api_url="http://localhost:8000",
        agent_name="ExampleAgent"
    )
    
    # Example 1: Manual evaluation
    print("Testing policy evaluation...")
    result = enforcer.evaluate(
        action="process_customer_data",
        output_text="Customer John Doe, SSN: 123-45-6789, Email: john@example.com"
    )
    print(f"Original had PII, modified output: {result.get('modified_output')}")
    
    # Example 2: Decorator pattern
    @enforcer.apply_policies
    def classify_ticket(input_text: str) -> str:
        # Simulate LLM response
        return f"Classification: HIGH priority for input about '{input_text[:50]}...'"
    
    try:
        response = classify_ticket("Server is down!")
        print(f"Classification result: {response}")
    except PolicyBlockedError as e:
        print(f"Blocked: {e}")
    
    # Example 3: Log a custom action
    enforcer.log_action(
        action="Manual ticket escalation",
        status="success",
        user="admin@company.com",
        details={"ticket_id": "INC001234"}
    )
    print("Action logged successfully")

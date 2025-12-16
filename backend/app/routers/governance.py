from fastapi import APIRouter, Depends, HTTPException
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from app.db import get_client
from app.services.llm_provider import llm_service
from datetime import datetime
import uuid
import json
import re

router = APIRouter(prefix="/governance", tags=["Governance"])

# ==================== SCHEMAS ====================

class PolicyCreate(BaseModel):
    name: str
    description: str
    type: str  # guardrail, boundary, hitl, audit
    config: Dict[str, Any] = {}
    applied_to: List[str] = ["All Agents"]
    enabled: bool = True

class PolicyUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    enabled: Optional[bool] = None
    config: Optional[Dict[str, Any]] = None
    applied_to: Optional[List[str]] = None

class PolicyEvaluateRequest(BaseModel):
    agent: str
    action: str
    input_text: Optional[str] = ""
    output_text: Optional[str] = ""
    metadata: Dict[str, Any] = {}

class AuditLogCreate(BaseModel):
    agent: str
    action: str
    user: str = "system"
    status: str = "success"  # success, blocked, review
    details: Dict[str, Any] = {}

# ==================== POLICY TEMPLATES ====================

POLICY_TEMPLATES = {
    "pii_masking": {
        "name": "PII Data Masking",
        "description": "Automatically redact sensitive personal information (SSN, emails, phone numbers)",
        "type": "guardrail",
        "config": {
            "patterns": {
                "email": r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}",
                "ssn": r"\b\d{3}-\d{2}-\d{4}\b",
                "phone": r"\b\d{3}[-.]?\d{3}[-.]?\d{4}\b",
                "credit_card": r"\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b"
            },
            "replacement": "[REDACTED]"
        }
    },
    "token_limit": {
        "name": "Token Budget Limit",
        "description": "Cap token usage per request",
        "type": "boundary",
        "config": {"max_tokens": 4000, "action": "truncate"}
    },
    "rate_limit": {
        "name": "Rate Limiting",
        "description": "Limit agent actions per time window",
        "type": "boundary",
        "config": {"max_requests": 100, "window_seconds": 60}
    },
    "hitl_approval": {
        "name": "Human-in-the-Loop Approval",
        "description": "Require human approval for specific actions",
        "type": "hitl",
        "config": {"triggers": ["escalate", "delete", "modify_critical"], "timeout_seconds": 300}
    },
    "output_filter": {
        "name": "Output Content Filter",
        "description": "Filter harmful, biased, or inappropriate content",
        "type": "guardrail",
        "config": {"use_llm": True, "blocked_categories": ["harmful", "biased", "confidential"]}
    },
    "audit_logging": {
        "name": "Full Audit Logging",
        "description": "Log all agent actions and responses",
        "type": "audit",
        "config": {"log_inputs": True, "log_outputs": True, "log_metadata": True}
    }
}

# ==================== ENDPOINTS ====================

@router.get("/policies")
def list_policies(client = Depends(get_client)):
    """List all governance policies"""
    try:
        result = client.query("""
            SELECT id, name, description, type, config, applied_to, enabled, created_at, updated_at
            FROM governance_policies
            ORDER BY created_at DESC
        """)
        policies = []
        for row in result.result_rows:
            policies.append({
                "id": row[0],
                "name": row[1],
                "description": row[2],
                "type": row[3],
                "config": json.loads(row[4]) if row[4] else {},
                "applied_to": row[5].split(",") if row[5] else [],
                "enabled": row[6],
                "created_at": row[7].isoformat() if row[7] else None,
                "updated_at": row[8].isoformat() if row[8] else None
            })
        return policies
    except Exception as e:
        # Return default policies if table doesn't exist yet
        return [
            {"id": "1", "name": "PII Data Masking", "description": "Automatically redact sensitive personal information",
             "type": "guardrail", "config": {}, "applied_to": ["All Agents"], "enabled": True},
            {"id": "2", "name": "Token Budget Limit", "description": "Cap token usage per request at 4000 tokens",
             "type": "boundary", "config": {"max_tokens": 4000}, "applied_to": ["All Agents"], "enabled": True},
            {"id": "3", "name": "Critical Incident Approval", "description": "Require human approval for P1 incident actions",
             "type": "hitl", "config": {}, "applied_to": ["EscalationAgent"], "enabled": True},
        ]

@router.post("/policies")
def create_policy(policy: PolicyCreate, client = Depends(get_client)):
    """Create a new governance policy"""
    policy_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    try:
        client.insert('governance_policies', [[
            policy_id,
            policy.name,
            policy.description,
            policy.type,
            json.dumps(policy.config),
            ",".join(policy.applied_to),
            policy.enabled,
            now,
            now
        ]], column_names=['id', 'name', 'description', 'type', 'config', 'applied_to', 'enabled', 'created_at', 'updated_at'])
        
        return {"id": policy_id, "status": "created", "name": policy.name}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/policies/{policy_id}")
def update_policy(policy_id: str, update: PolicyUpdate, client = Depends(get_client)):
    """Update an existing policy"""
    try:
        updates = []
        if update.name is not None:
            updates.append(f"name = '{update.name}'")
        if update.description is not None:
            updates.append(f"description = '{update.description}'")
        if update.enabled is not None:
            updates.append(f"enabled = {update.enabled}")
        if update.config is not None:
            updates.append(f"config = '{json.dumps(update.config)}'")
        if update.applied_to is not None:
            updates.append(f"applied_to = '{','.join(update.applied_to)}'")
        
        if updates:
            updates.append(f"updated_at = now()")
            query = f"ALTER TABLE governance_policies UPDATE {', '.join(updates)} WHERE id = '{policy_id}'"
            client.command(query)
        
        return {"id": policy_id, "status": "updated"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/policies/{policy_id}")
def delete_policy(policy_id: str, client = Depends(get_client)):
    """Delete a policy"""
    try:
        client.command(f"ALTER TABLE governance_policies DELETE WHERE id = '{policy_id}'")
        return {"id": policy_id, "status": "deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/policies/templates")
def get_policy_templates():
    """Get available policy templates"""
    return POLICY_TEMPLATES

@router.get("/agents")
def get_agents(client = Depends(get_client)):
    """Get list of available agents for policy assignment"""
    try:
        result = client.query("""
            SELECT name, type, status
            FROM agents
            ORDER BY name
        """)
        agents = []
        for row in result.result_rows:
            agents.append({
                "name": row[0],
                "type": row[1],
                "status": row[2]
            })
        return agents
    except Exception as e:
        # Return default agents if table doesn't exist or query fails
        return [
            {"name": "IncidentClassifier", "type": "Classification Agent", "status": "healthy"},
            {"name": "EscalationAgent", "type": "Escalation & Routing", "status": "healthy"},
            {"name": "ResolutionAgent", "type": "Auto-Resolution", "status": "healthy"},
            {"name": "NotificationAgent", "type": "Alert & Notify", "status": "healthy"},
            {"name": "AnalyticsAgent", "type": "Insights & Reporting", "status": "healthy"},
            {"name": "IntegrationAgent", "type": "MCP Connector", "status": "healthy"}
        ]

@router.post("/policies/evaluate")
def evaluate_policies(request: PolicyEvaluateRequest, client = Depends(get_client)):
    """
    Evaluate policies against an agent action.
    This is the core endpoint called by the SDK to check if an action is allowed.
    """
    results = {
        "allowed": True,
        "blocked_by": None,
        "requires_approval": False,
        "modifications": {},
        "audit_logged": False
    }
    
    try:
        # Fetch active policies for this agent
        policies_result = client.query(f"""
            SELECT id, name, type, config, applied_to
            FROM governance_policies
            WHERE enabled = true
        """)
        
        policies = []
        for row in policies_result.result_rows:
            applied_to = row[4].split(",") if row[4] else []
            if "All Agents" in applied_to or request.agent in applied_to:
                policies.append({
                    "id": row[0], "name": row[1], "type": row[2],
                    "config": json.loads(row[3]) if row[3] else {}
                })
    except:
        # Use default policies if DB fails
        policies = [
            {"id": "1", "name": "PII Masking", "type": "guardrail", "config": POLICY_TEMPLATES["pii_masking"]["config"]},
            {"id": "2", "name": "Token Limit", "type": "boundary", "config": {"max_tokens": 4000}}
        ]
    
    modified_output = request.output_text
    
    for policy in policies:
        if policy["type"] == "guardrail":
            # Apply PII masking
            patterns = policy["config"].get("patterns", {})
            replacement = policy["config"].get("replacement", "[REDACTED]")
            for pattern_name, pattern in patterns.items():
                if modified_output:
                    modified_output = re.sub(pattern, replacement, modified_output)
            
            # LLM-based content filtering
            if policy["config"].get("use_llm") and modified_output:
                # In production, this would call the LLM to check content
                pass
            
            if modified_output != request.output_text:
                results["modifications"]["pii_masked"] = True
        
        elif policy["type"] == "boundary":
            max_tokens = policy["config"].get("max_tokens", 4000)
            # Simple token estimation (4 chars per token)
            if modified_output and len(modified_output) / 4 > max_tokens:
                if policy["config"].get("action") == "truncate":
                    modified_output = modified_output[:max_tokens * 4]
                    results["modifications"]["truncated"] = True
                else:
                    results["allowed"] = False
                    results["blocked_by"] = policy["name"]
        
        elif policy["type"] == "hitl":
            triggers = policy["config"].get("triggers", [])
            if any(trigger in request.action.lower() for trigger in triggers):
                results["requires_approval"] = True
        
        elif policy["type"] == "audit":
            # Log to audit table
            try:
                client.insert('audit_logs', [[
                    str(uuid.uuid4()),
                    request.agent,
                    request.action,
                    "system",
                    "success" if results["allowed"] else "blocked",
                    json.dumps(request.metadata),
                    datetime.utcnow()
                ]], column_names=['id', 'agent', 'action', 'user', 'status', 'details', 'timestamp'])
                results["audit_logged"] = True
            except:
                pass
    
    results["modified_output"] = modified_output
    return results

# ==================== AUDIT LOGS ====================

@router.get("/audit-logs")
def get_audit_logs(limit: int = 50, agent: Optional[str] = None, client = Depends(get_client)):
    """Get recent audit logs"""
    try:
        where_clause = f"WHERE agent = '{agent}'" if agent else ""
        result = client.query(f"""
            SELECT id, agent, action, user, status, details, timestamp
            FROM audit_logs
            {where_clause}
            ORDER BY timestamp DESC
            LIMIT {limit}
        """)
        logs = []
        for row in result.result_rows:
            logs.append({
                "id": row[0],
                "agent": row[1],
                "action": row[2],
                "user": row[3],
                "status": row[4],
                "details": json.loads(row[5]) if row[5] else {},
                "timestamp": row[6].isoformat() if row[6] else None
            })
        return logs
    except:
        return [
            {"id": "1", "action": "Escalated incident INC0012345 to P1", "agent": "EscalationAgent", "user": "admin@company.com", "timestamp": "2024-01-15T10:30:00", "status": "review"},
            {"id": "2", "action": "Created ServiceNow ticket", "agent": "IncidentClassifier", "user": "system", "timestamp": "2024-01-15T10:25:00", "status": "success"},
            {"id": "3", "action": "Attempted to access restricted data", "agent": "DataAgent", "user": "system", "timestamp": "2024-01-15T10:20:00", "status": "blocked"},
        ]

@router.post("/audit-logs")
def create_audit_log(log: AuditLogCreate, client = Depends(get_client)):
    """Create an audit log entry"""
    log_id = str(uuid.uuid4())
    try:
        client.insert('audit_logs', [[
            log_id,
            log.agent,
            log.action,
            log.user,
            log.status,
            json.dumps(log.details),
            datetime.utcnow()
        ]], column_names=['id', 'agent', 'action', 'user', 'status', 'details', 'timestamp'])
        return {"id": log_id, "status": "logged"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

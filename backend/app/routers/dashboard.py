from fastapi import APIRouter, Depends
from app.db import get_client

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/metrics/mcp")
def get_mcp_metrics(client = Depends(get_client)):
    try:
        # Total calls
        total_calls = client.query("SELECT count(*) FROM mcp_logs").result_rows[0][0]
        
        # Error rate
        error_counts = client.query("SELECT status, count(*) FROM mcp_logs GROUP BY status").result_rows
        errors = 0
        success = 0
        for status, count in error_counts:
            if status == 'error': errors = count
            else: success = count
        
        error_rate = 0
        if (errors + success) > 0:
            error_rate = errors / (errors + success)

        # Avg Latency by Server
        latency_rows = client.query("SELECT server_name, avg(latency) FROM mcp_logs GROUP BY server_name").result_rows
        latency_map = {row[0]: row[1] for row in latency_rows}

        # Active Agents
        active_agents_count = client.query("SELECT count(*) FROM agents WHERE status = 'healthy'").result_rows[0][0]

        # Avg Accuracy
        avg_accuracy = client.query("SELECT avg(accuracy) FROM agents").result_rows[0][0] or 0.0

        return sanitize_floats({
            "total_calls": total_calls,
            "error_rate": round(error_rate, 4),
            "latency_by_server": latency_map,
            "active_agents": active_agents_count,
            "avg_accuracy": round(avg_accuracy, 1)
        })


    except Exception as e:
        print(f"Error fetching dashboard metrics: {e}")
        return {"total_calls": 0, "error_rate": 0, "latency_by_server": {}, "active_agents": 0, "avg_accuracy": 0.0}

@router.get("/stats")
def get_stats(client = Depends(get_client)):
    """Fallback endpoint for dashboard stats to prevent 404s."""
    return get_mcp_metrics(client)

@router.get("/agents")
def get_agents(client = Depends(get_client)):
    try:
        # Fetch status of all agents
        # Using simple query, in prod might want latest status per agent name if multiple entries
        query = "SELECT name, type, status, accuracy, response_time, last_active, tasks_completed FROM agents"
        result = client.query(query)
        
        agents = []
        for row in result.result_rows:
            # Format last_active relative time handling would ideally be frontend or calculated here
            # For now passing ISO string
            agents.append({
                "name": row[0],
                "type": row[1],
                "status": row[2],
                "accuracy": row[3],
                "responseTime": row[4],
                "lastActive": row[5].isoformat() if row[5] else None,
                "tasksCompleted": row[6]
            })
        return agents
    except Exception as e:
        print(f"Error fetching agents: {e}")
        return []

@router.post("/agents")
def create_agent(agent: dict, client = Depends(get_client)):
    """Register a new agent in the dashboard."""
    try:
        from datetime import datetime
        
        name = agent.get("name", "Unknown")
        agent_type = agent.get("type", "Agent")
        status = agent.get("status", "healthy")
        accuracy = agent.get("accuracy", 0.0)
        response_time = agent.get("response_time", "0.0s")
        tasks_completed = agent.get("tasks_completed", 0)
        
        data = [(
            name,
            agent_type,
            status,
            accuracy,
            response_time,
            datetime.now(),  # last_active
            tasks_completed
        )]
        
        client.insert('agents', data, column_names=['name', 'type', 'status', 'accuracy', 'response_time', 'last_active', 'tasks_completed'])
        return {"status": "success", "name": name}
    except Exception as e:
        print(f"Error creating agent: {e}")
        return {"status": "error", "message": str(e)}

def sanitize_floats(obj):
    import math
    if isinstance(obj, float):
        if math.isnan(obj) or math.isinf(obj):
            return 0.0
        return obj
    elif isinstance(obj, dict):
        return {k: sanitize_floats(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [sanitize_floats(v) for v in obj]
    return obj

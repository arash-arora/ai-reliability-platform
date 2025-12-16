#!/usr/bin/env python3
"""
Script to trigger the demo app workflow programmatically
This simulates clicking the "Start Planning" button
"""

import requests
import time

BACKEND_URL = "http://127.0.0.1:8010"

def register_agents():
    """Register the 3 agents used in the workflow"""
    agents = [
        {"name": "Researcher", "type": "Research Agent", "status": "healthy", "accuracy": 94.5, "response_time": "0.8s", "tasks_completed": 15},
        {"name": "Planner", "type": "Planning Agent", "status": "healthy", "accuracy": 96.2, "response_time": "1.2s", "tasks_completed": 23},
        {"name": "Governance", "type": "Governance Agent", "status": "healthy", "accuracy": 98.1, "response_time": "0.3s", "tasks_completed": 47}
    ]
    
    print("Registering agents...")
    for agent in agents:
        try:
            response = requests.post(f"{BACKEND_URL}/dashboard/agents", json=agent)
            if response.status_code == 200:
                print(f"  ✓ Registered: {agent['name']}")
            else:
                print(f"  ✗ Failed to register {agent['name']}: {response.status_code}")
        except Exception as e:
            print(f"  ✗ Error registering {agent['name']}: {e}")

def add_memories():
    """Add some test memories for user_demo_stream_01"""
    memories = [
        {"user_id": "user_demo_stream_01", "text": "Budget limit: $1500", "metadata": {"topic": "budget"}},
        {"user_id": "user_demo_stream_01", "text": "Prefers cultural experiences over adventure activities", "metadata": {"topic": "preferences"}},
        {"user_id": "user_demo_stream_01", "text": "Vegetarian diet", "metadata": {"topic": "dietary"}},
        {"user_id": "user_demo_stream_01", "text": "Interested in local cuisine and cooking classes", "metadata": {"topic": "interests"}},
    ]
    
    print("\nAdding memories...")
    for memory in memories:
        try:
            response = requests.post(f"{BACKEND_URL}/memory/add", json=memory)
            if response.status_code == 200:
                print(f"  ✓ Added: {memory['text'][:50]}...")
            else:
                print(f"  ✗ Failed: {response.status_code}")
        except Exception as e:
            print(f"  ✗ Error: {e}")

def log_evaluation():
    """Log a sample evaluation run"""
    import uuid
    
    evaluation = {
        "run_id": str(uuid.uuid4()),
        "agent": "TravelWorkflow",
        "dataset": "demo_app_workflow",
        "metrics": {
            "success": 1.0,
            "latency_ms": 2500,
            "prompt_version": "v1.0",
            "user_id": "user_demo_stream_01",
            "destination": "Kyoto",
            "budget": "$1500",
            "memory_chunks_retrieved": 3
        }
    }
    
    print("\nLogging evaluation...")
    try:
        response = requests.post(f"{BACKEND_URL}/evaluations/log", json=evaluation)
        if response.status_code == 200:
            print(f"  ✓ Logged evaluation run: {evaluation['run_id']}")
        else:
            print(f"  ✗ Failed: {response.status_code}")
    except Exception as e:
        print(f"  ✗ Error: {e}")

def create_traces():
    """Create sample traces with multiple spans"""
    import uuid
    
    trace_id = str(uuid.uuid4())
    parent_span_id = str(uuid.uuid4())
    
    # Generate a timestamp from 2 days ago for testing
    from datetime import datetime, timedelta
    base_time = datetime.now() - timedelta(days=2)
    start_time_iso = base_time.isoformat()
    end_time_iso = (base_time + timedelta(milliseconds=2500)).isoformat()
    
    traces = [
        {
            "trace_id": trace_id,
            "name": "workflow.travel_planning",
            "service": "demo-app",
            "duration_ms": 2500,
            "status": "success",
            "start_time": start_time_iso,
            "end_time": end_time_iso,
            "attributes": {
                "evaluation": {
                    "score": 0.95,
                    "metrics": {
                        "accuracy": 0.95,
                        "latency": 2500,
                        "success": 1.0,
                        "user_id": "user_demo_stream_01"
                    }
                }
            }
        },
        {
            "trace_id": trace_id,
            "name": "agent.researcher",
            "service": "demo-app",
            "duration_ms": 800,
            "status": "success",
            "parent_span_id": parent_span_id,
            "attributes": {
                "prompt": {
                    "version": "v1.2",
                    "template": "You are a travel researcher. Find the best travel options for {destination} with a budget of {budget}."
                }
            }
        },
        {
            "trace_id": trace_id,
            "name": "agent.planner",
            "service": "demo-app",
            "duration_ms": 1200,
            "status": "success",
            "parent_span_id": parent_span_id,
            "attributes": {
                "prompt": {
                    "version": "v2.0",
                    "template": "Create a day-by-day itinerary based on the research provided."
                }
            }
        },
        {
            "trace_id": trace_id,
            "name": "agent.governance",
            "service": "demo-app",
            "duration_ms": 300,
            "status": "success",
            "parent_span_id": parent_span_id,
            "attributes": {
                "governance": {
                    "policy": "TravelBudget",
                    "outcome": "allowed",
                    "violations": []
                }
            }
        },
    ]
    
    print("\nCreating traces...")
    for trace in traces:
        try:
            response = requests.post(f"{BACKEND_URL}/observability/traces", json=trace)
            if response.status_code == 200:
                print(f"  ✓ Created: {trace['name']}")
            else:
                print(f"  ✗ Failed: {response.status_code}")
        except Exception as e:
            print(f"  ✗ Error: {e}")

def log_governance_audit():
    """Create sample audit logs"""
    import uuid
    from datetime import datetime
    
    print("\nCreating audit logs...")
    
    logs = [
        {
            "agent": "GovernanceAgent",
            "action": "Policy Check: TravelBudget",
            "user": "system",
            "status": "success",
            "details": {"policy": "budget_limit", "input_value": 1500, "limit": 2000, "result": "allowed"}
        },
        {
            "agent": "PlannerAgent",
            "action": "Access Restricted Data",
            "user": "user_demo_stream_01",
            "status": "blocked",
            "details": {"resource": "user_payment_info", "reason": "unauthorized_scope"}
        },
        {
            "agent": "EscalationAgent", 
            "action": "Identify P1 Incident",
            "user": "system", 
            "status": "review",
            "details": {"incident_id": "INC-9942", "confidence": 0.98}
        }
    ]
    
    for log in logs:
        try:
            response = requests.post(f"{BACKEND_URL}/governance/audit-logs", json=log)
            if response.status_code == 200:
                print(f"  ✓ Logged: {log['action']}")
            else:
                 print(f"  ✗ Failed: {response.status_code}")
        except Exception as e:
            print(f"  ✗ Error: {e}")

def main():
    print("="*60)
    print("  Populating Demo Data")
    print("="*60)
    
    register_agents()
    add_memories()
    log_evaluation()
    create_traces()
    log_governance_audit()
    
    print("\n" + "="*60)
    print("  Demo data population complete!")
    print("="*60)
    print("\nYou can now:")
    print("  1. Visit http://localhost:8012 to see the dashboard with agents")
    print("  2. Check http://localhost:8012/memory to see user memories")
    print("  3. View http://localhost:8012/observability for traces")
    print("  4. Run: python3 test_fixes.py")

if __name__ == "__main__":
    main()

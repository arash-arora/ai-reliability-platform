#!/usr/bin/env python3
"""
Generate fresh demo data with workflow_id tracking
"""

import requests
import uuid
from datetime import datetime

BASE_URL = "http://localhost:8010"

def generate_workflow_data():
    """Generate a complete workflow with traces, logs, and memories"""
    workflow_id = f"workflow-{uuid.uuid4()}"
    print(f"\n{'='*60}")
    print(f"  Generating Workflow: {workflow_id}")
    print(f"{'='*60}\n")
    
    # 1. Add memories for the workflow
    print("1. Adding memories...")
    memories = [
        {"user_id": "user_demo_stream_01", "text": "Budget limit: $1500", "metadata": {"topic": "budget", "workflow_id": workflow_id}},
        {"user_id": "user_demo_stream_01", "text": "Prefers cultural experiences", "metadata": {"topic": "preferences", "workflow_id": workflow_id}},
    ]
    
    for memory in memories:
        try:
            response = requests.post(f"{BASE_URL}/memory/add", json=memory)
            if response.status_code == 200:
                print(f"   ✓ {memory['text'][:40]}...")
        except Exception as e:
            print(f"   ✗ Error: {e}")
    
    # 2. Create traces with workflow_id
    print("\n2. Creating traces...")
    parent_span_id = str(uuid.uuid4())
    
    traces = [
        {
            "trace_id": workflow_id,
            "name": "workflow.travel_planning",
            "service": "TravelWorkflow",
            "duration_ms": 2500,
            "status": "success"
        },
        {
            "trace_id": workflow_id,
            "name": "agent.researcher",
            "service": "Researcher",
            "duration_ms": 800,
            "status": "success",
            "parent_span_id": parent_span_id
        },
        {
            "trace_id": workflow_id,
            "name": "agent.planner",
            "service": "Planner",
            "duration_ms": 1200,
            "status": "success",
            "parent_span_id": parent_span_id
        },
        {
            "trace_id": workflow_id,
            "name": "agent.governance",
            "service": "Governance",
            "duration_ms": 300,
            "status": "success",
            "parent_span_id": parent_span_id
        },
    ]
    
    for trace in traces:
        try:
            response = requests.post(f"{BASE_URL}/observability/traces", json=trace)
            if response.status_code == 200:
                print(f"   ✓ {trace['name']}")
        except Exception as e:
            print(f"   ✗ Error: {e}")
    
    # 3. Create logs with workflow_id
    print("\n3. Creating logs...")
    logs = [
        {
            "timestamp": datetime.now().isoformat(),
            "service": "Researcher",
            "level": "INFO",
            "message": "Starting research for Kyoto travel",
            "trace_id": workflow_id,
            "span_id": str(uuid.uuid4()),
            "attributes": {"workflow_id": workflow_id}
        },
        {
            "timestamp": datetime.now().isoformat(),
            "service": "Researcher",
            "level": "INFO",
            "message": "Found 15 relevant travel guides",
            "trace_id": workflow_id,
            "span_id": str(uuid.uuid4()),
            "attributes": {"workflow_id": workflow_id}
        },
        {
            "timestamp": datetime.now().isoformat(),
            "service": "Planner",
            "level": "INFO",
            "message": "Generating itinerary based on budget $1500",
            "trace_id": workflow_id,
            "span_id": str(uuid.uuid4()),
            "attributes": {"workflow_id": workflow_id}
        },
        {
            "timestamp": datetime.now().isoformat(),
            "service": "Governance",
            "level": "INFO",
            "message": "Validating against budget policy",
            "trace_id": workflow_id,
            "span_id": str(uuid.uuid4()),
            "attributes": {"workflow_id": workflow_id}
        },
        {
            "timestamp": datetime.now().isoformat(),
            "service": "Governance",
            "level": "INFO",
            "message": "Policy check passed - approved",
            "trace_id": workflow_id,
            "span_id": str(uuid.uuid4()),
            "attributes": {"workflow_id": workflow_id}
        },
    ]
    
    try:
        response = requests.post(f"{BASE_URL}/observability/logs", json=logs)
        if response.status_code == 200:
            print(f"   ✓ Created {len(logs)} log entries")
    except Exception as e:
        print(f"   ✗ Error: {e}")
    
    print(f"\n✅ Workflow {workflow_id} generated successfully!")
    return workflow_id

def main():
    print("\n" + "="*60)
    print("  Fresh Demo Data Generator")
    print("="*60)
    
    # Generate 3 workflows
    workflows = []
    for i in range(3):
        workflow_id = generate_workflow_data()
        workflows.append(workflow_id)
    
    print("\n" + "="*60)
    print("  Summary")
    print("="*60)
    print(f"\n✅ Generated {len(workflows)} workflows")
    print("\nYou can now:")
    print("  1. Visit http://localhost:8012/observability")
    print("  2. Check traces - should see fresh data")
    print("  3. Check logs - grouped by workflow_id")
    print("  4. Check memory - user_demo_stream_01 data")
    print("\nTo verify:")
    print("  curl http://localhost:8010/observability/traces")
    print("  curl http://localhost:8010/observability/logs/grouped")

if __name__ == "__main__":
    main()

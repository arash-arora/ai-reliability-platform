#!/usr/bin/env python3
"""
Test script to verify demo app workflow data capture.
Simulates clicking "Start Planning" and verifies data is sent to platform.
"""
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'demo_app'))

from platform_client import PlatformClient
import uuid
import time
import requests

# Configuration
API_URL = "http://localhost:8010"
USER_ID = "user_demo_stream_01"

def check_endpoint(url, description):
    """Helper to check if endpoint returns data"""
    try:
        response = requests.get(url)
        if response.status_code == 200:
            data = response.json()
            count = len(data) if isinstance(data, list) else 1
            print(f"✓ {description}: {count} items")
            return data
        else:
            print(f"✗ {description}: HTTP {response.status_code}")
            return None
    except Exception as e:
        print(f"✗ {description}: {e}")
        return None

def main():
    print("=" * 60)
    print("Demo App Workflow Test")
    print("=" * 60)
    
    # Initialize client
    client = PlatformClient(base_url=API_URL)
    
    # Get baseline counts
    print("\n📊 BEFORE WORKFLOW - Baseline Counts:")
    print("-" * 60)
    
    initial_memories = check_endpoint(f"{API_URL}/memory/stats", "Memory Stats")
    initial_traces = check_endpoint(f"{API_URL}/observability/traces", "Traces")
    initial_logs = check_endpoint(f"{API_URL}/observability/logs", "Logs")
    
    # Simulate workflow
    print("\n🚀 RUNNING WORKFLOW:")
    print("-" * 60)
    
    run_id = str(uuid.uuid4())
    destination = "Kyoto"
    budget = "$1500"
    user_query = "Plan a 3-day trip to Kyoto. Interested in Culture, Food."
    
    # Step 1: Add memory
    print("1. Adding memory...")
    client.add_memory(USER_ID, f"Budget limit: {budget}", {"topic": "budget"})
    time.sleep(0.5)
    
    # Step 2: Get prompt
    print("2. Fetching prompt...")
    prompt_data = client.get_prompt("TravelPlanner")
    sys_prompt = prompt_data.get("text")
    prompt_version = prompt_data.get("version", "unknown")
    print(f"   → Using prompt version: {prompt_version}")
    time.sleep(0.5)
    
    # Step 3: Search memory
    print("3. Searching memory...")
    memories = client.search_memory(USER_ID, "budget")
    print(f"   → Retrieved {len(memories)} memory chunks")
    time.sleep(0.5)
    
    # Step 4: Simulate tool call
    print("4. Calling tool...")
    tool_result = client.simulate_tool_call("serp_api", f"{destination} travel guide")
    print(f"   → Tool result: {tool_result['result'][:50]}...")
    time.sleep(0.5)
    
    # Step 5: LLM call (simulated)
    print("5. Making LLM call...")
    full_prompt = f"{sys_prompt}\n\nContext:\n{' '.join(memories)}\nTool Info:\n{tool_result['result']}"
    response = client.chat(full_prompt, user_query)
    print(f"   → Response: {response[:50]}...")
    time.sleep(0.5)
    
    # Step 6: Governance check
    print("6. Checking governance policy...")
    policy = client.check_policy("BudgetAnalyst", "approve_itinerary", 
                                 input_text=user_query, output_text=response)
    print(f"   → Policy allowed: {policy.get('allowed', True)}")
    time.sleep(0.5)
    
    # Step 7: Log evaluation
    print("7. Logging evaluation...")
    client.log_evaluation(
        "TravelWorkflow",
        {
            "success": 1.0,
            "latency_ms": 2500,
            "prompt_version": prompt_version,
            "user_id": USER_ID,
            "destination": destination,
            "budget": budget,
            "memory_chunks_retrieved": len(memories)
        },
        run_id=run_id
    )
    time.sleep(0.5)
    
    print("\n✅ Workflow completed!")
    
    # Wait for data to be written
    print("\n⏳ Waiting 2 seconds for data to be written to database...")
    time.sleep(2)
    
    # Verify data was captured
    print("\n📊 AFTER WORKFLOW - Verification:")
    print("-" * 60)
    
    final_memories = check_endpoint(f"{API_URL}/memory/stats", "Memory Stats")
    final_traces = check_endpoint(f"{API_URL}/observability/traces", "Traces")
    final_logs = check_endpoint(f"{API_URL}/observability/logs", "Logs")
    
    # Compare counts
    print("\n📈 CHANGES:")
    print("-" * 60)
    
    if initial_memories and final_memories:
        mem_diff = final_memories.get('total_memories', 0) - initial_memories.get('total_memories', 0)
        print(f"Memories: {initial_memories.get('total_memories', 0)} → {final_memories.get('total_memories', 0)} (+{mem_diff})")
    
    if initial_traces is not None and final_traces is not None:
        trace_diff = len(final_traces) - len(initial_traces)
        print(f"Traces: {len(initial_traces)} → {len(final_traces)} (+{trace_diff})")
    
    if initial_logs is not None and final_logs is not None:
        log_diff = len(final_logs) - len(initial_logs)
        print(f"Logs: {len(initial_logs)} → {len(final_logs)} (+{log_diff})")
    
    # Check specific endpoints
    print("\n🔍 DETAILED VERIFICATION:")
    print("-" * 60)
    
    # Check if our user has memories
    users = check_endpoint(f"{API_URL}/memory/users", "Memory Users")
    if users and USER_ID in users:
        print(f"✓ User '{USER_ID}' found in memory users")
    
    # Check evaluations
    evals = check_endpoint(f"{API_URL}/evaluations/runs", "Evaluation Runs")
    
    # Check governance audit
    audit = check_endpoint(f"{API_URL}/governance/audit", "Governance Audit Logs")
    
    print("\n" + "=" * 60)
    print("Test Complete!")
    print("=" * 60)
    print("\n💡 Next Steps:")
    print("   1. Visit http://localhost:8012 (Main App)")
    print("   2. Check Agent Memory for new budget preference")
    print("   3. Check Observability > Traces for LLM call")
    print("   4. Check Observability > Logs for workflow steps")
    print("   5. Check Evaluations for TravelWorkflow run")

if __name__ == "__main__":
    main()

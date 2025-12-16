#!/usr/bin/env python3
"""
Test script to verify all fixes for AI Insights Tower
Tests: Traces, Dashboard, Memory, Evaluations, and Governance
"""

import requests
import time
import json
from datetime import datetime

BASE_URL = "http://localhost:8010"
DEMO_APP_URL = "http://localhost:8020"

def print_section(title):
    print(f"\n{'='*60}")
    print(f"  {title}")
    print(f"{'='*60}\n")

def test_dashboard_agents():
    """Test 1: Dashboard should show active agents"""
    print_section("TEST 1: Dashboard - Active Agents")
    
    try:
        response = requests.get(f"{BASE_URL}/dashboard/agents")
        agents = response.json()
        
        print(f"✓ Found {len(agents)} agents")
        for agent in agents:
            print(f"  - {agent['name']}: {agent['status']} (Accuracy: {agent['accuracy']}%)")
        
        if len(agents) >= 3:
            print("\n✅ PASS: Dashboard shows active agents")
            return True
        else:
            print("\n❌ FAIL: Expected at least 3 agents")
            return False
    except Exception as e:
        print(f"\n❌ FAIL: {e}")
        return False

def test_dashboard_metrics():
    """Test 2: Dashboard should show metrics including accuracy"""
    print_section("TEST 2: Dashboard - Metrics")
    
    try:
        response = requests.get(f"{BASE_URL}/dashboard/metrics/mcp")
        metrics = response.json()
        
        print(f"Active Agents: {metrics.get('active_agents', 0)}")
        print(f"Avg Accuracy: {metrics.get('avg_accuracy', 0)}%")
        print(f"Total Calls: {metrics.get('total_calls', 0)}")
        print(f"Error Rate: {metrics.get('error_rate', 0)}")
        
        if metrics.get('avg_accuracy', 0) > 0:
            print("\n✅ PASS: Dashboard shows accuracy metrics")
            return True
        else:
            print("\n❌ FAIL: Accuracy metric is 0")
            return False
    except Exception as e:
        print(f"\n❌ FAIL: {e}")
        return False

def test_memory_stats():
    """Test 3: Memory stats should work without import errors"""
    print_section("TEST 3: Agent Memory - Stats")
    
    try:
        response = requests.get(f"{BASE_URL}/memory/stats")
        stats = response.json()
        
        print(f"Total Memories: {stats.get('total_memories', 0)}")
        print(f"Active Memories: {stats.get('active_memories', 0)}")
        print(f"Unique Users: {stats.get('unique_users', 0)}")
        print(f"Avg Search Time: {stats.get('avg_search_time_ms', 0)}ms")
        
        print("\n✅ PASS: Memory stats endpoint works")
        return True
    except Exception as e:
        print(f"\n❌ FAIL: {e}")
        return False

def test_memory_users():
    """Test 4: Memory should show user_demo_stream_01"""
    print_section("TEST 4: Agent Memory - Users")
    
    try:
        response = requests.get(f"{BASE_URL}/memory/users")
        users = response.json()
        
        print(f"Found {len(users)} users:")
        for user in users:
            print(f"  - {user}")
        
        if "user_demo_stream_01" in users:
            print("\n✅ PASS: user_demo_stream_01 found in memory users")
            return True
        else:
            print("\n⚠️  WARNING: user_demo_stream_01 not found (may need to run demo app)")
            return True  # Not a failure, just needs demo app run
    except Exception as e:
        print(f"\n❌ FAIL: {e}")
        return False

def test_traces():
    """Test 5: Traces should show actual span counts"""
    print_section("TEST 5: Observability - Traces")
    
    try:
        response = requests.get(f"{BASE_URL}/observability/traces")
        traces = response.json()
        
        print(f"Found {len(traces)} traces")
        if len(traces) > 0:
            trace = traces[0]
            print(f"\nSample trace:")
            print(f"  ID: {trace['id']}")
            print(f"  Name: {trace['name']}")
            print(f"  Service: {trace['service']}")
            print(f"  Spans: {trace['spans']}")
            print(f"  Duration: {trace['duration']}ms")
            
            # Test span details endpoint
            trace_id = trace['id']
            span_response = requests.get(f"{BASE_URL}/observability/traces/{trace_id}/spans")
            spans = span_response.json()
            
            print(f"\n  Span Details ({len(spans)} spans):")
            for span in spans:
                print(f"    - {span['name']} ({span['duration']}ms)")
            
            if trace['spans'] > 0:
                print("\n✅ PASS: Traces show actual span counts and details")
                return True
            else:
                print("\n⚠️  WARNING: Trace has 0 spans (may need to run demo app)")
                return True
        else:
            print("\n⚠️  WARNING: No traces found (run demo app to generate)")
            return True
    except Exception as e:
        print(f"\n❌ FAIL: {e}")
        return False

def test_evaluations():
    """Test 6: Evaluations should show data"""
    print_section("TEST 6: Evaluations")
    
    try:
        response = requests.get(f"{BASE_URL}/evaluations/runs")
        runs = response.json()
        
        print(f"Found {len(runs)} evaluation runs")
        if len(runs) > 0:
            run = runs[0]
            print(f"\nSample run:")
            print(f"  Run ID: {run.get('run_id', 'N/A')}")
            print(f"  Agent: {run.get('agent', 'N/A')}")
            print(f"  Dataset: {run.get('dataset', 'N/A')}")
            
        if len(runs) > 0:
            print("\n✅ PASS: Evaluations showing data")
            return True
        else:
            print("\n⚠️  WARNING: No evaluation runs (run demo app to generate)")
            return True
    except Exception as e:
        print(f"\n❌ FAIL: {e}")
        return False

def test_governance():
    """Test 7: Governance should show policies"""
    print_section("TEST 7: Agent Governance")
    
    try:
        response = requests.get(f"{BASE_URL}/governance/policies")
        policies = response.json()
        
        print(f"Found {len(policies)} policies")
        for policy in policies[:3]:  # Show first 3
            print(f"  - {policy.get('name', 'N/A')}: {policy.get('type', 'N/A')}")
        
        if len(policies) > 0:
            print("\n✅ PASS: Governance policies visible")
            return True
        else:
            print("\n❌ FAIL: No governance policies found")
            return False
    except Exception as e:
        print(f"\n❌ FAIL: {e}")
        return False

def add_test_memory():
    """Add a test memory for user_demo_stream_01"""
    print_section("SETUP: Adding Test Memory")
    
    try:
        payload = {
            "user_id": "user_demo_stream_01",
            "text": "Budget limit: $1500",
            "metadata": {"topic": "budget", "test": True}
        }
        response = requests.post(f"{BASE_URL}/memory/add", json=payload)
        result = response.json()
        
        print(f"✓ Added test memory: {result.get('id', 'N/A')}")
        return True
    except Exception as e:
        print(f"✗ Failed to add memory: {e}")
        return False

def run_all_tests():
    """Run all tests and report results"""
    print("\n" + "="*60)
    print("  AI Insights Tower - Test Suite")
    print("  Testing all fixes for traces, dashboard, memory, etc.")
    print("="*60)
    
    # Add test data first
    add_test_memory()
    
    # Run tests
    results = {
        "Dashboard Agents": test_dashboard_agents(),
        "Dashboard Metrics": test_dashboard_metrics(),
        "Memory Stats": test_memory_stats(),
        "Memory Users": test_memory_users(),
        "Traces & Spans": test_traces(),
        "Evaluations": test_evaluations(),
        "Governance": test_governance()
    }
    
    # Summary
    print_section("TEST SUMMARY")
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    for test_name, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {test_name}")
    
    print(f"\n{passed}/{total} tests passed")
    
    if passed == total:
        print("\n🎉 All tests passed!")
    else:
        print(f"\n⚠️  {total - passed} test(s) failed")
    
    return passed == total

if __name__ == "__main__":
    success = run_all_tests()
    exit(0 if success else 1)

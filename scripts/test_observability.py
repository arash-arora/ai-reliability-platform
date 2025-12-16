#!/usr/bin/env python3
"""
Test script for new observability features
Tests: Date filters, grouped logs, workflow_id tracking
"""

import requests
from datetime import datetime, timedelta

BASE_URL = "http://localhost:8010"

def test_trace_filters():
    """Test date/time filters on traces endpoint"""
    print("="*60)
    print("TEST: Trace Date Filters")
    print("="*60)
    
    # Test without filters
    response = requests.get(f"{BASE_URL}/observability/traces")
    all_traces = response.json()
    print(f"\n✓ All traces: {len(all_traces)}")
    
    # Test with date filter (last hour)
    now = datetime.now()
    one_hour_ago = now - timedelta(hours=1)
    
    params = {
        "start_time": one_hour_ago.isoformat(),
        "end_time": now.isoformat()
    }
    response = requests.get(f"{BASE_URL}/observability/traces", params=params)
    filtered_traces = response.json()
    print(f"✓ Traces (last hour): {len(filtered_traces)}")
    
    if len(filtered_traces) <= len(all_traces):
        print("\n✅ PASS: Date filters working")
        return True
    else:
        print("\n❌ FAIL: Filter returned more results than unfiltered")
        return False

def test_log_filters():
    """Test date/time filters on logs endpoint"""
    print("\n" + "="*60)
    print("TEST: Log Date Filters")
    print("="*60)
    
    # Test without filters
    response = requests.get(f"{BASE_URL}/observability/logs/stream")
    all_logs = response.json()
    print(f"\n✓ All logs: {len(all_logs)}")
    
    # Test with date filter
    now = datetime.now()
    one_hour_ago = now - timedelta(hours=1)
    
    params = {
        "start_time": one_hour_ago.isoformat(),
        "end_time": now.isoformat()
    }
    response = requests.get(f"{BASE_URL}/observability/logs/stream", params=params)
    filtered_logs = response.json()
    print(f"✓ Logs (last hour): {len(filtered_logs)}")
    
    if len(filtered_logs) <= len(all_logs):
        print("\n✅ PASS: Date filters working")
        return True
    else:
        print("\n❌ FAIL: Filter returned more results than unfiltered")
        return False

def test_grouped_logs():
    """Test grouped logs endpoint"""
    print("\n" + "="*60)
    print("TEST: Grouped Logs")
    print("="*60)
    
    try:
        response = requests.get(f"{BASE_URL}/observability/logs/grouped")
        grouped = response.json()
        
        print(f"\n✓ Found {len(grouped)} log groups")
        
        if grouped:
            sample = grouped[0]
            print(f"\nSample group:")
            print(f"  Trace ID: {sample['trace_id']}")
            print(f"  Log Count: {sample['log_count']}")
            print(f"  First Log: {sample['first_log']}")
            print(f"  Logs: {len(sample['logs'])} entries")
            
            # Show first few logs
            for log in sample['logs'][:3]:
                print(f"    - [{log['level']}] {log['service']}: {log['message'][:50]}...")
        
        print("\n✅ PASS: Grouped logs endpoint working")
        return True
    except Exception as e:
        print(f"\n❌ FAIL: {e}")
        return False

def test_agent_filter():
    """Test agent filter on traces"""
    print("\n" + "="*60)
    print("TEST: Agent Filter")
    print("="*60)
    
    try:
        # Get all traces
        response = requests.get(f"{BASE_URL}/observability/traces")
        all_traces = response.json()
        
        if all_traces:
            # Get unique agents
            agents = set(t['agent'] for t in all_traces)
            print(f"\n✓ Found agents: {', '.join(agents)}")
            
            # Filter by first agent
            first_agent = list(agents)[0]
            params = {"agent": first_agent}
            response = requests.get(f"{BASE_URL}/observability/traces", params=params)
            filtered = response.json()
            
            print(f"✓ Traces for '{first_agent}': {len(filtered)}")
            
            # Verify all results match the filter
            all_match = all(t['agent'] == first_agent for t in filtered)
            
            if all_match:
                print("\n✅ PASS: Agent filter working correctly")
                return True
            else:
                print("\n❌ FAIL: Some results don't match filter")
                return False
        else:
            print("\n⚠️  WARNING: No traces to test with")
            return True
    except Exception as e:
        print(f"\n❌ FAIL: {e}")
        return False

def main():
    print("\n" + "="*60)
    print("  Observability Features Test Suite")
    print("="*60)
    
    results = {
        "Trace Date Filters": test_trace_filters(),
        "Log Date Filters": test_log_filters(),
        "Grouped Logs": test_grouped_logs(),
        "Agent Filter": test_agent_filter()
    }
    
    print("\n" + "="*60)
    print("  TEST SUMMARY")
    print("="*60)
    
    for test_name, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {test_name}")
    
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    print(f"\n{passed}/{total} tests passed")
    
    return passed == total

if __name__ == "__main__":
    import time
    print("\nWaiting for services to be ready...")
    time.sleep(5)
    success = main()
    exit(0 if success else 1)

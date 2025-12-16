#!/usr/bin/env python3
"""
Quick script to verify what the frontend is seeing
"""
import requests

print("Testing what data the frontend should see:\n")

print("1. Backend API (http://localhost:8010/dashboard/agents):")
try:
    response = requests.get("http://localhost:8010/dashboard/agents")
    agents = response.json()
    print(f"   Found {len(agents)} agents:")
    for agent in agents:
        print(f"   - {agent['name']}: {agent['accuracy']}%")
except Exception as e:
    print(f"   Error: {e}")

print("\n2. Dashboard Metrics (http://localhost:8010/dashboard/metrics/mcp):")
try:
    response = requests.get("http://localhost:8010/dashboard/metrics/mcp")
    metrics = response.json()
    print(f"   Active Agents: {metrics.get('active_agents', 0)}")
    print(f"   Avg Accuracy: {metrics.get('avg_accuracy', 0)}%")
except Exception as e:
    print(f"   Error: {e}")

print("\n3. Traces (http://localhost:8010/observability/traces):")
try:
    response = requests.get("http://localhost:8010/observability/traces")
    traces = response.json()
    print(f"   Found {len(traces)} traces")
    if traces:
        print(f"   Latest: {traces[0]['name']} ({traces[0]['spans']} spans)")
except Exception as e:
    print(f"   Error: {e}")

print("\n✅ If you see data above, the backend is working correctly.")
print("📱 Frontend at http://localhost:8012 should fetch from http://localhost:8010")
print("🔄 Try hard-refreshing your browser (Cmd+Shift+R on Mac)")

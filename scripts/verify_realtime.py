import urllib.request
import json
import time
import sys
import uuid
from datetime import datetime, timedelta

BASE_URL = "http://localhost:8010"

def inject_trace():
    url = f"{BASE_URL}/observability/traces"
    trace_id = f"realtime-test-{uuid.uuid4().hex[:8]}"
    
    # Injecting with explict start_time (UTC ISO format) to avoid ambiguity
    # Using simple ISO strings
    start_time = datetime.utcnow().isoformat() + "Z"
    
    payload = {
        "trace_id": trace_id,
        "name": "realtime-verification",
        "service": "verifier-bot",
        "duration_ms": 150,
        "status": "success",
        "start_time": start_time,
        "attributes": {"test": "true"}
    }
    
    req = urllib.request.Request(url, method="POST")
    req.add_header('Content-Type', 'application/json')
    req.data = json.dumps(payload).encode('utf-8')
    try:
        with urllib.request.urlopen(req) as response:
            return response.status == 200
    except Exception as e:
        print(f"Injection failed: {e}")
        return False

def get_charts():
    url = f"{BASE_URL}/observability/charts"
    try:
        with urllib.request.urlopen(url) as response:
            return json.loads(response.read().decode('utf-8'))
    except Exception:
        return None

def main():
    print("--- Verifying Real-time Metrics ---")
    
    # 1. Get initial total count (sum of all buckets)
    initial_charts = get_charts()
    if not initial_charts:
        print("[FAIL] Could not fetch charts.")
        sys.exit(1)
        
    initial_total = sum(d['requests'] for d in initial_charts.get('throughput', []))
    print(f"Initial Total Requests: {initial_total}")
    
    # 2. Inject 5 traces
    print("Injecting 5 traces...")
    for _ in range(5):
        inject_trace()
        time.sleep(0.2)
        
    print("Waiting 5 seconds for aggregation...")
    time.sleep(5)
    
    # 3. Fetch again and verify increase
    final_charts = get_charts()
    if not final_charts:
        print("[FAIL] Could not fetch charts after injection.")
        sys.exit(1)

    final_total = sum(d['requests'] for d in final_charts.get('throughput', []))
    print(f"Final Total Requests: {final_total}")
    
    # Check if total increased by at least 5
    if final_total >= initial_total + 5:
        print("[PASS] Metrics updated in real-time.")
        
        # Also print the latest buckets to verify minute granularity
        throughput = final_charts.get('throughput', [])
        if throughput:
            print("Latest buckets:")
            print(json.dumps(throughput[-3:], indent=2))
    else:
        print("[FAIL] Metrics did not update as expected.")
        print("Throughput Data:")
        print(json.dumps(final_charts.get('throughput', []), indent=2))

if __name__ == "__main__":
    main()

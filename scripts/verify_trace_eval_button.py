import urllib.request
import json
import time
import sys
import uuid
from datetime import datetime, timezone

BASE_URL = "http://localhost:8010"

def inject_trace(trace_id):
    url = f"{BASE_URL}/observability/traces"
    start_time = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
    
    payload = {
        "trace_id": trace_id,
        "name": "manual-eval-test",
        "service": "eval-tester",
        "duration_ms": 200,
        "status": "success",
        "start_time": start_time,
        "attributes": {
            "input": "Test input for evaluation",
            "output": "Test output for evaluation"
        }
    }
    
    req = urllib.request.Request(url, method="POST")
    req.add_header('Content-Type', 'application/json')
    req.data = json.dumps(payload).encode('utf-8')
    try:
        with urllib.request.urlopen(req) as response:
            return response.status == 200
    except Exception as e:
        print(f"Trace Injection failed: {e}")
        return False

def trigger_evaluation(trace_id):
    url = f"{BASE_URL}/evaluations/trace/{trace_id}"
    req = urllib.request.Request(url, method="POST")
    try:
        with urllib.request.urlopen(req) as response:
            return json.loads(response.read().decode('utf-8'))
    except Exception as e:
        print(f"Evaluation Trigger failed: {e}")
        return None

def main():
    print("--- Verifying Trace Evaluation Button Endpoint ---")
    
    trace_id = f"eval-btn-test-{uuid.uuid4().hex[:8]}"
    print(f"Generated Trace ID: {trace_id}")
    
    # 1. Inject Trace
    if inject_trace(trace_id):
        print("[PASS] Trace injected.")
    else:
        print("[FAIL] Trace injection failed.")
        sys.exit(1)
        
    print("Waiting 2 seconds for eventual consistency...")
    time.sleep(2)
    
    # 2. Trigger Evaluation
    result = trigger_evaluation(trace_id)
    
    if result and result.get("status") == "success":
        print("[PASS] Evaluation triggered successfully.")
        print(f"Metrics: {json.dumps(result.get('metrics'), indent=2)}")
        
        # Verify it returns expected structure
        metrics = result.get('metrics', {})
        if "hallucination" in metrics and "toxicity" in metrics:
             print("[SUCCESS] Evaluation returned expected metrics.")
        else:
             print("[FAIL] Evaluation response missing expected metrics.")
    else:
        print("[FAIL] Evaluation trigger failed or returned error.")

if __name__ == "__main__":
    main()

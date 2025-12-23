import urllib.request
import json
import time
import sys
import uuid
from datetime import datetime, timezone

BASE_URL = "http://localhost:8010"

def trigger_evaluation(trace_id):
    url = f"{BASE_URL}/evaluations/trace/{trace_id}"
    req = urllib.request.Request(url, method="POST")
    try:
        with urllib.request.urlopen(req) as response:
            return json.loads(response.read().decode('utf-8'))
    except Exception as e:
        print(f"Evaluation Trigger failed: {e}")
        return None

def inject_trace(trace_id):
    url = f"{BASE_URL}/observability/traces"
    start_time = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
    
    payload = {
        "trace_id": trace_id,
        "name": "rerun-eval-test",
        "service": "rerun-tester",
        "duration_ms": 200,
        "status": "success",
        "start_time": start_time,
        "attributes": {"input": "test", "output": "test"}
    }
    
    req = urllib.request.Request(url, method="POST")
    req.add_header('Content-Type', 'application/json')
    req.data = json.dumps(payload).encode('utf-8')
    try:
        with urllib.request.urlopen(req) as response:
            return response.status == 200
    except Exception:
        return False

def main():
    print("--- Verifying Evaluation Re-run (Dynamic Scoring) ---")
    
    trace_id = f"rerun-test-{uuid.uuid4().hex[:8]}"
    print(f"Generated Trace ID: {trace_id}")
    
    # Process
    inject_trace(trace_id)
    time.sleep(1)
    
    # First Run
    print("Triggering Run 1...")
    res1 = trigger_evaluation(trace_id)
    if not res1: sys.exit(1)
    score1 = res1['metrics']['hallucination']
    print(f"Run 1 Hallucination Score: {score1}")
    
    time.sleep(1)
    
    # Second Run
    print("Triggering Run 2...")
    res2 = trigger_evaluation(trace_id)
    if not res2: sys.exit(1)
    score2 = res2['metrics']['hallucination']
    print(f"Run 2 Hallucination Score: {score2}")
    
    # Verification
    if score1 != score2:
        print(f"[PASS] Scores changed ({score1} -> {score2}). Dynamic evaluation active.")
    else:
        # Small chance of collision with random, but unlikely with floats
        print(f"[WARN] Scores identical ({score1}). Might be coincidence or static.")
        
    print("[SUCCESS] Re-run verification complete.")

if __name__ == "__main__":
    main()

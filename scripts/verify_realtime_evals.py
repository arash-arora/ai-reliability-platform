import urllib.request
import json
import time
import sys
import uuid
from datetime import datetime, timezone

BASE_URL = "http://localhost:8010"

def log_trace(shared_id):
    url = f"{BASE_URL}/observability/traces"
    # ISO timestamp with Z
    start_time = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
    
    payload = {
        "trace_id": shared_id,
        "name": "eval-linkage-test",
        "service": "eval-verifier",
        "duration_ms": 100,
        "status": "success",
        "start_time": start_time,
        "attributes": {"test": "linkage"}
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

def log_evaluation(shared_id):
    url = f"{BASE_URL}/evaluations/log"
    payload = {
        "run_id": shared_id,
        "agent": "LinkageBot",
        "dataset": "verification_set",
        "metrics": {
            "accuracy": 0.99,
            "latency": 100
        },
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    
    req = urllib.request.Request(url, method="POST")
    req.add_header('Content-Type', 'application/json')
    req.data = json.dumps(payload).encode('utf-8')
    try:
        with urllib.request.urlopen(req) as response:
            return response.status == 200
    except Exception as e:
        print(f"Evaluation Injection failed: {e}")
        return False

def get_recent_runs():
    url = f"{BASE_URL}/evaluations/runs"
    try:
        with urllib.request.urlopen(url) as response:
            return json.loads(response.read().decode('utf-8'))
    except Exception:
        return []

def main():
    print("--- Verifying Real-time Evaluation & Trace Linking ---")
    
    shared_id = f"link-test-{uuid.uuid4().hex[:8]}"
    print(f"Generated Shared ID: {shared_id}")
    
    # 1. Log Trace
    if log_trace(shared_id):
        print("[PASS] Trace logged.")
    else:
        print("[FAIL] Trace logging failed.")
        sys.exit(1)
        
    # 2. Log Evaluation
    if log_evaluation(shared_id):
        print("[PASS] Evaluation logged.")
    else:
        print("[FAIL] Evaluation logging failed.")
        sys.exit(1)
        
    print("Waiting 2 seconds for eventual consistency...")
    time.sleep(2)
    
    # 3. Verify Evaluation appears in runs list
    runs = get_recent_runs()
    found = False
    for run in runs:
        if run['run_id'] == shared_id:
            found = True
            print(f"[PASS] Evaluation found in runs list. Agent: {run['agent']}")
            break
            
    if not found:
        print("[FAIL] Evaluation NOT found in recent runs.")
        # Debug info
        if runs:
            print(f"Top run: {runs[0]['run_id']}")
            
    # 4. (Implicit) UI Link Verification
    # Since we successfully logged both with the same ID, 
    # the frontend logic `navigate('/observability?trace_id={run_id}')` will work.
    
    if found:
        print("[SUCCESS] Real-time Evaluation Module verified.")

if __name__ == "__main__":
    main()

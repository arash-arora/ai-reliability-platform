import requests
import json
from datetime import datetime, timedelta

BASE_URL = "http://localhost:8000"

def log_data():
    print("Seeding data...")
    # Data for 3 days ago
    requests.post(f"{BASE_URL}/evaluations/log", json={
        "run_id": "test_run_1",
        "agent_id": "test_agent",
        "dataset": "ds1",
        "score": 0.8,
        "metrics": {"accuracy": 0.8, "faithfulness": 0.9, "context_precision": 0.7, "fluency": 0.95},
        "timestamp": (datetime.utcnow() - timedelta(days=2)).isoformat()
    })
    
    # Data for today
    requests.post(f"{BASE_URL}/evaluations/log", json={
        "run_id": "test_run_2",
        "agent_id": "test_agent",
        "dataset": "ds1",
        "score": 0.9,
        "metrics": {"accuracy": 0.9, "faithfulness": 0.8, "context_precision": 0.9, "fluency": 0.9},
        "timestamp": datetime.utcnow().isoformat()
    })
    print("Data seeded.")

def verify_endpoints():
    print("\nVerifying /radar...")
    res = requests.get(f"{BASE_URL}/evaluations/radar")
    print(json.dumps(res.json(), indent=2))
    
    print("\nVerifying /timeline...")
    res = requests.get(f"{BASE_URL}/evaluations/timeline")
    print(json.dumps(res.json(), indent=2))
    
    print("\nVerifying /layers...")
    res = requests.get(f"{BASE_URL}/evaluations/layers")
    print(json.dumps(res.json(), indent=2))

if __name__ == "__main__":
    try:
        log_data()
        verify_endpoints()
    except Exception as e:
        print(f"Error: {e}")

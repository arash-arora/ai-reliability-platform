
import requests
import json
import time

BASE_URL = "http://localhost:8000"

def print_result(name, success, details=None):
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status} - {name}")
    if details:
        print(f"   {details}")

def verify_governance():
    print(f"Starting Governance Verification against {BASE_URL}...\n")
    
    # 1. Create Policy
    policy_data = {
        "name": "Integration Test Policy",
        "description": "Policy created by verification script",
        "type": "boundary",
        "config": {"max_tokens": 100, "action": "truncate"},
        "applied_to": ["TestAgent"],
        "enabled": True
    }
    
    try:
        response = requests.post(f"{BASE_URL}/governance/policies", json=policy_data)
        if response.status_code == 200:
            policy_id = response.json().get("id")
            print_result("Create Policy", True, f"ID: {policy_id}")
        else:
            print_result("Create Policy", False, f"Status: {response.status_code}, {response.text}")
            return
    except Exception as e:
        print_result("Create Policy", False, f"Exception: {e}")
        return

    # 2. List Policies
    try:
        response = requests.get(f"{BASE_URL}/governance/policies")
        if response.status_code == 200:
            policies = response.json()
            found = any(p['id'] == policy_id for p in policies)
            print_result("List Policies", found, f"Found {len(policies)} policies")
        else:
            print_result("List Policies", False, f"Status: {response.status_code}")
    except Exception as e:
        print_result("List Policies", False, f"Exception: {e}")

    # 3. Evaluate Policy (Token Limit)
    eval_request = {
        "agent": "TestAgent",
        "action": "generate_text",
        "input_text": "Short input",
        "output_text": "A" * 500  # 500 chars > 100 tokens? roughly 4 chars/token -> 125 tokens. Should truncate.
    }
    
    try:
        response = requests.post(f"{BASE_URL}/governance/policies/evaluate", json=eval_request)
        if response.status_code == 200:
            result = response.json()
            # Expect truncation
            truncated = result.get("modifications", {}).get("truncated", False)
            print_result("Evaluate Policy (Token Limit)", truncated, f"Modifications: {result.get('modifications')}")
        else:
            print_result("Evaluate Policy", False, f"Status: {response.status_code}")
    except Exception as e:
        print_result("Evaluate Policy", False, f"Exception: {e}")

    # 4. Cleanup (Delete Policy)
    try:
        response = requests.delete(f"{BASE_URL}/governance/policies/{policy_id}")
        print_result("Delete Policy", response.status_code == 200)
    except Exception as e:
        print_result("Delete Policy", False, f"Exception: {e}")

if __name__ == "__main__":
    verify_governance()

import urllib.request
import urllib.error
import json
import uuid
import sys

BASE_URL = "http://localhost:8010"
USER_ID = f"test_user_{uuid.uuid4().hex[:8]}"

def make_request(url, method="GET", data=None):
    try:
        req = urllib.request.Request(url, method=method)
        req.add_header('Content-Type', 'application/json')
        
        if data:
            json_data = json.dumps(data).encode('utf-8')
            req.data = json_data
            
        with urllib.request.urlopen(req) as response:
            return {
                "status": response.status,
                "body": json.loads(response.read().decode('utf-8'))
            }
    except urllib.error.HTTPError as e:
        print(f"[HTTP Error] {e.code}: {e.read().decode('utf-8')}")
        return None
    except Exception as e:
        print(f"[Error] {e}")
        return None

def test_add_memory(text, metadata=None):
    url = f"{BASE_URL}/memory/add"
    payload = {
        "user_id": USER_ID,
        "text": text,
        "metadata": metadata or {}
    }
    response = make_request(url, "POST", payload)
    if response and response['status'] == 200:
        print(f"[PASS] Added memory: '{text}' -> ID: {response['body'].get('id')}")
        return True
    else:
        print(f"[FAIL] Failed to add memory '{text}'")
        return False

def test_search_memory(query, expected_text_fragment):
    url = f"{BASE_URL}/memory/search"
    payload = {
        "user_id": USER_ID,
        "query": query,
        "limit": 3
    }
    response = make_request(url, "POST", payload)
    
    if response and response['status'] == 200:
        memories = response['body']
        found = False
        for m in memories:
            if expected_text_fragment.lower() in m['text'].lower():
                found = True
                print(f"[PASS] Search '{query}' found expected: '{m['text']}' (Score: {m.get('score', 'N/A')})")
                break
        
        if not found:
            print(f"[FAIL] Search '{query}' DID NOT find expected '{expected_text_fragment}'.")
            print(f"Returned memories: {json.dumps(memories, indent=2)}")
            return False
        return True
    else:
        print(f"[FAIL] Search failed.")
        return False

def main():
    print(f"--- Starting Context Engineering Verification (User: {USER_ID}) ---")
    
    # Check Backend Health
    try:
        urllib.request.urlopen(f"{BASE_URL}/health")
    except:
        print("[CRITICAL] Backend not accessible. Is it running?")
        sys.exit(1)

    # 1. Store Memories
    success = True
    success &= test_add_memory("The secret project code is PROJECT_OMEGA.", {"type": "secret"})
    success &= test_add_memory("The user prefers dark mode and high contrast.", {"type": "preferences"})
    success &= test_add_memory("There is a meeting at 2 PM on Friday.", {"type": "calendar"})
    
    if not success:
        print("Aborting due to add_memory failures.")
        sys.exit(1)
        
    print("\n--- Testing Retrieval ---")
    
    # 2. Verify Context Retrieval
    # Search for secret
    test_search_memory("What is the project code?", "PROJECT_OMEGA")
    
    # Search for preference
    test_search_memory("UI settings", "dark mode")
    
    # Search for calendar
    test_search_memory("schedule", "Friday")
    
    print("\n--- Verification Complete ---")

if __name__ == "__main__":
    main()

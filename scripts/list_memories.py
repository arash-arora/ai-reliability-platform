import urllib.request
import json
import sys

BASE_URL = "http://localhost:8010"

def make_request(url):
    try:
        with urllib.request.urlopen(url) as response:
            return json.loads(response.read().decode('utf-8'))
    except Exception as e:
        print(f"Error fetching {url}: {e}")
        return []

def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/list_memories.py <user_id>")
        sys.exit(1)
        
    user_id = sys.argv[1]
    print(f"--- Memories for User: {user_id} ---")
    
    # URL encode user_id if needed, but simple string mostly verifies here
    url = f"{BASE_URL}/memory/history?user_id={user_id}"
    memories = make_request(url)
    
    if not memories:
        print("No memories found.")
        return
        
    for m in memories:
        print(f"[{m.get('created_at', 'N/A')}] {m.get('memory')}")
        if m.get('metadata'):
            print(f"  Metadata: {json.dumps(m['metadata'])}")
        print("-")

if __name__ == "__main__":
    main()

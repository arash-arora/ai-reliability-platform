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
    print("--- Memory Users ---")
    users = make_request(f"{BASE_URL}/memory/users")
    
    if not users:
        print("No users found with memories.")
        return

    for user in users:
        print(f"- {user}")
        
    print("\nTo see memories for a user, run:")
    print(f"python3 scripts/list_memories.py <user_id>")

if __name__ == "__main__":
    main()

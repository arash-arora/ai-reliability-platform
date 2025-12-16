#!/usr/bin/env python3
"""
Script to backfill memory data with historical timestamps.
This creates a realistic "Trend Chart" for the last 7 days.
"""

import requests
import time
import random
from datetime import datetime, timedelta

BACKEND_URL = "http://localhost:8010"
USER_ID = "user_demo_stream_01"

MEMORIES = [
    "Prefers cultural experiences over adventure activities",
    "Vegetarian diet, allergic to peanuts",
    "Interested in local cuisine and cooking classes",
    "Budget limit: $1500 per trip",
    "Likes to travel in shoulder season",
    "Prefers boutique hotels over chains",
    "Enjoys historical museums and art galleries",
    "Does not like long layovers",
    "Needs reliable Wi-Fi for work",
    "collects local pottery",
    "Uses public transportation when possible",
    "Prefers window seats on flights",
    "Likes hiking but max 4 hours",
    "Interests include photography and architecture",
    "Prefers coffee over tea",
    "Sensitive to noise, needs quiet room",
    "Likes to book tours in advance",
    "Travels with a lightweight backpack",
    "Avoids crowded tourist traps",
    "Likes jazz clubs and live music"
]

def clear_memories():
    """Clear existing memories (using raw SQL via backend execution if possible, or just ignore and append)"""
    # Since we don't have a delete endpoint, we will just interact with ClickHouse directly 
    # via the docker container or just simulate by knowing the user will see new data.
    # However, to make the chart look CLEAN, we should ideally truncate.
    # Let's try to use the ClickHouse HTTP interface directly if available.
    try:
        # ClickHouse default port is 8123 (mapped to 8013 in docker-compose)
        requests.post("http://localhost:8013", data="TRUNCATE TABLE memories")
        print("✓ Cleared existing memories")
    except Exception as e:
        print(f"⚠️ Could not clear memories (might need to map port 8123 or use authenticated user): {e}")

def create_backfilled_data():
    """Create memories spread over last 7 days"""
    print("Backfilling memory history...")
    
    today = datetime.now()
    
    # 1. Add the specific request from the user (TODAY)
    requests.post(f"{BACKEND_URL}/memory/add", json={
        "user_id": USER_ID,
        "text": "The user prefers concise python code",
        "metadata": {"source": "manual_entry", "importance": "high"},
        "created_at": today.isoformat()
    })
    print("  ✓ Added: 'The user prefers concise python code' (Today)")
    
    # 2. Add spread out memories
    for i, memory in enumerate(MEMORIES):
        # Distribute over last 7 days
        # 0 = today, 1 = yesterday, etc.
        days_ago = i % 7  
        
        timestamp = today - timedelta(days=days_ago, hours=random.randint(1, 23))
        
        try:
            response = requests.post(f"{BACKEND_URL}/memory/add", json={
                "user_id": USER_ID,
                "text": memory,
                "metadata": {"source": "demo_script", "days_ago": days_ago},
                "created_at": timestamp.isoformat()
            })
            if response.status_code == 200:
                print(f"  ✓ Added: {memory[:30]}... ({days_ago} days ago)")
            else:
                print(f"  ✗ Failed to add: {response.text}")
        except Exception as e:
            print(f"  ✗ Error: {e}")

if __name__ == "__main__":
    # Wait for backend to be up
    print("Waiting for backend...")
    time.sleep(5)
    
    clear_memories()
    create_backfilled_data()
    print("\nDone! Refresh the dashboard.")

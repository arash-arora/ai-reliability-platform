#!/usr/bin/env python3
"""
Seed mem0 with initial memories for demo users.
Run this script to populate the mem0 service with sample data.
"""
import requests
import time

MEM0_URL = "http://localhost:8016"

# Sample memories for different users/agents
MEMORIES = [
    # user_demo_stream_01
    {"user_id": "user_demo_stream_01", "text": "User prefers budget-friendly travel options under $1500"},
    {"user_id": "user_demo_stream_01", "text": "User is interested in cultural experiences and local cuisine"},
    {"user_id": "user_demo_stream_01", "text": "User has previously traveled to Japan and enjoyed Kyoto"},
    {"user_id": "user_demo_stream_01", "text": "User prefers 3-4 day trips due to work schedule"},
    
    # user_travel_agent_02
    {"user_id": "user_travel_agent_02", "text": "Agent specializes in Asia-Pacific destinations"},
    {"user_id": "user_travel_agent_02", "text": "Agent has access to exclusive hotel partnerships in major cities"},
    {"user_id": "user_travel_agent_02", "text": "Agent should always check visa requirements before booking"},
    
    # internal_compliance_bot
    {"user_id": "internal_compliance_bot", "text": "Must flag any transactions over $5000 for manual review"},
    {"user_id": "internal_compliance_bot", "text": "PII data must be redacted in all logs and reports"},
    {"user_id": "internal_compliance_bot", "text": "Financial advice is prohibited - escalate to human advisor"},
    
    # customer_support_l2
    {"user_id": "customer_support_l2", "text": "Escalate angry customers immediately to supervisor"},
    {"user_id": "customer_support_l2", "text": "Maximum refund authority is $500 without approval"},
    {"user_id": "customer_support_l2", "text": "Always offer alternative solutions before processing refunds"},
    
    # developer_assistant_v1
    {"user_id": "developer_assistant_v1", "text": "User prefers Python 3.11+ with type hints"},
    {"user_id": "developer_assistant_v1", "text": "User's codebase uses Pydantic v2 for data validation"},
    {"user_id": "developer_assistant_v1", "text": "User follows PEP 8 style guide strictly"},
]

def seed_memories():
    """Seed mem0 with initial memories"""
    print(f"Seeding mem0 at {MEM0_URL}...")
    
    success_count = 0
    for memory in MEMORIES:
        try:
            response = requests.post(
                f"{MEM0_URL}/memories",
                json={
                    "messages": [{"role": "user", "content": memory["text"]}],
                    "user_id": memory["user_id"]
                }
            )
            
            if response.status_code in [200, 201]:
                success_count += 1
                print(f"✓ Added memory for {memory['user_id']}: {memory['text'][:50]}...")
            else:
                print(f"✗ Failed to add memory: {response.status_code} - {response.text}")
        except Exception as e:
            print(f"✗ Error adding memory: {e}")
        
        time.sleep(0.1)  # Small delay to avoid overwhelming the service
    
    print(f"\n✅ Successfully seeded {success_count}/{len(MEMORIES)} memories")
    
    # Verify by checking stats
    try:
        stats_response = requests.get(f"{MEM0_URL}/memories")
        if stats_response.status_code == 200:
            print(f"📊 Mem0 service is responding correctly")
    except Exception as e:
        print(f"⚠️  Could not verify mem0 status: {e}")

if __name__ == "__main__":
    seed_memories()

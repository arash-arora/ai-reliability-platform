import time
import uuid
import random
from datetime import datetime
from platform_client import PlatformClient

def simulate_agent_think_time():
    time.sleep(random.uniform(0.5, 1.5))

def main():
    client = PlatformClient(base_url="http://localhost:8000")
    
    # 1. Setup User Context
    user_id = "user_demo_001"
    print("\n--- Simulation Start ---")
    print(f"User: {user_id}")
    
    # Simulate User setting preferences earlier
    print("Pre-loading user memory...")
    client.add_memory(user_id, "I prefer eco-friendly hotels and vegan food.", {"topic": "travel_prefs"})
    client.add_memory(user_id, "My budget for this trip is $2000.", {"topic": "budget"})

    # --- Agent 1: TravelPlanner ---
    agent_name = "TravelPlanner"
    trace_id = f"trace-{uuid.uuid4()}"
    print(f"\n[{agent_name}] Activated. Trace ID: {trace_id}")
    
    # Fetch Prompt
    system_prompt = client.get_prompt("TravelPlanner")
    print(f"[{agent_name}] System Prompt: {system_prompt[:50]}...")
    
    # Retrieve Memory
    print(f"[{agent_name}] Recalling user preferences...")
    memories = client.search_memory(user_id, "travel preferences hotels food")
    context = "; ".join(memories)
    print(f"[{agent_name}] Context retrieved: {context}")
    
    # Simulate Thinking/Processing
    simulate_agent_think_time()
    
    # Log Telemetry (Thought process)
    logs = [
        {"level": "INFO", "message": f"Received request for Paris trip", "trace_id": trace_id},
        {"level": "INFO", "message": f"Retrieved context: {context}", "trace_id": trace_id},
        {"level": "DEBUG", "message": "Drafting itinerary options...", "trace_id": trace_id, "attributes": {"options_generated": 3}}
    ]
    client.log_telemetry(agent_name, logs)
    
    itinerary_draft = "Paris Itinerary: Stay at GreenLeaf Eco Hotel (Vegan breakfast included). Visit Louvre. Walk Seine."
    print(f"[{agent_name}] Output: {itinerary_draft}")

    # --- Agent 2: BudgetAnalyst ---
    reviewer_name = "BudgetAnalyst"
    print(f"\n[{reviewer_name}] Reviewing itinerary...")
    
    # Retrieve Memory (Budget)
    budget_constraints = client.search_memory(user_id, "budget limit cost")
    print(f"[{reviewer_name}] Budget constraints: {budget_constraints}")
    
    simulate_agent_think_time()
    
    # Log Telemetry (Review process)
    logs_review = [
        {"level": "INFO", "message": "Validating itinerary against budget", "trace_id": trace_id},
        {"level": "WARNING", "message": "GreenLeaf Hotel is pricey, checking alternatives", "trace_id": trace_id},
        {"level": "INFO", "message": "Approved with notes", "trace_id": trace_id, "attributes": {"approved": "true"}}
    ]
    client.log_telemetry(reviewer_name, logs_review)
    
    final_plan = f"{itinerary_draft} Estimated cost: $1800. Approved."
    print(f"[{reviewer_name}] Final Plan: {final_plan}")

    # Save Result
    print("\n[System] Saving final plan to memory...")
    client.add_memory(user_id, f"Upcoming Trip: {final_plan}", {"type": "itinerary"})
    
    print("\n--- Simulation Complete ---")
    print("Check the Dashboard for Active Agents and Observability for traces.")

if __name__ == "__main__":
    main()

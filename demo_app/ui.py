import streamlit as st
import time
import uuid
import os
from datetime import datetime
from platform_client import PlatformClient

# Streamlit Config
st.set_page_config(page_title="AI Reliability Platform - Demo", page_icon="✈️", layout="wide")

# Custom CSS for "Production" feel
st.markdown("""
    <style>
    .stApp {
        background-color: #0e1117;
        color: #fafafa;
    }
    .metric-card {
        background-color: #262730;
        border: 1px solid #41444e;
        padding: 15px;
        border-radius: 8px;
        margin-bottom: 10px;
    }
    .agent-card {
        border-left: 4px solid #4CAF50;
        background-color: #1e252b;
        padding: 15px;
        border-radius: 4px;
        margin-bottom: 10px;
    }
    .tool-card {
        border-left: 4px solid #2196F3;
        background-color: #1e252b;
        padding: 10px;
        border-radius: 4px;
        margin-left: 20px;
        margin-bottom: 5px;
    }
    </style>
""", unsafe_allow_html=True)

# Initialize Client
import os
if 'client' not in st.session_state:
    st.session_state.client = PlatformClient(base_url=os.getenv("API_URL", "http://localhost:8000"))

# Session State
if 'logs' not in st.session_state:
    st.session_state.logs = []
if 'workflow_status' not in st.session_state:
    st.session_state.workflow_status = "IDLE"
if 'workflow_id' not in st.session_state:
    st.session_state.workflow_id = None


# Register agents ONLY ONCE per session (not on every page reload)
if 'agents_registered' not in st.session_state:
    st.session_state.agents_registered = False
    
if not st.session_state.agents_registered:
    try:
        # Register the 3 agents used in the workflow
        st.session_state.client.register_agent("Researcher", "Research Agent", "healthy", 94.5)
        st.session_state.client.register_agent("Planner", "Planning Agent", "healthy", 96.2)
        st.session_state.client.register_agent("Governance", "Governance Agent", "healthy", 98.1)
        st.session_state.agents_registered = True
    except Exception as e:
        print(f"Failed to register agents: {e}")


def log_ui(agent, message, level="INFO", icon="🤖"):
    """Helper to display logs in UI and send to backend"""
    # Use current workflow_id if available
    trace_id = st.session_state.workflow_id if st.session_state.workflow_id else f"trace-{uuid.uuid4()}"
    timestamp = datetime.now().strftime("%H:%M:%S")
    
    # UI Log
    log_entry = {
        "timestamp": timestamp,
        "level": level,
        "agent": agent,
        "message": message,
        "icon": icon
    }
    st.session_state.logs.append(log_entry)
    
    # Backend Telemetry with workflow_id
    telemetry = [{
        "level": level,
        "message": message,
        "trace_id": trace_id,
        "service": agent,
        "attributes": {
            "workflow_id": st.session_state.workflow_id if st.session_state.workflow_id else "unknown"
        }
    }]
    st.session_state.client.log_telemetry(agent, telemetry)

# --- Sidebar ---
with st.sidebar:
    st.title("✈️ TravelAI Agent")
    st.caption("Powered by AgentOps Platform")
    
    st.divider()
    
    st.subheader("Capabilities Enabled")
    st.success("✅ **MCP Integration** (Google Maps, Weather)")
    st.success("✅ **Memory Access** (User Prefs)")
    st.success("✅ **Governance Policies** (Budget Guardrails)")
    st.success("✅ **Observability** (Phoenix Tracing)")

    with st.expander("⚙️ Configuration"):
        user_id = st.text_input("User ID", "user_demo_stream_01")
        # Ensure os is imported at top of file, using os.getenv properly here
        api_url = st.text_input("Backend URL", os.getenv("API_URL", "http://localhost:8000"))
        cohere_api_key = st.text_input("Cohere API Key", type="password")

        # Reinitialize if needed
        if 'client' not in st.session_state or api_url != st.session_state.get('api_url') or cohere_api_key != st.session_state.get('cohere_key'):
             st.session_state.client = PlatformClient(base_url=api_url, cohere_api_key=cohere_api_key)
             st.session_state.api_url = api_url
             st.session_state.cohere_key = cohere_api_key

# --- Main Layout ---
st.title("Travel Planning Assistant")

tab_chat, tab_internals = st.tabs(["💬 Agent Workflow", "🔧 Platform Internals"])

with tab_chat:
    col_input, col_vis = st.columns([1, 2])
    
    with col_input:
        st.markdown("### User Request")
        with st.container(border=True):
            destination = st.text_input("Destination", "Kyoto")
            days = st.slider("Duration (Days)", 1, 7, 3)
            interests = st.multiselect("Interests", ["Culture", "Food", "Adventure", "Shopping"], ["Culture", "Food"])
            budget = st.selectbox("Budget", ["$1000", "$1500", "$2500", "$5000"], index=1)
            
            user_query = f"Plan a {days}-day trip to {destination}. Interested in {', '.join(interests)}."
            
            if st.button("🚀 Start Planning", use_container_width=True, type="primary"):
                st.session_state.logs = [] # Clear logs
                st.session_state.workflow_status = "RUNNING"
                
                # Generate workflow_id for this execution
                st.session_state.workflow_id = f"workflow-{uuid.uuid4()}"
                
                # --- Workflow Logic ---
                try:
                    # Generate run_id for this workflow execution
                    run_id = str(uuid.uuid4())
                    
                    # 1. Context Injection
                    log_ui("System", f"Injecting Context: Budget {budget}...", icon="💉")
                    st.session_state.client.add_memory(user_id, f"Budget limit: {budget}", {"topic": "budget"})
                    
                    # 2. Agent 1: Researcher (Tool Usage)
                    with st.spinner("🕵️ Researcher: Gathering information..."):
                        log_ui("Researcher", "Activated. Fetching Prompt...", icon="🟢")
                        prompt_data = st.session_state.client.get_prompt("TravelPlanner")
                        sys_prompt = prompt_data.get("text")
                        prompt_version = prompt_data.get("version", "unknown")
                        
                        log_ui("Researcher", f"Using Prompt {prompt_version} (Active)", icon="📜")
                        
                        # Simulated Tool Call
                        log_ui("Researcher", f"Calling Tool: serp_api('{destination} travel guide')", icon="🛠️")
                        tool_result = st.session_state.client.simulate_tool_call("serp_api", f"{destination} travel guide")
                        
                        log_ui("Tool", f"Result: {tool_result['result']}", icon="📦")
                        
                    # 3. Agent 2: Planner (LLM)
                    with st.spinner("🧠 Planner: Drafting itinerary..."):
                        # Retrieve Memory
                        memories = st.session_state.client.search_memory(user_id, "budget")
                        memory_context = " ".join(memories)
                        log_ui("Planner", f"Retrieved Context: {len(memories)} chunks", icon="🧠")
                        
                        # LLM Call
                        full_prompt = f"{sys_prompt}\n\nContext:\n{memory_context}\nTool Info:\n{tool_result['result']}"
                        response = st.session_state.client.chat(full_prompt, user_query, prompt_config=prompt_data)
                        log_ui("Planner", "Itinerary generated.", icon="📝")

                    # 4. Agent 3: Governance (Budget Check)
                    with st.spinner("🛡️ Governance: Checking policies..."):
                        log_ui("Governance", f"Validating against Policy: TravelBudget", icon="🛡️")
                        policy = st.session_state.client.check_policy("BudgetAnalyst", "approve_itinerary", input_text=user_query, output_text=response)
                        
                        if not policy.get("allowed", True):
                            st.error("Workflow Blocked by Governance Policy")
                            log_ui("Governance", f"BLOCKED: {policy.get('violations')}", level="ERROR", icon="🚫")
                            st.session_state.final_result = "Blocked by Policy."
                        else:
                            st.success("Workflow Approved")
                            log_ui("Governance", "Approved.", level="SUCCESS", icon="✅")
                            st.session_state.final_result = response

                        # Log Governance Trace
                        st.session_state.client.log_trace(
                            trace_id=run_id,
                            name="agent.governance",
                            service="demo-app",
                            duration_ms=300,
                            status="success" if policy.get("allowed", True) else "error",
                            attributes={
                                "governance": {
                                    "policy": "TravelBudget",
                                    "outcome": "allowed" if policy.get("allowed", True) else "blocked",
                                    "violations": policy.get("violations", [])
                                }
                            }
                        )
                    
                    # Log Evaluation with metadata
                    # st.session_state.client.log_evaluation(
                    #     "TravelWorkflow", 
                    #     {
                    # 5. Final Output
                    log_ui("System", "✅ Workflow Complete!", level="INFO", icon="🎉")
                    st.success("✅ Travel plan generated successfully!")
                    st.session_state.workflow_status = "COMPLETED"
                    
                    # Log evaluation result
                    try:
                        evaluation_data = {
                            "run_id": run_id,
                            "agent": "TravelWorkflow",
                            "dataset": "demo_app_workflow",
                            "metrics": {
                                "accuracy": 0.95,
                                "latency": 2500,
                                "success": 1.0,
                                "user_id": user_id,
                                "destination": destination,
                                "budget": budget
                            },
                            "timestamp": None  # Will be set by backend
                        }
                        st.session_state.client.log_evaluation(evaluation_data)
                        log_ui("System", "Evaluation logged successfully", level="INFO", icon="📊")
                    except Exception as e:
                        print(f"Failed to log evaluation: {e}")
                    
                except Exception as e:
                    log_ui("System", f"❌ Error: {str(e)}", level="ERROR", icon="⚠️")
                    st.error(f"Workflow failed: {str(e)}")
                    st.session_state.workflow_status = "FAILED"

    with col_vis:
        st.markdown("### Live Execution Plan")
        
        # Display Logs nicely
        log_container = st.container(height=500, border=True)
        for log in st.session_state.logs:
            if log['level'] == 'ERROR':
                log_container.error(f"{log['icon']} **{log['agent']}**: {log['message']}")
            elif log['level'] == 'SUCCESS':
                log_container.success(f"{log['icon']} **{log['agent']}**: {log['message']}")
            else:
                log_container.info(f"{log['icon']} **{log['agent']}**: {log['message']}")

        if st.session_state.workflow_status == "COMPLETED":
            st.markdown("### Final Itinerary")
            st.info(st.session_state.final_result)


with tab_internals:
    c1, c2 = st.columns(2)
    
    with c1:
        st.subheader("📜 Prompt Versioning")
        if st.button("Refresh Prompts"):
            p = st.session_state.client.get_prompt("TravelPlanner")
            st.json(p)
            
    with c2:
        st.subheader("🧠 Memory State")
        if st.button("Inspect User Memory"):
            m = st.session_state.client.search_memory(user_id, " ", limit=5)
            st.write(f"User: {user_id}")
            for mem in m:
                st.code(mem)

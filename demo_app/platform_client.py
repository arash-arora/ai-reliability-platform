import requests
import uuid
from datetime import datetime
import json
import os

try:
    import cohere
    COHERE_AVAILABLE = True
except ImportError:
    COHERE_AVAILABLE = False

# OpenTelemetry Setup for Phoenix Tracing
try:
    from opentelemetry import trace
    from opentelemetry.sdk.trace import TracerProvider
    from opentelemetry.sdk.trace.export import BatchSpanProcessor
    from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
    from opentelemetry.sdk.resources import Resource
    
    # Configure tracer to send to Phoenix
    resource = Resource.create({"service.name": "demo-app"})
    provider = TracerProvider(resource=resource)
    phoenix_url = os.getenv("PHOENIX_GRPC_URL", "http://localhost:4317")
    exporter = OTLPSpanExporter(endpoint=phoenix_url, insecure=True)
    provider.add_span_processor(BatchSpanProcessor(exporter))
    trace.set_tracer_provider(provider)
    tracer = trace.get_tracer("demo-app.llm")
    OTEL_AVAILABLE = True
except ImportError:
    OTEL_AVAILABLE = False
    tracer = None

class PlatformClient:
    def __init__(self, base_url="http://localhost:8000", cohere_api_key: str = None):
        self.base_url = base_url
        self.cohere_client = None
        if COHERE_AVAILABLE:
            api_key = cohere_api_key or os.environ.get("COHERE_API_KEY")
            if api_key:
                self.cohere_client = cohere.ClientV2(api_key=api_key)
    
    def chat(self, system_prompt: str, user_message: str, model: str = "command-r-08-2024", prompt_config: dict = None) -> str:
        """
        Send a chat request to Cohere and return the response.
        Traces are sent to Phoenix via OpenTelemetry and to backend.
        """
        trace_id = str(uuid.uuid4())
        start_time = datetime.now()
        
        prompt_attributes = {}
        if prompt_config:
            prompt_attributes = {
                "prompt": {
                    "version": prompt_config.get("version", "v1.0"),
                    "template": prompt_config.get("text", "")[:200]
                }
            }
        
        if not self.cohere_client:
            # Generate simulated response
            simulated_response = f"[Simulated Response] Based on your request about {user_message[:50]}..., I recommend exploring the cultural sites and local cuisine. The weather should be pleasant during your visit."
            
            # Log parent trace
            duration_ms = 250
            parent_span_id = str(uuid.uuid4())
            self.log_trace(
                trace_id=trace_id,
                name="llm.simulated.chat",
                service="demo-app-simulated",
                duration_ms=duration_ms,
                status="success",
                attributes={
                    "input": {"system": system_prompt[:100], "user": user_message[:100]},
                    "output": simulated_response[:200],
                    "model": "simulated",
                    **prompt_attributes
                }
            )
            
            # Log child spans for better visualization
            self.log_trace(
                trace_id=trace_id,
                name="llm.prompt_processing",
                service="demo-app-simulated",
                duration_ms=50,
                status="success",
                parent_span_id=parent_span_id
            )
            
            self.log_trace(
                trace_id=trace_id,
                name="llm.inference",
                service="demo-app-simulated",
                duration_ms=150,
                status="success",
                parent_span_id=parent_span_id
            )
            
            self.log_trace(
                trace_id=trace_id,
                name="llm.response_formatting",
                service="demo-app-simulated",
                duration_ms=50,
                status="success",
                parent_span_id=parent_span_id
            )
            
            # Log telemetry
            self.log_telemetry("demo-app", [{
                "level": "INFO",
                "message": f"Simulated LLM response generated (no Cohere API key)",
                "trace_id": trace_id,
                "attributes": {
                    "model": "simulated",
                    "user_message_length": len(user_message),
                    "response_length": len(simulated_response)
                }
            }])
            
            return simulated_response
        
        # Create trace span for Phoenix
        if OTEL_AVAILABLE and tracer:
            with tracer.start_as_current_span("llm.cohere.chat") as span:
                span.set_attribute("llm.model", model)
                span.set_attribute("llm.system_prompt", system_prompt[:500])
                span.set_attribute("llm.user_message", user_message[:500])
                
                try:
                    response = self.cohere_client.chat(
                        model=model,
                        messages=[
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_message}
                        ]
                    )
                    result = response.message.content[0].text
                    span.set_attribute("llm.response", result[:500])
                    span.set_attribute("llm.status", "success")
                    
                    # Log trace to backend with child spans
                    duration_ms = int((datetime.now() - start_time).total_seconds() * 1000)
                    parent_span_id = str(uuid.uuid4())
                    
                    self.log_trace(
                        trace_id=trace_id,
                        name="llm.cohere.chat",
                        service="demo-app-cohere",
                        duration_ms=duration_ms,
                        status="success"
                    )
                    
                    # Log child spans
                    self.log_trace(
                        trace_id=trace_id,
                        name="llm.api_call",
                        service="demo-app-cohere",
                        duration_ms=int(duration_ms * 0.8),
                        status="success",
                        parent_span_id=parent_span_id
                    )
                    
                    self.log_trace(
                        trace_id=trace_id,
                        name="llm.response_parse",
                        service="demo-app-cohere",
                        duration_ms=int(duration_ms * 0.2),
                        status="success",
                        parent_span_id=parent_span_id
                    )
                    
                    return result
                except Exception as e:
                    span.set_attribute("llm.status", "error")
                    span.set_attribute("llm.error", str(e))
                    
                    # Log error trace
                    duration_ms = int((datetime.now() - start_time).total_seconds() * 1000)
                    self.log_trace(
                        trace_id=trace_id,
                        name="llm.cohere.chat",
                        service="demo-app-cohere",
                        duration_ms=duration_ms,
                        status="error"
                    )
                    
                    return f"[Error] Cohere API call failed: {e}"
        else:
            # Fallback without tracing
            try:
                response = self.cohere_client.chat(
                    model=model,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_message}
                    ]
                )
                result = response.message.content[0].text
                
                # Log trace to backend
                duration_ms = int((datetime.now() - start_time).total_seconds() * 1000)
                
                # Get usage from response
                usage = response.usage
                
                self.log_trace(
                    trace_id=trace_id,
                    name="llm.cohere.chat",
                    service="demo-app-cohere",
                    duration_ms=duration_ms,
                    status="success",
                    attributes={
                        "input": {"system": system_prompt[:100], "user": user_message[:100]},
                        "output": result[:200],
                        "model": model,
                        "tokens": {
                            "input": usage.tokens.input_tokens if usage and usage.tokens else 0,
                            "output": usage.tokens.output_tokens if usage and usage.tokens else 0
                        }
                    }
                )
                
                return result
            except Exception as e:
                # Log error trace
                duration_ms = int((datetime.now() - start_time).total_seconds() * 1000)
                self.log_trace(
                    trace_id=trace_id,
                    name="llm.cohere.chat",
                    service="demo-app-cohere",
                    duration_ms=duration_ms,
                    status="error"
                )
                
                return f"[Error] Cohere API call failed: {e}"


    def log_telemetry(self, service_name, logs_and_traces):
        """
        Send logs and traces to the observability endpoint.
        """
        url = f"{self.base_url}/observability/logs"
        payload = []
        for item in logs_and_traces:
            # Ensure required fields
            entry = {
                "timestamp": item.get("timestamp", datetime.utcnow().isoformat()),
                "service": service_name,
                "level": item.get("level", "INFO"),
                "message": item.get("message", ""),
                "trace_id": item.get("trace_id"),
                "span_id": item.get("span_id", str(uuid.uuid4())),
                "attributes": item.get("attributes", {})
            }
            payload.append(entry)
        
        try:
            response = requests.post(url, json=payload)
            response.raise_for_status()
            print(f"[{service_name}] Telemetry sent: {len(payload)} items.")
        except Exception as e:
            print(f"[{service_name}] Failed to send telemetry: {e}")

    def get_prompt(self, agent_name, version=None):
        """
        Fetch the system prompt for an agent.
        """
        url = f"{self.base_url}/prompts/"
        try:
            response = requests.get(url)
            if response.status_code == 200:
                prompts = response.json()
                # Find matching prompt
                for p in prompts:
                    if p.get("agent") == agent_name and p.get("status") == "active":
                        return {
                            "text": p.get("system_prompt"),
                            "version": p.get("version", "v1.0"),
                            "last_updated": p.get("updated_at", "2024-01-01")
                        }
                return {"text": f"You are {agent_name}.", "version": "v0.0 (Fallback)", "last_updated": "N/A"}
            return {"text": f"You are {agent_name}.", "version": "v0.0 (Fallback)", "last_updated": "N/A"}
        except Exception:
            return {"text": f"You are {agent_name}.", "version": "v0.0 (Fallback)", "last_updated": "N/A"}

    def simulate_tool_call(self, tool_name: str, query: str) -> dict:
        """
        Simulate an external tool call (e.g., Search, Calculator).
        """
        import time
        import random
        
        time.sleep(1.5) # Simulate network latency
        
        if tool_name == "serp_api":
            return {
                "tool": "serp_api",
                "query": query,
                "result": f"Found: 'Top Kyoto Travel Guide 2024'. Hotel avg: $200/night. Weather: Clear, 15°C.",
                "latency_ms": 1500
            }
        elif tool_name == "budget_calc":
            return {
                "tool": "budget_calc",
                "query": query,
                "result": "Estimated Cost: $1450. Within limits.",
                "latency_ms": 200
            }
        return {"error": "Tool not found"}

    def add_memory(self, user_id, text, metadata=None):
        """
        Add a memory item for a user/agent.
        """
        url = f"{self.base_url}/memory/add"
        payload = {
            "user_id": user_id,
            "text": text,
            "metadata": metadata or {}
        }
        try:
            response = requests.post(url, json=payload, timeout=5)
            response.raise_for_status()
            print(f"[Memory] Stored: {text[:30]}...")
            return response.json()
        except requests.exceptions.RequestException as e:
            print(f"[Memory] Failed to store: {e}")
            return None

    def search_memory(self, user_id, query, limit=3):
        """
        Search for relevant memories.
        """
        url = f"{self.base_url}/memory/search"
        payload = {
            "user_id": user_id,
            "query": query,
            "limit": limit
        }
        try:
            response = requests.post(url, json=payload)
            if response.status_code == 200:
                results = response.json()
                # Handle mem0 format which might be a list of dicts or objects
                return [r.get("memory", r.get("text", "")) for r in results]
            return []
        except Exception:
            return []

    def log_evaluation(self, agent_name: str, metrics: dict, run_id: str = None):
        """
        Log evaluation metrics to the AI Insights Tower.
        """
        url = f"{self.base_url}/evaluations/log"
        payload = {
            "run_id": run_id or str(uuid.uuid4()),
            "agent": agent_name,
            "dataset": "demo_app_workflow",
            "metrics": metrics
        }
        try:
            response = requests.post(url, json=payload)
            response.raise_for_status()
            print(f"[{agent_name}] Evaluation metrics logged.")
            return True
        except Exception as e:
            print(f"[{agent_name}] Failed to log evaluation: {e}")
            return False

    def check_policy(self, agent: str, action: str, input_text: str = "", output_text: str = "") -> dict:
        """
        Check if an agent action is allowed by governance policies.
        Returns: {"allowed": bool, "violations": [], "warnings": []}
        """
        url = f"{self.base_url}/governance/evaluate"
        payload = {
            "agent": agent,
            "action": action,
            "input_text": input_text,
            "output_text": output_text,
            "metadata": {}
        }
        try:
            response = requests.post(url, json=payload)
            if response.status_code == 200:
                result = response.json()
                print(f"[Governance] Policy check for {agent}/{action}: {result.get('allowed', True)}")
                return result
            return {"allowed": True, "violations": [], "warnings": []}
        except Exception as e:
            print(f"[Governance] Policy check failed: {e}")
            return {"allowed": True, "violations": [], "warnings": []}  # Fail-open

    def register_agent(self, name: str, agent_type: str, status: str = "healthy", accuracy: float = 95.0):
        """
        Register an agent in the dashboard.
        """
        url = f"{self.base_url}/dashboard/agents"
        payload = {
            "name": name,
            "type": agent_type,
            "status": status,
            "accuracy": accuracy,
            "response_time": "0.0s",
            "tasks_completed": 0
        }
        try:
            response = requests.post(url, json=payload)
            if response.status_code == 200:
                print(f"[Dashboard] Agent '{name}' registered.")
                return True
            return False
        except Exception as e:
            print(f"[Dashboard] Failed to register agent: {e}")
            return False

    def log_insight(self, agent: str, title: str, description: str, insight_type: str = "optimization", impact: str = "+0%"):
        """
        Log an insight to the AI InsightsTower.
        """
        url = f"{self.base_url}/insights/"
        payload = {
            "type": insight_type,
            "title": title,
            "description": description,
            "impact": impact,
            "agent": agent
        }
        try:
            response = requests.post(url, json=payload)
            if response.status_code == 200:
                print(f"[InsightsTower] Insight logged: {title}")
                return True
            return False
        except Exception as e:
            print(f"[InsightsTower] Failed to log insight: {e}")
            return False

    def log_trace(self, trace_id: str, name: str, service: str, duration_ms: int, status: str = "success", parent_span_id: str = "", attributes: dict = None):
        """
        Log a trace to the observability system (shows in TraceViewer).
        Supports parent-child span relationships and custom attributes.
        """
        url = f"{self.base_url}/observability/traces"
        payload = {
            "trace_id": trace_id,
            "name": name,
            "service": service,
            "duration_ms": duration_ms,
            "status": status,
            "parent_span_id": parent_span_id,
            "attributes": attributes or {}
        }
        try:
            response = requests.post(url, json=payload, timeout=5)
            if response.status_code == 200:
                print(f"[Observability] Trace logged: {name}")
                return True
            return False
        except Exception as e:
            print(f"[Observability] Failed to log trace: {e}")
            return False
            return False


    def log_evaluation(self, evaluation_data):
        """
        Log an evaluation result to the platform.
        """
        url = f"{self.base_url}/evaluations/log"
        try:
            response = requests.post(url, json=evaluation_data, timeout=5)
            response.raise_for_status()
            print(f"[Evaluation] Logged: run_id={evaluation_data.get(\"run_id\")}")
            return response.json()
        except requests.exceptions.RequestException as e:
            print(f"[Evaluation] Failed to log: {e}")
            return None


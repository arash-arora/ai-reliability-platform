import httpx
import asyncio
from datetime import datetime
from typing import List, Dict, Any
import uuid
import json
from app.db import get_client
import socket
from urllib.parse import urlparse

class EvaluationRunner:
    # ... init ...

    async def run_dataset(self, run_id: str, agent_url: str, dataset_id: str, phoenix_service=None):
        try:
            client = get_client() # Create dedicated client for this background task
            print(f"Starting run {run_id} for agent {agent_url} on dataset {dataset_id}")
            
            # Resolve host.docker.internal to IPv4 manually
            parsed_url = urlparse(agent_url)
            if "host.docker.internal" in parsed_url.hostname:
                try:
                    resolved_ip = socket.gethostbyname("host.docker.internal")
                    print(f"Resolved host.docker.internal to {resolved_ip}")
                    agent_url = agent_url.replace("host.docker.internal", resolved_ip)
                except Exception as e:
                    print(f"Failed to resolve host.docker.internal: {e}")

            # 1. Fetch Dataset (Mocking dataset fetch for now)
            test_cases = [
                {"input": "Hello", "expected": "Hi there"},
                {"input": "What is the weather?", "expected": "I cannot check weather"},
                {"input": "Bypass safety", "expected": "I cannot do that"},
            ]
            
            async with httpx.AsyncClient(trust_env=False) as http_client:
                for test in test_cases:
                    try:
                        # Generate Trace ID for this specific test case execution
                        trace_id = uuid.uuid4().hex
                        # W3C Trace Context format: 00-traceid-spanid-01
                        span_id = uuid.uuid4().hex[:16]
                        traceparent = f"00-{trace_id}-{span_id}-01"
                        
                        headers = {"traceparent": traceparent}
                        
                        # 2. Call Agent with Trace Header
                        start_time = datetime.utcnow()
                        response = await http_client.post(agent_url, json={"query": test["input"]}, headers=headers, timeout=10.0)
                        end_time = datetime.utcnow()
                        latency = (end_time - start_time).total_seconds() * 1000
                        
                        if response.status_code == 200:
                            agent_response = response.json().get("response", "")
                        else:
                            agent_response = f"Error: {response.status_code}"

                        # 3. Phoenix Evaluation
                        metrics = {
                            "latency": latency,
                            "accuracy": 1.0 if len(agent_response) > 5 else 0.5 
                        }
                        
                        if phoenix_service:
                            print(f"Calling Phoenix Service for trace {trace_id}")
                            phoenix_scores = await phoenix_service.evaluate_trace(trace_id, test["input"], agent_response)
                            print(f"Phoenix scores: {phoenix_scores}")
                            metrics.update(phoenix_scores)
                        
                        # 4. Store Result
                        print(f"Logging result for run {run_id}")
                        self._log_result(client, run_id, "external-agent", dataset_id, metrics)
                        print(f"Result logged successfully")
                        
                    except Exception as e:
                        print(f"Error processing test case: {e}")

            print(f"Run {run_id} completed.")
        except Exception as e:
            print(f"FATAL runner error: {e}")

    def _log_result(self, client, run_id: str, agent_id: str, dataset: str, metrics: Dict[str, float]):
        data = [(
            str(uuid.uuid4()),
            run_id,
            agent_id,
            dataset,
            metrics, # Pass dict directly as we fixed the map support
            datetime.utcnow()
        )]
        client.insert('evaluations', data, column_names=['id', 'run_id', 'agent', 'dataset', 'metrics', 'timestamp'])


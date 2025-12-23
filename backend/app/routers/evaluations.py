from fastapi import APIRouter, Depends, BackgroundTasks, HTTPException
from typing import List, Dict, Any, Optional
from app.schemas import AnalysisRequest, EvaluationConfig, MetricConfig, EvaluationLogRequest, EvaluationRunRequest
from app.db import get_client
from app.services.evaluation_runner import EvaluationRunner
from app.services.phoenix_service import PhoenixService
from datetime import datetime
import uuid
import json
import asyncio

router = APIRouter(prefix="/evaluations", tags=["Evaluations"])

@router.post("/trace/{trace_id}")
async def evaluate_specific_trace(trace_id: str, background_tasks: BackgroundTasks, client = Depends(get_client)):
    """
    Manually triggers evaluation for a specific trace.
    """
    try:
        # 1. Fetch trace spans to reconstruct input/output
        # Using a simple query similar to observability.py
        query = f"SELECT name, service, attributes FROM traces WHERE trace_id = '{trace_id}' ORDER BY start_time"
        result = client.query(query)
        
        if not result.result_rows:
            raise HTTPException(status_code=404, detail="Trace not found")
            
        # 2. Extract Input/Output (Heuristic)
        trace_input = "Unknown input"
        trace_output = "Unknown output"
        
        # Simple heuristic: Look for root span or spans with 'llm' in name
        rows = result.result_rows
        
        # Try to find LLM span first
        llm_span = next((r for r in rows if "llm" in r[0].lower()), None)
        root_span = rows[0]
        
        target_span = llm_span if llm_span else root_span
        
        # Extract from attributes if available
        # Attributes are returned as dict in ClickHouse connect if it's a Map
        attrs = target_span[2] 
        if isinstance(attrs, dict):
            # Check for common keys
            if "input" in attrs: trace_input = str(attrs["input"])
            elif "llm.input" in attrs: trace_input = str(attrs["llm.input"])
            elif "system.prompt" in attrs: trace_input = str(attrs["system.prompt"])
            
            if "output" in attrs: trace_output = str(attrs["output"])
            elif "llm.output" in attrs: trace_output = str(attrs["llm.output"])
            elif "response" in attrs: trace_output = str(attrs["response"])
            
        # 3. Run Evaluation via Phoenix Service
        phoenix = PhoenixService()
        metrics = await phoenix.evaluate_trace(trace_id, trace_input, trace_output)
        
        # 4. Log Result
        # We use a dummy run_id that matches trace_id to link them
        data = [(
            str(uuid.uuid4()),
            trace_id, # run_id = trace_id for direct linkage
            target_span[1], # service/agent name
            "manual_trace_eval",
            metrics,
            datetime.utcnow()
        )]
        
        client.insert('evaluations', data, column_names=['id', 'run_id', 'agent', 'dataset', 'metrics', 'timestamp'])
        
        return {
            "status": "success",
            "trace_id": trace_id,
            "metrics": metrics
        }
        
    except Exception as e:
        print(f"Error evaluating trace {trace_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/run")
async def trigger_evaluation(request: EvaluationRunRequest, background_tasks: BackgroundTasks, client = Depends(get_client)):
    """
    Triggers an evaluation run against an external agent.
    """
    run_id = str(uuid.uuid4())
    
    print(f"Triggering evaluation run {run_id} for agent {request.agent_name} ({request.agent_url})")
    
    phoenix = PhoenixService()
    runner = EvaluationRunner()
    
    # Offload the heavy lifting to the background
    background_tasks.add_task(runner.run_dataset, run_id, request.agent_url, request.dataset_id, phoenix)
    # await runner.run_dataset(run_id, request.agent_url, request.dataset_id, phoenix)
    
    return {
        "status": "queued",
        "run_id": run_id,
        "message": f"Evaluation started for agent {request.agent_name}",
        "config": request.dict()
    }

@router.get("/layers")
def get_layer_metrics(client = Depends(get_client)):
    try:
        # Fetch recent evaluations
        # Remove FINAL, it's not supported for MergeTree
        result = client.query("SELECT metrics FROM evaluations ORDER BY timestamp DESC LIMIT 100")
        
        # Layer mappings - Actual keys from our runner/Phoenix
        mappings = {
            "Model Layer": {
                "keys": ["hallucination", "toxicity"],
                "labels": {"hallucination": "Hallucination Rate", "toxicity": "Toxicity Score"}
            },
            "Agent Layer": {
                "keys": ["accuracy", "adherence"],
                "labels": {"accuracy": "Task Success", "adherence": "Adherence"}
            },
            "Tools Layer": {
                "keys": ["tool_selection"],
                "labels": {"tool_selection": "Selection Accuracy"}
            },
            "Workflow Layer": {
                "keys": ["latency"], # Proxy for now
                "labels": {"latency": "Avg Latency"}
            },
            "End-to-End Layer": {
                "keys": ["latency", "accuracy"],
                "labels": {"latency": "E2E Latency", "accuracy": "Resolution Rate"}
            }
        }
        
        # Initialize aggregates
        layer_stats = {layer: {key: [] for key in config['keys']} for layer, config in mappings.items()}
        
        for row in result.result_rows:
            metrics = row[0] # ClickHouse Map returns as dict
            if not isinstance(metrics, dict): continue

            for layer, config in mappings.items():
                for key in config['keys']:
                    if key in metrics:
                        val = metrics[key]
                        layer_stats[layer][key].append(val)
        
        # Calculate averages and format for frontend
        final_metrics = []
        for layer, config in mappings.items():
            stats = layer_stats[layer]
            
            # Calculate overall layer score (simple average of all metrics normalized to 0-100)
            all_vals = []
            display_metrics = []
            
            for key in config['keys']:
                vals = stats[key]
                if vals:
                    avg_val = sum(vals) / len(vals)
                    # Heuristics for score normalization
                    score = avg_val
                    if key in ['hallucination', 'toxicity']: 
                        score = (1.0 - avg_val) * 100 # Lower is better
                    elif avg_val <= 1.0: 
                        score = avg_val * 100
                    
                    all_vals.append(score)
                    
                    # Format display value
                    display_val = f"{avg_val:.1f}"
                    if key in ['hallucination', 'toxicity', 'accuracy', 'adherence', 'tool_selection']:
                        display_val = f"{avg_val * 100:.1f}%"
                    elif 'latency' in key:
                        display_val = f"{avg_val:.0f}ms"
                        
                    display_metrics.append({
                        "label": config['labels'].get(key, key),
                        "value": display_val
                    })
            
            current_score = round(sum(all_vals) / len(all_vals), 1) if all_vals else 0
            
            final_metrics.append({
                "layer": layer,
                "current": current_score,
                "previous": max(0, current_score - 5), # Mock relative
                "baseline": 80,
                "metrics": display_metrics # Pass detailed metrics to frontend
            })
            
        return final_metrics
    except Exception as e:
        print(f"Error fetching layer metrics: {e}")
        return []

@router.get("/radar")
def get_radar_data(client = Depends(get_client)):
    try:
        result = client.query("SELECT metrics FROM evaluations ORDER BY timestamp DESC LIMIT 50")
        
        # Standard radar metrics
        target_metrics = ["Accuracy", "Faithfulness", "Relevance", "Coherence", "Fluency", "Safety"]
        aggregates = {m.lower(): [] for m in target_metrics}
        
        for row in result.result_rows:
            metrics = row[0]
            for k, v in metrics.items():
                # Flexible matching
                for target in aggregates:
                    if k.lower() == target:
                        if v <= 1.0: v *= 100
                        aggregates[target].append(v)
        
        radar_data = []
        for metric in target_metrics:
            vals = aggregates[metric.lower()]
            avg = round(sum(vals) / len(vals), 1) if vals else 0
            radar_data.append({"metric": metric, "value": avg})
            
        return radar_data
    except Exception as e:
        print(f"Error fetching radar data: {e}")
        return []

@router.get("/timeline")
def get_timeline_data(client = Depends(get_client)):
    try:
        # Fetch last 7 days metrics
        query = "SELECT timestamp, metrics FROM evaluations WHERE timestamp > now() - INTERVAL 7 DAY ORDER BY timestamp ASC"
        result = client.query(query)
        
        daily_scores = {} # "Mon": {"model": [scores], ...}
        
        for row in result.result_rows:
            dt = row[0]
            day_name = dt.strftime("%a") # Mon, Tue...
            metrics = row[1]
            
            if day_name not in daily_scores:
                daily_scores[day_name] = {"model": [], "agent": [], "e2e": []}
                
            # Heuristics for timeline categories
            if "accuracy" in metrics: daily_scores[day_name]["model"].append(metrics["accuracy"] * 100 if metrics["accuracy"] <= 1 else metrics["accuracy"])
            if "score" in metrics: daily_scores[day_name]["e2e"].append(metrics["score"] * 100 if metrics["score"] <= 1 else metrics["score"])
            if "context_precision" in metrics: daily_scores[day_name]["agent"].append(metrics["context_precision"] * 100 if metrics["context_precision"] <= 1 else metrics["context_precision"])

        timeline = []
        # Ensure order could be dynamic, but for now just returning what we have
        for day, scores in daily_scores.items():
            timeline.append({
                "time": day,
                "e2e": round(sum(scores["e2e"])/len(scores["e2e"])) if scores["e2e"] else 0,
                "model": round(sum(scores["model"])/len(scores["model"])) if scores["model"] else 0,
                "agent": round(sum(scores["agent"])/len(scores["agent"])) if scores["agent"] else 0,
            })
            
        return timeline if timeline else [{"time": "Today", "e2e": 0, "model": 0, "agent": 0}]
    except Exception as e:
        print(f"Error fetching timeline data: {e}")
        return []

@router.post("/log")
def log_evaluation_result(request: EvaluationLogRequest, client = Depends(get_client)):
    """
    Log an evaluation result from an external system.
    """
    try:
        if not request.timestamp:
            request.timestamp = datetime.utcnow()
            
        # Handle both agent_id and agent fields
        agent = request.agent_id if hasattr(request, 'agent_id') and request.agent_id else request.agent if hasattr(request, 'agent') else "unknown"
        
        # Sanitize metrics for ClickHouse Map(String, Float64)
        sanitized_metrics = {}
        for k, v in request.metrics.items():
            try:
                if v is not None and isinstance(v, (int, float)):
                    sanitized_metrics[k] = float(v)
            except:
                pass
        
        data = [(
            str(uuid.uuid4()),
            request.run_id,
            agent,
            request.dataset,
            sanitized_metrics, # Use sanitized metrics
            request.timestamp
        )]
        
        # Insert into evaluations table
        client.insert('evaluations', data, column_names=['id', 'run_id', 'agent', 'dataset', 'metrics', 'timestamp'])
        
        return {"status": "success", "id": request.run_id}
    except Exception as e:
        import traceback
        print(f"Error logging evaluation: {e}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Failed to log evaluation: {str(e)}")

@router.get("/runs")
def get_evaluation_runs(client = Depends(get_client)):
    try:
        # Fetch detailed runs data
        query = "SELECT id, run_id, agent, dataset, metrics, timestamp FROM evaluations ORDER BY timestamp DESC LIMIT 50"
        result = client.query(query)
        
        runs = []
        for row in result.result_rows:
            metrics = row[4] # Map(String, Float64)
            # Ensure metrics is a dict
            if not isinstance(metrics, dict):
                metrics = {} 

            runs.append({
                "id": row[0],
                "run_id": row[1],
                "agent": row[2],
                "dataset": row[3],
                "metrics": metrics,
                "timestamp": row[5].isoformat()
            })
            
        return runs
    except Exception as e:
        print(f"Error fetching evaluation runs: {e}")
        return []
@router.get("/agents")
def get_agent_metrics(client = Depends(get_client)):
    try:
        # Aggregate metrics by agent
        query = "SELECT agent, metrics FROM evaluations ORDER BY timestamp DESC LIMIT 200"
        result = client.query(query)
        
        agent_stats = {}
        
        for row in result.result_rows:
            agent = row[0]
            metrics = row[1]
            if not isinstance(metrics, dict): continue
            
            if agent not in agent_stats:
                agent_stats[agent] = {"accuracy": [], "latency": [], "cost": [], "runs": 0}
            
            stats = agent_stats[agent]
            stats["runs"] += 1
            if "accuracy" in metrics: stats["accuracy"].append(metrics["accuracy"])
            if "latency" in metrics: stats["latency"].append(metrics["latency"])
            if "cost" in metrics: stats["cost"].append(metrics["cost"])
            
        final_stats = []
        for agent, stats in agent_stats.items():
            acc = sum(stats["accuracy"]) / len(stats["accuracy"]) if stats["accuracy"] else 0
            lat = sum(stats["latency"]) / len(stats["latency"]) if stats["latency"] else 0
            cost = sum(stats["cost"]) if stats["cost"] else 0
            
            final_stats.append({
                "name": agent,
                "runs": stats["runs"],
                "accuracy": round(acc * 100, 1), # Percentage
                "avg_latency": round(lat, 0),
                "total_cost": round(cost, 4)
            })
            
        return final_stats
    except Exception as e:
        print(f"Error fetching agent metrics: {e}")
        return []

@router.get("/workflows")
def get_workflow_metrics(client = Depends(get_client)):
    try:
        # Mock aggregation for workflows (as we don't strictly have workflow ID in metrics yet, using Dataset as proxy)
        query = "SELECT dataset, metrics FROM evaluations ORDER BY timestamp DESC LIMIT 200"
        result = client.query(query)
        
        wf_stats = {}
        
        for row in result.result_rows:
            workflow = row[0] # Using dataset as proxy for workflow name
            metrics = row[1]
            if not isinstance(metrics, dict): continue
            
            if workflow not in wf_stats:
                wf_stats[workflow] = {"success": 0, "total": 0, "duration": []}
            
            stats = wf_stats[workflow]
            stats["total"] += 1
            
            # Heuristic for success
            if metrics.get("accuracy", 0) > 0.7 or metrics.get("score", 0) > 0.7:
                stats["success"] += 1
                
            if "latency" in metrics: stats["duration"].append(metrics["latency"])
            
        final_stats = []
        for wf, stats in wf_stats.items():
            duration = sum(stats["duration"]) / len(stats["duration"]) if stats["duration"] else 0
            success_rate = (stats["success"] / stats["total"]) * 100 if stats["total"] > 0 else 0
            
            final_stats.append({
                "name": wf,
                "runs": stats["total"],
                "success_rate": round(success_rate, 1),
                "avg_duration": round(duration, 0)
            })
            
        return final_stats
    except Exception as e:
        print(f"Error fetching workflow metrics: {e}")
        return []

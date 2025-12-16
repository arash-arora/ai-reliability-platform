from fastapi import APIRouter, Depends, HTTPException
from typing import List
from app.schemas import AILensReport, AnalysisRequest
from app.db import get_client
from app.services.llm_provider import llm_service
from datetime import datetime
import uuid
import json

router = APIRouter(prefix="/lens", tags=["AI Lens"])

@router.post("/analyze", response_model=AILensReport)
def analyze_telemetry(request: AnalysisRequest, client = Depends(get_client)):
    try:
        # 1. Fetch Traces
        traces_query = f"""
        SELECT service, avg(dateDiff('millisecond', start_time, end_time)) as latency, count(*) as count
        FROM traces
        WHERE start_time BETWEEN '{request.time_range_start}' AND '{request.time_range_end}'
        GROUP BY service
        """
        traces_result = client.query(traces_query)
        trace_data = [dict(zip(['service', 'latency', 'count'], row)) for row in traces_result.result_rows]

        # 2. Fetch Evaluations (Mocked for now as we don't have evals table yet populated)
        eval_data = {"accuracy": 0.85, "hallucination_rate": 0.05}

        # 3. Use LLM to generate report
        prompt = f"""
        Analyze the following telemetry data and evaluation metrics for an AI Agent system.
        
        Trace Data: {json.dumps(trace_data)}
        Evaluation Metrics: {json.dumps(eval_data)}
        
        Generate a detailed report with:
        1. A summary of system health.
        2. MEANINGFUL Key insights (correlations between latency and accuracy, bottlenecks).
        3. Recommendations for improvement.
        4. FAILURE CLUSTERS: Group the simulated/mock errors you see (or imagine for this demo if data is clean) into semantic clusters (e.g., "Hallucinations", "Retrieval Timeout").
        5. ROOT CAUSE ANALYSIS: What are the likely underlying causes for the top failures?
        
        Return JSON format: 
        {{ 
            "summary": "...", 
            "insights": ["..."], 
            "recommendations": ["..."],
            "failure_clusters": [{{ "name": "Cluster Name", "count": 5, "description": "..." }}],
            "root_cause_analysis": ["..."]
        }}
        """
        
        llm_response = llm_service.chat([{"role": "user", "content": prompt}])
        # Naive parsing - in prod use robust JSON extraction or function calling
        try:
            analysis = json.loads(llm_response)
        except:
            # Fallback if LLM returns markdown or unstructured text
            analysis = {
                "summary": llm_response[:200] + "...",
                "insights": ["Could not parse structured insights"],
                "recommendations": ["Check raw logs"],
                "failure_clusters": [],
                "root_cause_analysis": []
            }

        report = AILensReport(
            id=str(uuid.uuid4()),
            timestamp=datetime.utcnow(),
            time_range_start=request.time_range_start,
            time_range_end=request.time_range_end,
            summary=analysis.get("summary", "Analysis complete"),
            key_insights=analysis.get("insights", []),
            recommendations=analysis.get("recommendations", []),
            correlated_metric=eval_data["accuracy"],
            failure_clusters=analysis.get("failure_clusters", []),
            root_cause_analysis=analysis.get("root_cause_analysis", [])
        )

        # 4. Save Report
        client.insert('ai_lens_reports', [[
            report.id, report.timestamp, report.time_range_start, report.time_range_end,
            report.summary, report.key_insights, report.recommendations, report.correlated_metric,
            json.dumps(report.failure_clusters), report.root_cause_analysis
        ]], column_names=[
            'id', 'timestamp', 'start_time', 'end_time', 'summary', 'insights', 
            'recommendations', 'correlated_metric', 'failure_clusters', 'root_cause_analysis'
        ])

        return report

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/reports", response_model=List[AILensReport])
def list_reports(client = Depends(get_client)):
    try:
        result = client.query("SELECT * FROM ai_lens_reports ORDER BY timestamp DESC LIMIT 20")
        reports = []
        for row in result.result_rows:
            # Row mapping needs to match schema order. 
            # id, timestamp, start_time, end_time, summary, insights, recommendations, correlated_metric, failure_clusters, root_cause_analysis
            reports.append(AILensReport(
                id=row[0], timestamp=row[1], time_range_start=row[2], time_range_end=row[3],
                summary=row[4], key_insights=row[5], recommendations=row[6], correlated_metric=row[7],
                failure_clusters=json.loads(row[8]), root_cause_analysis=row[9]
            ))
        return reports
    except Exception:
        return []

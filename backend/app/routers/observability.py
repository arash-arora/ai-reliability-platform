from fastapi import APIRouter, Depends, HTTPException
from typing import List
from app.schemas import LogEntry, Span, ServiceHealth
from app.db import get_client
from datetime import datetime

router = APIRouter(prefix="/observability", tags=["Observability"])

@router.get("/status")
def get_status(client = Depends(get_client)):
    try:
        query = "SELECT max(start_time) FROM traces"
        result = client.query(query)
        last_trace = result.first_row[0]
        return {
            "status": "active", 
            "last_trace_received": last_trace.isoformat() if last_trace else None
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}

@router.post("/logs")
def ingest_logs(logs: List[LogEntry], client = Depends(get_client)):
    try:
        # Prepare data for insertion
        data = []
        for log in logs:
            data.append((
                log.timestamp,
                log.service,
                log.level,
                log.message,
                log.trace_id or "",
                log.span_id or "",
                log.attributes
            ))
        
        client.insert('logs', data, column_names=['timestamp', 'service', 'level', 'message', 'trace_id', 'span_id', 'attributes'])
        return {"status": "success", "count": len(logs)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/stats")
def get_stats(client = Depends(get_client)):
    try:
        # Example aggregation query
        query = """
        SELECT count(*) as total_requests, 
               avg(dateDiff('second', start_time, end_time)) as avg_latency
        FROM traces
        WHERE start_time > now() - INTERVAL 1 HOUR
        """
        result = client.query(query)
        return {"total_requests": result.first_row[0], "avg_latency": result.first_row[1] or 0}
    except Exception as e:
        # Return dummy data if DB empty or error for now
        return {"total_requests": 0, "avg_latency": 0.0}

@router.post("/traces")
def ingest_trace(trace: dict, client = Depends(get_client)):
    """Ingest a single trace from the demo app."""
    try:
        import uuid
        from datetime import datetime, timedelta
        
        trace_id = trace.get("trace_id", str(uuid.uuid4()))
        name = trace.get("name", "Unknown")
        service = trace.get("service", "Unknown")
        duration_ms = trace.get("duration_ms", 0)
        status = trace.get("status", "success")
        parent_span_id = trace.get("parent_span_id", "")  # Support parent-child relationships
        
        now = datetime.now()
        start_time_str = trace.get("start_time")
        if start_time_str:
             start_time = datetime.fromisoformat(start_time_str.replace('Z', '+00:00'))
        else:
             start_time = now - timedelta(milliseconds=duration_ms)
        
        end_time_str = trace.get("end_time")
        if end_time_str:
             end_time = datetime.fromisoformat(end_time_str.replace('Z', '+00:00'))
        else:
             end_time = start_time + timedelta(milliseconds=duration_ms)
        
        # Process attributes for Map(String, String)
        raw_attributes = trace.get("attributes", {})
        processed_attributes = {"status": status}
        
        import json
        for k, v in raw_attributes.items():
            if isinstance(v, (dict, list)):
                processed_attributes[k] = json.dumps(v)
            else:
                processed_attributes[k] = str(v)

        data = [(
            trace_id,
            str(uuid.uuid4()),  # span_id
            parent_span_id,  # parent_span_id from payload
            service,
            name,
            start_time,
            end_time,
            processed_attributes
        )]
        
        client.insert('traces', data, column_names=['trace_id', 'span_id', 'parent_span_id', 'service', 'name', 'start_time', 'end_time', 'attributes'])
        return {"status": "success", "trace_id": trace_id}
    except Exception as e:
        print(f"Error ingesting trace: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/traces")
def get_traces(
    agent: str = None, 
    trace_id: str = None, 
    start_time: str = None,
    end_time: str = None,
    client = Depends(get_client)
):
    """Get traces with optional filters for agent, trace_id, and date range"""
    try:
        from datetime import datetime
        
        # Build query with filters
        where_clauses = ["1=1"]
        if agent and agent != "all":
            where_clauses.append(f"traces.service = '{agent}'")
        if trace_id:
            where_clauses.append(f"trace_id LIKE '%{trace_id}%'")
        
        # Add date filters
        if start_time:
            try:
                # Parse ISO format or common date formats
                start_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
                where_clauses.append(f"start_time >= '{start_dt.strftime('%Y-%m-%d %H:%M:%S')}'")
            except:
                pass  # Skip invalid date
        
        if end_time:
            try:
                end_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))
                where_clauses.append(f"start_time <= '{end_dt.strftime('%Y-%m-%d %H:%M:%S')}'")
            except:
                pass  # Skip invalid date
            
        where_sql = " AND ".join(where_clauses)
        
        # Fetch recent traces with actual span count
        query = f"""
            SELECT 
                trace_id, 
                any(name) as name, 
                any(service) as service, 
                any(attributes['status']) as status, 
                max(dateDiff('millisecond', start_time, end_time)) as duration,
                min(start_time) as timestamp,
                count(*) as span_count
            FROM traces 
            WHERE {where_sql} 
            GROUP BY trace_id
            ORDER BY timestamp DESC 
            LIMIT 50
        """
        result = client.query(query)
        
        traces = []
        for row in result.result_rows:
            traces.append({
                "id": row[0],
                "name": row[1],
                "service": row[2],
                "status": row[3] if row[3] else 'success',
                "duration": row[4],
                "timestamp": row[5].isoformat(),
                "spans": row[6],  # Actual span count from database
                "agent": row[2]
            })
        return traces
    except Exception as e:
        print(f"Error fetching traces: {e}")
        return []


@router.get("/traces/{trace_id}/spans")
def get_trace_spans(trace_id: str, client = Depends(get_client)):
    """Get all spans for a specific trace"""
    try:
        query = f"""
            SELECT 
                span_id,
                parent_span_id,
                name,
                service,
                start_time,
                end_time,
                dateDiff('millisecond', start_time, end_time) as duration,
                attributes
            FROM traces
            WHERE trace_id = '{trace_id}'
            ORDER BY start_time
        """
        result = client.query(query)
        
        spans = []
        for row in result.result_rows:
            # Parse nested JSON attributes for frontend
            attrs = row[7]
            parsed_attrs = {}
            import json
            for k, v in attrs.items():
                try:
                    # Attempt to parse JSON strings back to objects
                    if (v.startswith('{') and v.endswith('}')) or (v.startswith('[') and v.endswith(']')):
                        parsed_attrs[k] = json.loads(v)
                    else:
                        parsed_attrs[k] = v
                except:
                    parsed_attrs[k] = v

            spans.append({
                "span_id": row[0],
                "parent_span_id": row[1],
                "name": row[2],
                "service": row[3],
                "start_time": row[4].isoformat(),
                "end_time": row[5].isoformat(),
                "duration": row[6],
                "attributes": parsed_attrs
            })
        return spans
    except Exception as e:
        print(f"Error fetching trace spans: {e}")
        return []

@router.get("/logs/stream")
def get_logs(
    agent: str = None, 
    trace_id: str = None,
    start_time: str = None,
    end_time: str = None,
    client = Depends(get_client)
):
    """Get logs with optional filters for agent, trace_id, and date range"""
    try:
        from datetime import datetime
        
        where_clauses = ["1=1"]
        if agent and agent != "all":
            where_clauses.append(f"service = '{agent}'")
        if trace_id:
            where_clauses.append(f"trace_id LIKE '%{trace_id}%'")
        
        # Add date filters
        if start_time:
            try:
                start_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
                where_clauses.append(f"timestamp >= '{start_dt.strftime('%Y-%m-%d %H:%M:%S')}'")
            except:
                pass
        
        if end_time:
            try:
                end_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))
                where_clauses.append(f"timestamp <= '{end_dt.strftime('%Y-%m-%d %H:%M:%S')}'")
            except:
                pass
            
        where_sql = " AND ".join(where_clauses)
        
        query = f"SELECT timestamp, service, level, message, trace_id FROM logs WHERE {where_sql} ORDER BY timestamp DESC LIMIT 100"
        result = client.query(query)
        
        logs = []
        for i, row in enumerate(result.result_rows):
            logs.append({
                "id": f"log-{i}",
                "timestamp": row[0].isoformat(),
                "service": row[1],
                "level": row[2],
                "message": row[3],
                "traceId": row[4]
            })
        return logs
    except Exception as e:
        print(f"Error fetching logs: {e}")
        return []

@router.get("/logs/grouped")
def get_logs_grouped(
    agent: str = None,
    start_time: str = None,
    end_time: str = None,
    client = Depends(get_client)
):
    """Get logs grouped by trace_id for hierarchical display"""
    try:
        from datetime import datetime
        
        where_clauses = ["1=1"]
        if agent and agent != "all":
            where_clauses.append(f"service = '{agent}'")
        
        # Add date filters
        if start_time:
            try:
                start_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
                where_clauses.append(f"timestamp >= '{start_dt.strftime('%Y-%m-%d %H:%M:%S')}'")
            except:
                pass
        
        if end_time:
            try:
                end_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))
                where_clauses.append(f"timestamp <= '{end_dt.strftime('%Y-%m-%d %H:%M:%S')}'")
            except:
                pass
        
        where_sql = " AND ".join(where_clauses)
        
        # Get logs grouped by trace_id
        query = f"""
            SELECT 
                trace_id,
                groupArray(timestamp) as timestamps,
                groupArray(service) as services,
                groupArray(level) as levels,
                groupArray(message) as messages,
                count(*) as log_count,
                min(timestamp) as first_log,
                max(timestamp) as last_log
            FROM logs 
            WHERE {where_sql} AND trace_id != ''
            GROUP BY trace_id
            ORDER BY first_log DESC
            LIMIT 50
        """
        result = client.query(query)
        
        grouped_logs = []
        for row in result.result_rows:
            trace_id = row[0]
            timestamps = row[1]
            services = row[2]
            levels = row[3]
            messages = row[4]
            
            # Build log entries for this trace
            logs = []
            for i in range(len(timestamps)):
                logs.append({
                    "timestamp": timestamps[i].isoformat(),
                    "service": services[i],
                    "level": levels[i],
                    "message": messages[i]
                })
            
            grouped_logs.append({
                "trace_id": trace_id,
                "log_count": row[5],
                "first_log": row[6].isoformat(),
                "last_log": row[7].isoformat(),
                "logs": logs
            })
        
        return grouped_logs
    except Exception as e:
        print(f"Error fetching grouped logs: {e}")
        return []


@router.get("/charts")
def get_charts(client = Depends(get_client)):
    try:
        # Aggregate traces for charts (mock logic using random/date math if DB is small or for demo)
        # In a real scenario, this would be a GROUP BY toStartOfMinute(start_time)
        
        # Latency (avg duration over time)
        latency_query = """
            SELECT toStartOfMinute(start_time) as time_bucket, avg(dateDiff('millisecond', start_time, end_time)) as p50 
            FROM traces 
            WHERE start_time > now() - INTERVAL 30 MINUTE
            GROUP BY time_bucket 
            ORDER BY time_bucket
            LIMIT 30
        """
        latency_res = client.query(latency_query).result_rows
        latency_data = [{"time": row[0].strftime('%H:%M'), "p50": row[1], "p95": row[1] * 1.5, "p99": row[1] * 2} for row in latency_res]

        # Error Rate
        error_query = """
            SELECT toStartOfMinute(start_time) as time_bucket, 
                   countIf(attributes['status'] = 'error') / count(*) as rate
            FROM traces
            WHERE start_time > now() - INTERVAL 30 MINUTE
            GROUP BY time_bucket
            ORDER BY time_bucket
            LIMIT 30
        """
        error_res = client.query(error_query).result_rows
        error_data = [{"time": row[0].strftime('%H:%M'), "rate": row[1]} for row in error_res]

        # Throughput
        throughput_query = """
            SELECT toStartOfMinute(start_time) as time_bucket, count(*) as requests
            FROM traces
            WHERE start_time > now() - INTERVAL 30 MINUTE
            GROUP BY time_bucket
            ORDER BY time_bucket
            LIMIT 30
        """
        throughput_res = client.query(throughput_query).result_rows
        throughput_data = [{"time": row[0].strftime('%H:%M'), "requests": row[1]} for row in throughput_res]

        return {
            "latency": latency_data,
            "errorRate": error_data,
            "throughput": throughput_data
        }
    except Exception as e:
        print(f"Error fetching charts: {e}")
        return {"latency": [], "errorRate": [], "throughput": []}

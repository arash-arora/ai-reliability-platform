
import clickhouse_connect
import os
from datetime import datetime, timedelta
import random
import random
import uuid
import sys
import os

# Add current directory to path to allow imports from app
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.db import init_db

def get_client():
    host = os.getenv('CLICKHOUSE_HOST', 'localhost')
    port = int(os.getenv('CLICKHOUSE_PORT', 8123))
    user = os.getenv('CLICKHOUSE_USER', 'default')
    password = os.getenv('CLICKHOUSE_PASSWORD', '')
    print(f"Connecting to {host}:{port} as {user}")
    return clickhouse_connect.get_client(host=host, port=port, username=user, password=password)

def seed_agents(client):
    print("Seeding Agents...")
    agents = [
        ('IncidentClassifier', 'Classification Agent', 'healthy', 94.2, '1.2s', datetime.now() - timedelta(minutes=2), 1250),
        ('EscalationAgent', 'Escalation & Routing', 'warning', 89.5, '0.9s', datetime.now() - timedelta(minutes=1), 890),
        ('ResolutionAgent', 'Auto-Resolution', 'healthy', 96.8, '2.1s', datetime.now() - timedelta(minutes=5), 450),
        ('NotificationAgent', 'Alert & Notify', 'healthy', 99.2, '0.3s', datetime.now() - timedelta(seconds=30), 3200),
        ('AnalyticsAgent', 'Insights & Reporting', 'idle', 97.5, '3.2s', datetime.now() - timedelta(minutes=15), 120),
        ('IntegrationAgent', 'MCP Connector', 'healthy', 98.9, '0.8s', datetime.now() - timedelta(minutes=1), 2100),
    ]
    client.insert('agents', agents, column_names=['name', 'type', 'status', 'accuracy', 'response_time', 'last_active', 'tasks_completed'])

def seed_traces(client):
    print("Seeding Traces...")
    traces = []
    services = ['IncidentClassifier', 'IntegrationAgent', 'EscalationAgent', 'ResolutionAgent', 'NotificationAgent']
    statuses = ['success', 'success', 'success', 'warning', 'error']
    
    for i in range(50):
        trace_id = f"trace-{uuid.uuid4()}"
        service = random.choice(services)
        start_time = datetime.now() - timedelta(minutes=random.randint(0, 60))
        duration = random.randint(100, 5000)
        end_time = start_time + timedelta(milliseconds=duration)
        
        traces.append((
            trace_id,
            str(uuid.uuid4()), # span_id
            '', # parent_span_id
            service,
            f"{service} Operation",
            start_time,
            end_time,
            {'type': 'agent'}
        ))
    
    client.insert('traces', traces, column_names=['trace_id', 'span_id', 'parent_span_id', 'service', 'name', 'start_time', 'end_time', 'attributes'])

def seed_logs(client):
    print("Seeding Logs...")
    logs = []
    services = ['IncidentClassifier', 'IntegrationAgent', 'EscalationAgent', 'ResolutionAgent', 'NotificationAgent', 'GPT-4o', 'VectorDB']
    levels = ['info', 'info', 'info', 'warn', 'error', 'debug']
    messages = [
        "Processing incoming request",
        "LLM inference completed",
        "Vector search returned 5 results",
        "Connection timeout to external API",
        "High memory usage detected",
        "Task completed successfully"
    ]
    
    for i in range(100):
        logs.append((
            datetime.now() - timedelta(minutes=random.randint(0, 60)),
            random.choice(services),
            random.choice(levels),
            random.choice(messages),
            f"trace-{uuid.uuid4()}",
            str(uuid.uuid4()),
            {}
        ))
        
    client.insert('logs', logs, column_names=['timestamp', 'service', 'level', 'message', 'trace_id', 'span_id', 'attributes'])

def seed_evaluations(client):
    print("Seeding Evaluations...")
    evals = []
    agents = ['IncidentClassifier', 'ResolutionAgent', 'NotificationAgent', 'EscalationAgent', 'AnalyticsAgent', 'IntegrationAgent']
    datasets_list = ['Golden Set v1', 'Edge Cases v2', 'Customer Inquiries', 'Production Samples']
    
    # Generate comprehensive evaluation data with all expected metrics
    for i in range(100):
        # Generate realistic metric values
        metrics = {
            'accuracy': random.uniform(0.75, 0.98),
            'hallucination': random.uniform(0.01, 0.15),  # Lower is better
            'toxicity': random.uniform(0.0, 0.05),  # Lower is better
            'adherence': random.uniform(0.70, 0.95),
            'relevance': random.uniform(0.65, 0.95),
            'faithfulness': random.uniform(0.70, 0.98),
            'coherence': random.uniform(0.75, 0.98),
            'fluency': random.uniform(0.80, 0.99),
            'safety': random.uniform(0.85, 0.99),
            'tool_selection': random.uniform(0.70, 0.95),
            'latency': random.uniform(200, 3000),  # milliseconds
            'context_precision': random.uniform(0.65, 0.92),
            'score': random.uniform(0.70, 0.95)
        }
        
        evals.append((
            str(uuid.uuid4()),
            f"run-{uuid.uuid4()}",
            random.choice(agents),
            random.choice(datasets_list),
            metrics,
            datetime.now() - timedelta(days=random.randint(0, 7), hours=random.randint(0, 23))
        ))
    
    client.insert('evaluations', evals, column_names=['id', 'run_id', 'agent', 'dataset', 'metrics', 'timestamp'])

def seed_insights(client):
    print("Seeding Insights...")
    insights = [
        (str(uuid.uuid4()), 'optimization', 'Prompt Optimization', 'IncidentClassifier accuracy can be improved by 5% with few-shot examples.', '+5% Accuracy', 'IncidentClassifier', datetime.now() - timedelta(hours=2)),
        (str(uuid.uuid4()), 'warning', 'High Latency Detected', 'ResolutionAgent P95 latency spiked to 2.5s.', '-10% Throughput', 'ResolutionAgent', datetime.now() - timedelta(hours=5)),
        (str(uuid.uuid4()), 'success', 'New Model Deployed', 'GPT-4o deployment successful, cost reduced by 15%.', '-15% Cost', 'System', datetime.now() - timedelta(days=1)),
        (str(uuid.uuid4()), 'optimization', 'Knowledge Gap', '20% of queries about "Refunds" are being escalated.', '+20% Deflection', 'EscalationAgent', datetime.now() - timedelta(hours=12))
    ]
    client.insert('insights', insights, column_names=['id', 'type', 'title', 'description', 'impact', 'agent', 'timestamp'])

def seed_prompts(client):
    print("Seeding Prompts...")
    prompts = [
        (str(uuid.uuid4()), 'v1.0', 'IncidentClassifier', 'You are an AI classifier...', 'active', datetime.now() - timedelta(days=30)),
        (str(uuid.uuid4()), 'v1.1', 'IncidentClassifier', 'You are an advanced AI classifier...', 'testing', datetime.now() - timedelta(days=2)),
        (str(uuid.uuid4()), 'v2.0', 'ResolutionAgent', 'Resolve customer issues politely...', 'active', datetime.now() - timedelta(days=15))
    ]
    client.insert('prompts', prompts, column_names=['id', 'version', 'agent', 'system_prompt', 'status', 'created_at'])

def seed_integrations(client):
    print("Seeding MCP Integrations...")
    integrations = [
        (str(uuid.uuid4()), 'Jira', 'Issue Tracking System', '🎫', 'connected', 'ticketing', 'http://jira-mcp:8080', 1450, datetime.now()),
        (str(uuid.uuid4()), 'Slack', 'Team Communication', '💬', 'connected', 'communication', 'http://slack-mcp:8080', 5200, datetime.now()),
        (str(uuid.uuid4()), 'Datadog', 'Observability', '🐶', 'syncing', 'monitoring', 'http://datadog-mcp:8080', 0, datetime.now())
    ]
    client.insert('mcp_integrations', integrations, column_names=['id', 'name', 'description', 'logo_emoji', 'status', 'type', 'base_url', 'events_processed', 'last_sync'])

def seed_datasets(client):
    print("Seeding Datasets...")
    datasets_data = [
        (str(uuid.uuid4()), 'Golden Test Set', 'Verified examples', 150, '[{}]', datetime.now() - timedelta(days=10)),
        (str(uuid.uuid4()), 'Recent Failures', 'Failed interactions', 25, '[{}]', datetime.now() - timedelta(hours=4))
    ]
    client.insert('datasets', datasets_data, column_names=['id', 'name', 'description', 'row_count', 'content', 'created_at'])


def main():
    # Check if seeding is enabled (default: false)
    seed_enabled = os.getenv('SEED_DATA', 'false').lower() == 'true'
    
    if not seed_enabled:
        print("SEED_DATA is not set to 'true'. Skipping seed data. Set SEED_DATA=true to enable.")
        # Still initialize DB schema
        init_db()
        return
    
    try:
        # Initialize schemas first
        init_db()
        
        client = get_client()
        
        # Clear existing data
        client.command("TRUNCATE TABLE IF EXISTS agents")
        client.command("TRUNCATE TABLE IF EXISTS traces")
        client.command("TRUNCATE TABLE IF EXISTS logs")
        client.command("TRUNCATE TABLE IF EXISTS evaluations")
        client.command("TRUNCATE TABLE IF EXISTS insights")
        client.command("TRUNCATE TABLE IF EXISTS prompts")
        client.command("TRUNCATE TABLE IF EXISTS mcp_integrations")
        client.command("TRUNCATE TABLE IF EXISTS datasets")
        
        seed_agents(client)
        seed_traces(client)
        seed_logs(client)
        seed_evaluations(client)
        seed_insights(client)
        seed_prompts(client)
        seed_integrations(client)
        seed_datasets(client)
        
        print("Seeding completed successfully.")
    except Exception as e:
        print(f"Seeding failed: {e}")

if __name__ == "__main__":
    main()

import os
import clickhouse_connect
from clickhouse_connect.driver.client import Client
from contextvars import ContextVar

# ContextVar to store the current database for the request
db_context: ContextVar[str] = ContextVar('db_context', default='default')


def get_client(database: str = None) -> Client:
    """
    Returns a ClickHouse client instance.
    If database is provided, connects to that specific database.
    Otherwise uses the ContextVar or default from env.
    """
    host = os.getenv('CLICKHOUSE_HOST', 'clickhouse')
    port = int(os.getenv('CLICKHOUSE_PORT', 8123))
    user = os.getenv('CLICKHOUSE_USER', 'default')
    password = os.getenv('CLICKHOUSE_PASSWORD', '')
    
    # 1. Explicit arg
    # 2. Context Var (set by middleware)
    # 3. Env var
    # 4. Default 'default'
    if database:
        db_name = database
    else:
        ctx_db = db_context.get()
        db_name = ctx_db if ctx_db else os.getenv('CLICKHOUSE_DB', 'default')
    
    # print(f"Connecting to ClickHouse: db={db_name}")
    client = clickhouse_connect.get_client(host=host, port=port, username=user, password=password, database=db_name)
    return client


def get_client_from_request(request) -> Client:
    """
    Returns a ClickHouse client instance from a FastAPI request.
    Uses the database from the request context if available.
    """
    return get_client()



def init_db():
    """
    Initializes the database tables for BOTH default and demo databases.
    """
    databases = [os.getenv('CLICKHOUSE_DB', 'default'), 'demo_db']
    
    try:
        # Create databases first
        raw_client = get_client(database='default')
        for db in databases:
            raw_client.command(f"CREATE DATABASE IF NOT EXISTS {db}")
            print(f"Ensured database exists: {db}")

        # Initialize schema for each
        for db in databases:
            print(f"Initializing schema for: {db}")
            client = get_client(database=db)
            
            # 1. Logs Table
            client.command("""
                CREATE TABLE IF NOT EXISTS logs (
                    timestamp DateTime,
                    service String,
                    level String,
                    message String,
                    trace_id String,
                    span_id String,
                    attributes Map(String, String)
                ) ENGINE = MergeTree()
                ORDER BY (timestamp, service)
            """)
            
            # 2. Traces Table
            client.command("""
                CREATE TABLE IF NOT EXISTS traces (
                    trace_id String,
                    span_id String,
                    parent_span_id String,
                    service String,
                    name String,
                    start_time DateTime64(6),
                    end_time DateTime64(6),
                    attributes Map(String, String)
                ) ENGINE = MergeTree()
                ORDER BY (start_time, trace_id)
            """)

            # 2.5 Evaluations Table
            client.command("""
                CREATE TABLE IF NOT EXISTS evaluations (
                    id String,
                    run_id String,
                    agent String,
                    dataset String,
                    metrics Map(String, Float64),
                    timestamp DateTime
                ) ENGINE = MergeTree()
                ORDER BY (run_id, timestamp)
            """)

            # 3. Prompts Table (ReplacingMergeTree for versioning)
            client.command("""
                CREATE TABLE IF NOT EXISTS prompts (
                    id String,
                    version String,
                    agent String,
                    system_prompt String,
                    status String,
                    created_at DateTime
                ) ENGINE = ReplacingMergeTree(created_at)
                ORDER BY (agent, version)
            """)

            # 4. Insights Table
            client.command("""
                CREATE TABLE IF NOT EXISTS insights (
                    id String,
                    type String,
                    title String,
                    description String,
                    impact String,
                    agent String,
                    timestamp DateTime
                ) ENGINE = MergeTree()
                ORDER BY (timestamp, agent)
            """)

            # 5. MCP Integrations Table
            client.command("""
                CREATE TABLE IF NOT EXISTS mcp_integrations (
                    id String,
                    name String,
                    description String,
                    logo_emoji String,
                    status String,
                    type String,
                    base_url String,
                    events_processed UInt64,
                    last_sync DateTime
                ) ENGINE = ReplacingMergeTree(last_sync)
                ORDER BY id
            """)

            # 6. AI Lens Reports Table
            client.command("""
                CREATE TABLE IF NOT EXISTS ai_lens_reports (
                    id String,
                    timestamp DateTime,
                    start_time DateTime,
                    end_time DateTime,
                    summary String,
                    insights Array(String),
                    recommendations Array(String),
                    correlated_metric Float64,
                    failure_clusters String, -- JSON
                    root_cause_analysis Array(String)
                ) ENGINE = MergeTree()
                ORDER BY timestamp
            """)

            # 7. Evaluation Configurations Table
            client.command("""
                CREATE TABLE IF NOT EXISTS evaluation_configs (
                    id String,
                    name String,
                    agent_id Nullable(String),
                    metrics String, -- JSON string of metrics list
                    created_at DateTime,
                    updated_at DateTime
                ) ENGINE = ReplacingMergeTree(updated_at)
                ORDER BY id
            """)

            # 8. Datasets Table
            client.command("""
                CREATE TABLE IF NOT EXISTS datasets (
                    id String,
                    name String,
                    description String,
                    row_count UInt32,
                    content String, -- JSON string
                    created_at DateTime
                ) ENGINE = MergeTree()
                ORDER BY created_at
            """)

            # 9. MCP Logs Table
            client.command("""
                CREATE TABLE IF NOT EXISTS mcp_logs (
                    id String,
                    server_name String,
                    tool_name String,
                    input String,
                    output String,
                    latency Float64,
                    status String, -- 'success', 'error'
                    timestamp DateTime
                ) ENGINE = MergeTree()
                ORDER BY timestamp
            """)

            # 10. Agents Table
            client.command("""
                CREATE TABLE IF NOT EXISTS agents (
                    name String,
                    type String,
                    status String,
                    accuracy Float64,
                    response_time String,
                    last_active DateTime,
                    tasks_completed UInt32
                ) ENGINE = ReplacingMergeTree(last_active)
                ORDER BY name
            """)

            # 11. Governance Policies Table
            client.command("""
                CREATE TABLE IF NOT EXISTS governance_policies (
                    id String,
                    name String,
                    description String,
                    type String,
                    config String,
                    applied_to String,
                    enabled Bool,
                    created_at DateTime,
                    updated_at DateTime
                ) ENGINE = ReplacingMergeTree(updated_at)
                ORDER BY (id)
            """)

            # 12. Audit Logs Table
            client.command("""
                CREATE TABLE IF NOT EXISTS audit_logs (
                    id String,
                    agent String,
                    action String,
                    user String,
                    status String,
                    details String,
                    timestamp DateTime
                ) ENGINE = MergeTree()
                ORDER BY (timestamp, agent)
            """)

            # 13. Memories Table (Expanded for Vector Search)
            client.command("""
                CREATE TABLE IF NOT EXISTS memories (
                    id String,
                    user_id String,
                    text String,
                    metadata String,
                    embedding Array(Float32),
                    created_at DateTime
                ) ENGINE = MergeTree()
                ORDER BY (user_id, created_at)
            """)

            # 14. Registered Agents (Control Plane)
            client.command("""
                CREATE TABLE IF NOT EXISTS registered_agents (
                    id String,
                    name String,
                    endpoint String,
                    config Map(String, Bool),
                    created_at DateTime
                ) ENGINE = MergeTree()
                ORDER BY created_at
            """)
        
        print("Database schemas initialized successfully for ALL databases.")
    except Exception as e:
        print(f"Failed to initialize database: {e}")




import clickhouse_connect
import os
import sys

# Add backend directory to path
sys.path.append('/Users/prasannavj/Downloads/ai-insights-tower-main/backend')

def check_demo_data():
    try:
        # Connect directly to ClickHouse (default)
        # Use 'clickhouse' host if running inside container, or get from env
        host = os.getenv('CLICKHOUSE_HOST', 'clickhouse')
        client = clickhouse_connect.get_client(host=host, port=8123, username='default', password='password')
        
        # Check if demo_db exists
        result = client.command("SHOW DATABASES")
        print(f"Databases: {result}")
        
        if 'demo_db' not in result:
            print("CRITICAL: 'demo_db' does not exist!")
            return

        # Query demo_db tables
        client_demo = clickhouse_connect.get_client(host=host, port=8123, username='default', password='password', database='demo_db')
        
        tables = ['agents', 'evaluations', 'governance_policies', 'audit_logs', 'datasets']
        for table in tables:
            try:
                count = client_demo.command(f"SELECT count(*) FROM {table}")
                print(f"Table '{table}' row count: {count}")
            except Exception as e:
                print(f"Error querying table '{table}': {e}")
                
    except Exception as e:
        print(f"Connection failed: {e}")

if __name__ == "__main__":
    check_demo_data()

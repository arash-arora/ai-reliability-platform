import httpx
from typing import List, Dict, Any
from app.schemas import MCPIntegration, IntegrationStatus

class MCPClient:
    def __init__(self):
        pass

    async def check_health(self, base_url: str) -> bool:
        """
        Checks if an MCP server is reachable.
        """
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(f"{base_url.rstrip('/')}/health", timeout=5.0)
                return response.status_code == 200
        except Exception:
            return False

    async def get_tools(self, base_url: str) -> List[Dict[str, Any]]:
        """
        Fetches available tools from an MCP server.
        """
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{base_url.rstrip('/')}/tools")
            response.raise_for_status()
            return response.json()

    async def execute_tool(self, base_url: str, tool_name: str, arguments: Dict[str, Any]) -> Any:
        """
        Executes a tool on a remote MCP server and logs the interaction.
        """
        import time
        from datetime import datetime
        import uuid
        from app.db import get_client
        import json

        input_payload = {
            "name": tool_name,
            "arguments": arguments
        }
        
        start_time = time.time()
        status = "success"
        output = ""
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(f"{base_url.rstrip('/')}/tools/execute", json=input_payload, timeout=30.0)
                response.raise_for_status()
                result = response.json()
                output = json.dumps(result)
                return result
        except Exception as e:
            status = "error"
            output = str(e)
            raise e
        finally:
            # Log to ClickHouse
            try:
                # We create a new client instance here for logging to avoid async/sync conflicts if any
                # ideally we should use an async db driver or background task, but this works for now with clickhouse-connect
                client_db = get_client()
                
                duration = (time.time() - start_time) * 1000 # ms
                
                log_data = [(
                    str(uuid.uuid4()),
                    base_url, # user friendly: server_name, but we have base_url here. 
                    tool_name,
                    json.dumps(input_payload),
                    output,
                    duration,
                    status,
                    datetime.utcnow()
                )]
                
                client_db.insert('mcp_logs', log_data, column_names=['id', 'server_name', 'tool_name', 'input', 'output', 'latency', 'status', 'timestamp'])
            except Exception as log_error:
                print(f"Failed to log MCP tool execution: {log_error}")

mcp_service = MCPClient()

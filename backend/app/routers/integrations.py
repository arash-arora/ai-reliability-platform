from fastapi import APIRouter, Depends, HTTPException
from typing import List
from app.schemas import MCPIntegration, IntegrationStatus, IntegrationType
from app.db import get_client
from app.services.mcp_client import mcp_service
from datetime import datetime
import uuid

router = APIRouter(prefix="/integrations", tags=["Integrations"])

@router.get("/", response_model=List[MCPIntegration])
def list_integrations(client = Depends(get_client)):
    try:
        result = client.query("SELECT * FROM mcp_integrations FINAL")
        integrations = []
        for row in result.result_rows:
            integrations.append(MCPIntegration(
                id=row[0], name=row[1], description=row[2], logo_emoji=row[3],
                status=IntegrationStatus(row[4]), type=IntegrationType(row[5]),
                base_url=row[6], events_processed=row[7], last_sync=row[8]
            ))
        return integrations
    except Exception:
        return []

@router.post("/connect")
async def connect_integration(name: str, base_url: str, type: IntegrationType, client = Depends(get_client)):
    # Verify health
    is_healthy = await mcp_service.check_health(base_url)
    if not is_healthy:
        raise HTTPException(status_code=400, detail="Cannot connect to MCP server. Health check failed.")
    
    new_id = str(uuid.uuid4())
    
    data = [(
        new_id,
        name,
        "Connected via MCP",
        "🔌",
        IntegrationStatus.CONNECTED.value,
        type.value,
        base_url,
        0,
        datetime.utcnow()
    )]
    
    client.insert('mcp_integrations', data, column_names=['id', 'name', 'description', 'logo_emoji', 'status', 'type', 'base_url', 'events_processed', 'last_sync'])
    return {"id": new_id, "status": "connected"}

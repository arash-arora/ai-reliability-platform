from fastapi import APIRouter, Depends
from app.db import get_client

router = APIRouter()

@router.get("/health")
def health_check():
    try:
        client = get_client()
        result = client.command('SELECT 1')
        return {"status": "ok", "database": "connected", "db_check": result}
    except Exception as e:
        return {"status": "error", "database": "disconnected", "details": str(e)}

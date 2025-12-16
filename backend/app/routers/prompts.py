from fastapi import APIRouter, Depends, HTTPException
from typing import List, Optional
from app.schemas import PromptVersion, CreatePromptRequest, PromptStatus
from app.db import get_client
from app.services.llm_provider import llm_service
from datetime import datetime
import uuid

router = APIRouter(prefix="/prompts", tags=["Prompts"])

@router.get("/", response_model=List[PromptVersion])
def list_prompts(client = Depends(get_client)):
    # Simple query to get latest versions (simplified for demo)
    # In production, use FINAL or proper deduplication logic
    try:
        result = client.query("SELECT * FROM prompts ORDER BY created_at DESC LIMIT 50")
        prompts = []
        for row in result.result_rows:
            prompts.append(PromptVersion(
                id=row[0], version=row[1], agent=row[2], system_prompt=row[3], 
                status=PromptStatus(row[4]), created_at=row[5]
            ))
        return prompts
    except Exception:
        return []

@router.post("/")
def create_prompt(request: CreatePromptRequest, client = Depends(get_client)):
    new_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    data = [(
        new_id,
        request.version,
        request.agent,
        request.system_prompt,
        request.status.value,
        now
    )]
    
    client.insert('prompts', data, column_names=['id', 'version', 'agent', 'system_prompt', 'status', 'created_at'])
    return {"id": new_id, "status": "created"}

@router.post("/test")
def test_prompt(system_prompt: str, user_input: str, model: str = "gpt-3.5-turbo"):
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_input}
    ]
    try:
        start_time = datetime.utcnow()
        response = llm_service.chat(messages, model=model)
        end_time = datetime.utcnow()
        latency_ms = (end_time - start_time).total_seconds() * 1000
        
        # Estimate token usage (粗 counting: 4 chars ~ 1 token)
        # In a real scenario, use tiktoken or provider metadata
        input_text = system_prompt + user_input
        output_text = response
        input_tokens = len(input_text) // 4
        output_tokens = len(output_text) // 4
        total_tokens = input_tokens + output_tokens
        
        # Simple cost estimation (approx for gpt-3.5)
        # Input: $0.50 / 1M, Output: $1.50 / 1M
        cost = (input_tokens / 1000000 * 0.50) + (output_tokens / 1000000 * 1.50)
        
        return {
            "response": response,
            "metrics": {
                "latency_ms": round(latency_ms, 2),
                "input_tokens": input_tokens,
                "output_tokens": output_tokens,
                "total_tokens": total_tokens,
                "cost": round(cost, 6)
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

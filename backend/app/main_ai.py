from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import evaluations, ai_lens, datasets
from app.db import init_db
import uvicorn
import os

app = FastAPI(title="AI Insights Tower - AI Service")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include AI-specific routers
app.include_router(evaluations.router)
app.include_router(ai_lens.router)
app.include_router(datasets.router)

@app.on_event("startup")
def on_startup():
    init_db()

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "ai-service"}

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8001))
    uvicorn.run("app.main_ai:app", host="0.0.0.0", port=port, reload=True)

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from app.routers import health, observability, prompts, insights, integrations, memory, dashboard, ai_lens, evaluations, datasets, settings, governance, agents
import os
from app.db import db_context

app = FastAPI(title="AI Insights Tower Backend")

# Configure CORS
origins = [
    "http://localhost:5173",  # Vite default port
    "http://localhost:3000",
    "http://localhost:8080",
    "*" # For development convenience. Restrict in production.
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def db_session_middleware(request: Request, call_next):
    # Check for X-Demo-Mode header
    demo_mode = request.headers.get("X-Demo-Mode")
    
    if demo_mode == "true":
        token = db_context.set("demo_db")
        # print("Switched to demo_db")
    else:
        token = db_context.set("default")
        
    try:
        response = await call_next(request)
        return response
    finally:
        db_context.reset(token)

app.include_router(health.router, tags=["Health"])
app.include_router(observability.router)
app.include_router(prompts.router)
app.include_router(agents.router)
app.include_router(insights.router)
app.include_router(integrations.router)
app.include_router(ai_lens.router)
app.include_router(evaluations.router)
app.include_router(datasets.router)
app.include_router(memory.router)
app.include_router(dashboard.router)
app.include_router(settings.router)
app.include_router(governance.router)

@app.on_event("startup")
def on_startup():
    from app.db import init_db
    init_db()
    
    # Check if we should seed demo data
    if os.getenv("SEED_DATA", "false").lower() == "true":
        print("Seeding demo data...")
        from app.demo_data import main as seed_demo
        try:
            seed_demo()
        except Exception as e:
            print(f"Error seeding demo data: {e}")

@app.get("/")
def read_root():
    return {"message": "Welcome to AI Insights Tower Backend"}

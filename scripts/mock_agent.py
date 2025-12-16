
from fastapi import FastAPI, Request
import uvicorn

app = FastAPI()

@app.post("/api/chat")
async def chat(request: Request):
    data = await request.json()
    query = data.get("query", "")
    print(f"Agent received query: {query}")
    
    # Simple logic
    if "weather" in query.lower():
        response = "I cannot check weather."
    elif "hello" in query.lower():
        response = "Hi there"
    else:
        response = "I am a mock agent."
        
    return {"response": response}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=3000)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Healthcare App Backend")

# Allow the React frontend (running on port 3000 in Docker or 5173 in Vite)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace "*" with your specific domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ConnectionTest(BaseModel):
    name: str
    status: str

@app.get("/")
def read_root():
    return {"status": "online", "message": "FastAPI is running"}

@app.post("/test-validation")
def test_validation(data: ConnectionTest):
    return {"received": data, "validation": "success"}
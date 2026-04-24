from fastapi import FastAPI
from backend.database import create_db_and_tables
from backend.routers import users, auth, patients, medical_reports
from backend.initial_data import create_initial_users_and_patients
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

origins = [
    "http://localhost",
    "http://localhost:5173",  # frontend development server
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    create_db_and_tables()
    create_initial_users_and_patients()

app.include_router(users.router, prefix="/api/v1", tags=["users"])
app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(patients.router, prefix="/api/v1", tags=["patients"])
app.include_router(medical_reports.router, prefix="/api/v1", tags=["medical_reports", "prescriptions"])

@app.get("/api/v1/")
def read_root():
    return {"message": "Placient Platform API v1"}

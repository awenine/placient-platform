from fastapi import FastAPI, Depends
from sqlalchemy import create_engine, Column, Integer, String
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
import os

# 1. Database Configuration
# The path points to the 'data' folder we will mount in Docker
DB_DIR = "/app/data"
DATABASE_URL = f"sqlite:///{DB_DIR}/healthcare.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# 2. Database Model
class Profile(Base):
    __tablename__ = "profiles"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String)
    email = Column(String)

# Create tables if they don't exist
Base.metadata.create_all(bind=engine)

app = FastAPI()

# 3. Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.post("/profiles")
def create_profile(username: str, email: str, db: Session = Depends(get_db)):
    new_profile = Profile(username=username, email=email)
    db.add(new_profile)
    db.commit()
    db.refresh(new_profile)
    return new_profile

@app.get("/profiles")
def get_profiles(db: Session = Depends(get_db)):
    return db.query(Profile).all()
from sqlmodel import create_engine, Session
import os

DATABASE_FILE = "data/healthcare.db"
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_PATH = os.path.join(BASE_DIR, DATABASE_FILE)
DATABASE_URL = f"sqlite:///{DATABASE_PATH}"

engine = create_engine(DATABASE_URL, echo=True)

def create_db_and_tables():
    from backend.models import SQLModel # Import here to avoid circular imports
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session

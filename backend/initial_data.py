from sqlmodel import Session, select
from backend.database import engine
from backend.models import User, UserRole
from backend.security import get_password_hash

def create_initial_users():
    with Session(engine) as session:
        users_to_create = [
            {
                "name": "System Admin",
                "email": "admin@placient.com",
                "password": "admin123",
                "role": UserRole.admin
            },
            {
                "name": "Dr. Smith",
                "email": "doctor@placient.com",
                "password": "doctor123",
                "role": UserRole.doctor
            },
            {
                "name": "Lloyd Pharmacist",
                "email": "pharmacist@placient.com",
                "password": "pharma123",
                "role": UserRole.pharmacist
            },
        ]

        for user_data in users_to_create:
            existing_user = session.exec(select(User).where(User.email == user_data["email"])).first()
            if not existing_user:
                hashed_password = get_password_hash(user_data["password"])
                user = User(
                    name=user_data["name"],
                    email=user_data["email"],
                    hashed_password=hashed_password,
                    role=user_data["role"]
                )
                session.add(user)
                print(f"Created initial user: {user.email}")
            else:
                print(f"User already exists: {existing_user.email}")
        
        session.commit()

if __name__ == "__main__":
    create_initial_users()

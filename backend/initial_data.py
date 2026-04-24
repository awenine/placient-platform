from sqlmodel import Session, select, func
from backend.database import engine
from backend.models import User, UserRole, Patient
from backend.security import get_password_hash
from datetime import date, timedelta
import random

def create_initial_users_and_patients():
    with Session(engine) as session:
        # 1. Seed Users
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
                "name": "Dr. Jones",
                "email": "doctor2@placient.com",
                "password": "doctor456",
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

        # 2. Seed 30 Patients
        existing_patients_count = session.exec(select(func.count(Patient.id))).first()
        if existing_patients_count == 0:
            first_names = ["James", "Mary", "John", "Patricia", "Robert", "Jennifer", "Michael", "Linda", "William", "Elizabeth", "David", "Barbara", "Richard", "Susan", "Joseph", "Jessica", "Thomas", "Sarah", "Charles", "Karen"]
            last_names = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin"]
            genders = ["Male", "Female", "Other"]
            streets = ["Main St", "Oak Ave", "Pine Ln", "Maple Dr", "Cedar Ct", "Elm St", "Washington Blvd", "Lake Rd", "Hillside Tr", "Park Ave"]
            cities = ["Springfield", "Rivertown", "Lakeside", "Oakhaven", "Mapleton"]

            for i in range(30):
                first_name = random.choice(first_names)
                last_name = random.choice(last_names)
                name = f"{first_name} {last_name}"
                email = f"{first_name.lower()}.{last_name.lower()}{i}@example.com"
                
                # Generate random DOB between 18 and 80 years ago
                days_old = random.randint(18 * 365, 80 * 365)
                dob = date.today() - timedelta(days=days_old)
                
                gender = random.choice(genders)
                
                address = f"{random.randint(100, 9999)} {random.choice(streets)}, {random.choice(cities)}"

                patient = Patient(
                    name=name,
                    email=email,
                    dob=dob,
                    gender=gender,
                    address=address
                )
                session.add(patient)
            
            session.commit()
            print("Created 30 initial patients.")
        else:
             print("Patients already exist, skipping patient seeding.")

if __name__ == "__main__":
    create_initial_users_and_patients()

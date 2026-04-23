The app is based on the task oulined in the [Task Outline](./TASK_OUTLINE.md).

The app is called "Placient Platform"

The tech stack is currently set up, adn is using FastAPI on the backend and React, Typescript, React Hook Forms, Zod, and Vite on the frontend. The data is stored in SQLite.

Both the backend and frontend are run in docker compose.

## API Design

### Entities

Patient
- id (Primary Key)
- name
- dob (Date)
- created_at (Timestamp)
- address
- gender
- email (Unique)


Prescription
- id (Primary Key)
- created_at (Timestamp)
- patient_id (Foreign Key -> Patient)
- report_id (Foreign Key -> MedicalReport)
- prescribed_by (Foreign Key -> User)
- dispensed_by (Foreign Key -> User) (Optional)
- medicine
- dosage
- status (Enum: Pending/Dispensed)


User
- id (Primary Key)
- role (Enum: Doctor/Pharmacist/Admin)
- name
- email (Unique)
- hashed_password


MedicalReport
- id (Primary Key)
- patient_id (Foreign Key -> Patient)
- author (Foreign Key -> User)
- notes
- consultation_time (Timestamp)
- created_at (Timestamp)


DoctorPatientMap
- id (Primary Key)
- doctor_id (Foreign Key -> User)
- patient_id (Foreign Key -> Patient)
- status (Enum: Active/Discharged)
- assigned_at (Timestamp)
- discharged_at (Timestamp) (Optional)


### Endpoints

(API should be versioned)


POST /api/v1/patients
    - adds a new patient

PATCH /api/v1/patients/id
    - updates a patient record

GET /api/v1/patients?limit=20&offset=20&name=Smith&gender=Male&min_age=30
    - gets all patient details, paginated, and filtered

GET /api/v1/patients/:id
    - gets specific patient details by id

POST /api/v1/prescriptions
    - adds a new prescription

PATCH /api/v1/prescriptions/:id
    - updates status of prescription

GET /api/v1/prescriptions?limit=20&offset=20&status=Pending
    - gets paginated list of all prescriptions that are pending

POST /api/v1/medicalReports
    - adds a new medical report

## User Journeys
As a Doctor, I want to register a new Patient record
As a Doctor, I want to update an existing Patient's record
As a Doctor, I want to view all Patient's records filtered by age, name, and gender
As a Doctor, I want to create a Prescription for a Patient after creating a medical record
As a Pharmacist, I want to update the status of a Patient's Prescription to "dispensed"
As a Doctor/Pharmacist, I want to see all pending Prescriptions for a Patient
As a Doctor, I want to update the status of a Patient's Prescription to "approved"
As a Doctor, I want to add a new Medical Record for a patient
As a Doctor, I want to see a specific patient's details alongside all their prescriptions and latest medical record

## Roles & Permissions
### Doctor
- can view all patients
- can add a patientnon
- can add a medical record
- can add a prescription
- can view all prescriptions

### Pharmacist
- can view all "pending" prescriptions
- can change the status of a prescription from "pending" to "dispensed"

### Admin
- can view all documents
- cannot change any documents

## Views
- a **login** page where users can enter their email and password [all roles]
- an **add patient** page where a form can create a patient record[doctor]
- an **add medical record** page where a form creates a new medical record and any related prescriptions [doctor] 
- a **view patients** page where a filter can find all patients fitting search, featuring a search form at the top and a pagintated list of patients below [doctor, admin]
- a **patient details** page for a single patient, showing their details, medical records, and prescriptions [doctor, admin]
- a **pending prescriptions** page showing all pending prescriptions [all roles]


## Authentication
- use JWT

## Initial Seed Data
- include the following data for 3 users, one of each role:
    **Admin**:
    - Name: "System Admin"
    - Email: `admin@placient.com`
    - Password: `admin123`
    - Role: Admin
    **Doctor**:
    - Name: "Dr. Smith"
    - Email: `doctor@placient.com`
    - Password: `doctor123`
    - Role: Doctor
    **Pharmacist**:
    - Name: "Lloyd Pharmacist"
    - Email: `pharmacist@placient.com`
    - Password: `pharma123`
    - Role: Pharmacist
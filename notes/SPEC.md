# Application Specification

This document outlines the specifications for the Placient Platform application.


# Placient Platform - Technical Specification
  - 
  - ## Objective
  - To implement the Placient Platform, a healthcare
system for managing patient records and
prescriptions, based on the provided
`TASK_OUTLINE.md` and `PLAN.md`.
  - 
  - ## Tech Stack
  - - **Backend**: FastAPI (Python), SQLAlchemy,
SQLite
  - - **Frontend**: React, Vite, TypeScript, React
Hook Form, Zod
  - - **Infrastructure**: Docker & Docker Compose
  - 
  - ## 1. Backend Implementation
  - 
  - ### 1.1 Database Models
  - Create SQLAlchemy models matching the entities
defined in `PLAN.md`:
  - - `User`: id, role (Doctor/Pharmacist/Admin),
name, email, hashed_password
  - - `Patient`: id, name, dob, created_at, address,
gender, email
  - - `Prescription`: id, created_at, patient_id,
report_id, prescribed_by, dispensed_by, medicine,
dosage, status (Pending/Approved/Dispensed)
  - - `MedicalReport`: id, patient_id, author, notes,
consultation_time, created_at
  - - `DoctorPatientMap`: id, doctor_id, patient_id,
status, assigned_at, discharged_at
  - 
  - ### 1.2 Authentication & Authorization
  - - Implement JWT-based authentication.
  - - Create a `/api/v1/auth/login` endpoint that
accepts credentials and returns a JWT token.
  - - Implement a FastAPI dependency (middleware) to
validate the session token for protected APIs.
  - - Extract user information (including role) from
the validated JWT token.
  - 
  - ### 1.3 Initial Seed Data
  - The system should prepopulate the database with
the following users for testing (passwords should be
hashed before storage):
  - - **Admin**:
  -   - Name: "System Admin"
  -   - Email: `admin@placient.com`
  -   - Password: `admin123`
  -   - Role: Admin
  - - **Doctor**:
  -   - Name: "Dr. Smith"
  -   - Email: `doctor@placient.com`
  -   - Password: `doctor123`
  -   - Role: Doctor
  - - **Pharmacist**:
  -   - Name: "Jane Pharmacist"
  -   - Email: `pharmacist@placient.com`
  -   - Password: `pharma123`
  -   - Role: Pharmacist
  - 
  - ### 1.4 API Endpoints
  - Implement the following routes with JWT
protection:
  - 
  - **Patients**
  - - `POST /api/v1/patients`: Register a new patient.
  - - `PATCH /api/v1/patients/{id}`: Update an
existing patient record.
  - - `GET /api/v1/patients`: Fetch paginated patients
with filters (`name`, `gender`, `min_age`).
  - - `GET /api/v1/patients/{id}`: Fetch specific
patient details.
  - 
  - **Prescriptions**
  - - `POST /api/v1/prescriptions`: Add a prescription
for a specific patient.
  - - `PATCH /api/v1/prescriptions/{id}`: Update
prescription status.
  - - `GET /api/v1/prescriptions`: Fetch paginated
list of all pending prescriptions.
  - 
  - **Medical Reports**
  - - `POST /api/v1/medicalReports`: Add a new medical
report.
  - 
  - ## 2. Frontend Implementation
  - 
  - ### 2.1 API Integration & State
  - - Configure an API client to automatically append
the JWT token to requests (statically defined or
read from localStorage for testing).
  - - Leverage OpenAPI Types (`generate-api-types`) to
maintain strict typing.
  - 
  - ### 2.2 Components
  - - **Patient Registration Component**: Implement a
form to register a new patient using React Hook Form
and Zod for validation.
  - - **Patient List Component**: 
  -   - Display a table or list of patients.
  -   - Implement Search and Filter UI (name, age,
gender).
  -   - Handle pagination.
  - - **Patient Details Component**: Show patient
profile, prescription history, and latest medical
record.
  - 
  - ### 2.3 Role Testing
  - - For development and testing, assume the role is
either statically defined or injected via a mock
authentication flow/header, allowing verification of
Doctor vs. Pharmacist workflows without a complex
role-switching UI.
  - 
  - ## 3. Verification & Testing
  - - Use FastAPI's auto-generated Swagger UI
(`/docs`) to test endpoints and JWT token injection.
  - - Validate frontend form constraints (Zod) against
API 422 validation errors.
  - - Ensure only authenticated requests can access
patient/prescription data.

## User Roles

The following user roles are defined for the application:
- **Admin:** Manages users and system settings.
- **Doctor:** Manages patient records, medical reports, and prescriptions.
- **Patient:** Can view their own medical information.

## Application Views

Below are the different views of the application.

### 1. Login Page

**Description:** The page where users can log in to the application.

**Screenshot:**
`[Placeholder for Login Page Screenshot]`

**Access Control:**
- All roles (Admin, Doctor, Patient) can access this page before authentication.

### 2. Add Medical Report and Prescriptions

**Description:** A view for doctors to add a new medical report for a patient and link prescriptions to it.

**Screenshot:**
`[Placeholder for Add Medical Report and Prescriptions Screenshot]`

**Access Control:**
- **Doctor:** Can access this view to add reports and prescriptions.
- **Admin:** (For review) Should admins have access to this?
- **Patient:** No access.

### 3. Add Patient

**Description:** A view to add a new patient to the system.

**Screenshot:**
`[Placeholder for Add Patient Screenshot]`

**Access Control:**
- **Doctor:** Can add new patients.
- **Admin:** (For review) Should admins have access to this?
- **Patient:** No access.

### 4. View Patients by Filter

**Description:** A view that allows doctors and admins to see a list of patients and filter them by various criteria.

**Screenshot:**
`[Placeholder for View Patients by Filter Screenshot]`

**Access Control:**
- **Doctor:** Can view their assigned patients.
- **Admin:** Can view all patients.
- **Patient:** No access.

### 5. Patient Details

**Description:** A view that shows the details of a single patient, with an option to edit the information.

**Screenshot:**
`[Placeholder for Patient Details Screenshot]`

**Access Control:**
- **Doctor:** Can view and edit patient details.
- **Admin:** Can view and edit patient details.
- **Patient:** Can view their own details (read-only, no edit?). (For review)

### 6. Pending Prescriptions

**Description:** A view to see all prescriptions that are pending fulfillment.

**Screenshot:**
`[Placeholder for Pending Prescriptions Screenshot]`

**Access Control:**
- **Doctor:** Can see pending prescriptions for their patients.
- **Admin:** Can see all pending prescriptions.
- **Patient:** Can see their own pending prescriptions. (For review)

---
*Note: The access control list is a suggestion based on the roles provided. Please review and update as necessary.*

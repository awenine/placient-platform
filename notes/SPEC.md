# Placient Platform - Technical Specification

## 1. Introduction
This document outlines the technical specification for the Placient Platform, a full-stack healthcare application designed for managing patient health records and prescriptions. The platform will provide role-based access for Doctors, Pharmacists, and Administrators to ensure secure and appropriate handling of sensitive data.

## 2. System Architecture
The application is built on a containerized, decoupled architecture to ensure scalability and maintainability.

-   **Frontend**: A single-page application (SPA) built with **React** and **TypeScript**.
    -   **Framework**: Vite
    -   **UI/Forms**: React Hook Forms for form management and Zod for schema validation.
-   **Backend**: A RESTful API server built with **Python** and the **FastAPI** framework.
-   **Database**: A **SQLite** database for data persistence.
-   **Containerization**: Both the frontend and backend services will be containerized using **Docker** and orchestrated with **Docker Compose**.
-   **Communication**: The frontend will communicate with the backend via a versioned REST API (`/api/v1`).

## 3. Data Model
The database will consist of the following entities:

### 3.1. User
-   `id` (Integer, Primary Key)
-   `name` (String)
-   `email` (String, Unique)
-   `hashed_password` (String)
-   `role` (Enum: `Doctor`, `Pharmacist`, `Admin`)

### 3.2. Patient
-   `id` (Integer, Primary Key)
-   `name` (String)
-   `dob` (Date)
-   `gender` (String)
-   `address` (String)
-   `email` (String, Unique)
-   `created_at` (Timestamp, Auto-generated)

### 3.3. MedicalReport
-   `id` (Integer, Primary Key)
-   `patient_id` (Integer, Foreign Key -> Patient)
-   `author_id` (Integer, Foreign Key -> User)
-   `notes` (Text)
-   `consultation_time` (Timestamp)
-   `created_at` (Timestamp, Auto-generated)

### 3.4. Prescription
-   `id` (Integer, Primary Key)
-   `patient_id` (Integer, Foreign Key -> Patient)
-   `report_id` (Integer, Foreign Key -> MedicalReport)
-   `prescribed_by_id` (Integer, Foreign Key -> User)
-   `dispensed_by_id` (Integer, Foreign Key -> User, Nullable)
-   `medicine` (String)
-   `dosage` (String)
-   `status` (Enum: `Pending`, `Dispensed`)
-   `created_at` (Timestamp, Auto-generated)

### 3.5. DoctorPatientMap
*(Note: API endpoints for managing this entity are out of scope for v1)*
-   `id` (Integer, Primary Key)
-   `doctor_id` (Integer, Foreign Key -> User)
-   `patient_id` (Integer, Foreign Key -> Patient)
-   `status` (Enum: `Active`, `Discharged`)
-   `assigned_at` (Timestamp)
-   `discharged_at` (Timestamp, Nullable)

## 4. API Specification (v1)
All endpoints are prefixed with `/api/v1`.

### 4.1. Authentication
-   **`POST /auth/token`**
    -   **Description**: Authenticates a user and returns a JWT.

### 4.2. Patients
-   **`POST /patients`**
    -   **Permission**: Doctor
    -   **Description**: Creates a new patient record. If a `doctor_id` is provided in the request body, a new `DoctorPatientMap` entry will be created, or an existing one updated if the patient is re-assigned.

-   **`PATCH /patients/:id`**
    -   **Permission**: Doctor
    -   **Description**: Updates an existing patient's record. If a `doctor_id` is provided in the request body, the `DoctorPatientMap` entry will be updated accordingly (e.g., changing the assigned doctor or marking a previous doctor as discharged).

-   **`GET /patients`**
    -   **Permission**: Doctor, Admin
    -   **Description**: Retrieves a paginated and filtered list of patients.

-   **`GET /patients/:id`**
    -   **Permission**: Doctor, Admin
    -   **Description**: Retrieves details for a single patient, including all their prescriptions and medical records.

### 4.3. Prescriptions
-   **`POST /prescriptions`**
    -   **Permission**: Doctor
    -   **Description**: Creates a new prescription.

-   **`PATCH /prescriptions/:id`**
    -   **Permission**: Doctor, Pharmacist
    -   **Description**: Updates a prescription. Doctors can edit `medicine` and `dosage` if status is `Pending`. Pharmacists can change `status` to `Dispensed`.
    -   **Request Body**: `{ "medicine": "...", "dosage": "..." }` OR `{ "status": "Dispensed" }`

-   **`GET /prescriptions`**
    -   **Permission**: Doctor, Pharmacist, Admin
    -   **Description**: Retrieves a paginated list of prescriptions.

### 4.4. Medical Reports
-   **`POST /medical-reports`**
    -   **Permission**: Doctor
    -   **Description**: Creates a new medical report.

-   **`PATCH /medical-reports/:id`**
    -   **Permission**: Doctor
    -   **Description**: Updates the `notes` of an existing medical report.
    -   **Request Body**: `{ "notes": "..." }`

## 5. Design Considerations

### 5.1. Handling Sensitive Health Data
-   **Transport Security**: All API communication will be secured using HTTPS/SSL to encrypt data in transit.
-   **Storage Security**: Sensitive data stored in the database will be protected through appropriate access controls and, where feasible, encryption at rest. SQLite itself does not offer native encryption, so a more robust solution would be considered for production deployment if required (e.g., integrating with an encrypted filesystem or migrating to a database with built-in encryption features).
-   **Auditability**: User actions related to patient records and prescriptions will be logged to provide an audit trail, supporting accountability and compliance.

### 5.2. Scalability and Performance
-   **Stateless APIs**: The FastAPI backend will be designed to be stateless, allowing for easy horizontal scaling of API instances.
-   **Database Indexing**: Appropriate database indexes will be applied to frequently queried fields (e.g., `patient_id`, `email`, `created_at` in various tables) to optimize read performance.
-   **Caching**: For improved performance, a caching layer (e.g., Redis) could be introduced in future iterations to cache frequently accessed, non-sensitive data (e.g., patient lists, user roles) to reduce database load.

### 5.3. Authentication (JWT)
-   **Token Generation**: Upon successful login (`POST /auth/token`), a short-lived JSON Web Token (JWT) (e.g., 15 minutes) and a longer-lived refresh token will be issued. The access token will contain the user's `id`, `email`, and `role`.
-   **API Security**: All protected API endpoints will require a valid JWT to be present in the `Authorization` header as a Bearer token.
-   **Token Validation**: A backend middleware will be responsible for validating the JWT on each protected request, ensuring its authenticity, expiry, and that the contained user information is valid.
-   **Role-Based Authorization**: After token validation, the middleware will extract the user's role from the JWT to enforce role-based access control, as defined in Section 6 (Roles & Permissions).
-   **Token Storage (Frontend)**: Both the access token and refresh token will be securely stored in **HttpOnly cookies** to mitigate Cross-Site Scripting (XSS) attacks.
-   **Token Expiry & Refresh**: When an access token expires, the frontend will automatically attempt to use the refresh token to obtain a new access token without requiring the user to re-authenticate. The refresh token itself will have a longer lifespan.
-   **Token Invalidation**: A server-side mechanism will be implemented to invalidate JWTs (both access and refresh tokens) upon explicit user logout or in cases of suspected compromise, ensuring immediate revocation of access.

## 6. Roles & Permissions

| Action                        | Doctor | Pharmacist | Admin |
| ----------------------------- | :----: | :--------: | :---: |
| Create/View/Update Patient    |   ✅   |     -      |  ✅(View) |
| Create/View/Update Medical Report |   ✅   |     -      |  ✅(View) |
| Create/View Prescription      |   ✅   |     ✅(View)|  ✅(View) |
| Edit Prescription Details     |   ✅   |     -      |   -   |
| Update Prescription to Dispensed|   -    |     ✅     |   -   |

## 7. Frontend Design Considerations

-   **Form Validation Feedback**: Inline error messages will be displayed next to form fields for validation feedback.
-   **Loading States**: Implicit loading indicators, such as spinners, will be displayed during API calls to provide user feedback.
-   **Styling**: The frontend will use custom CSS for styling, without relying on a specific CSS framework.
-   **State Management**: React's Context API will be used for managing global state, such as authenticated user information and application-wide settings.

## 8. Frontend Views

-   **Login Page**: A form for users to authenticate using their email and password.
-   **Patients List Page (Doctor, Admin)**: Displays a paginated list of all patients. Includes UI for searching by name and filtering by gender and age range. Each patient entry links to their details page.
-   **Patient Details Page (Doctor, Admin)**: Shows a single patient's profile information, a list of their historical medical reports, and a list of all their prescriptions.
-   **Add Patient Page (Doctor)**: A form for registering a new patient in the system.
-   **Add Medical Report Page (Doctor)**: A form for a doctor to add a new medical report for a specific patient. This view may also include a sub-form to add one or more prescriptions related to the report being created.
-   **Pending Prescriptions Page (Doctor, Pharmacist)**: A dedicated view to list all prescriptions currently in the "Pending" state, with controls for pharmacists to mark them as "Dispensed".

## 9. Implementation Tasks

### **Phase 1: Database Setup & Initial Backend Infrastructure**

**Task 1: Initialize Database & Basic Models**
*   **Commit Name:** `feat: Initialize SQLite DB and SQLAlchemy models`
*   **Description:** Set up the SQLite database and define initial SQLAlchemy/SQLModel models for `User`, `Patient`, `MedicalReport`, `Prescription`, and `DoctorPatientMap` based on `SPEC.md`. Implement the database connection and session management.
*   **Definition of Done:**
    *   `backend/database.py` created for DB connection and session.
    *   `backend/models.py` created with SQLModel/SQLAlchemy definitions for all entities.
    *   Basic database initialization script exists (e.g., to create tables if they don't exist).
*   **Verification:**
    *   Run `python -c "from backend.models import Base; Base.metadata.create_all(engine)"` (or similar) to ensure tables are created without errors.
    *   Inspect `backend/data/healthcare.db` using a SQLite browser to confirm table schemas.

**Task 2: Implement User CRUD Operations (Admin Only for now)**
*   **Commit Name:** `feat: Implement basic user CRUD endpoints`
*   **Description:** Create basic FastAPI endpoints for creating, reading, updating, and deleting `User` entities. For now, these will not have authentication or authorization middleware, assuming an Admin is making direct calls for seeding.
*   **Definition of Done:**
    *   FastAPI router for users (`backend/routers/users.py`) created.
    *   Endpoints for `POST /api/v1/users`, `GET /api/v1/users`, `GET /api/v1/users/:id`, `PATCH /api/v1/users/:id`, `DELETE /api/v1/users/:id` implemented.
    *   Pydantic schemas for User creation, update, and response created (`backend/schemas.py`).
*   **Verification:**
    *   Start the backend (`uvicorn main:app --reload`).
    *   Use an API client (e.g., Postman, Insomnia, or `curl`) to:
        *   `POST` a new user.
        *   `GET` all users and verify the new user is present.
        *   `GET` the new user by ID.
        *   `PATCH` the user's name or email.
        *   `DELETE` the user.
        *   Confirm all operations return expected data and status codes.

**Task 3: Seed Initial User Data**
*   **Commit Name:** `feat: Seed initial admin, doctor, and pharmacist users`
*   **Description:** Create a script or modify the database initialization to automatically seed the initial `Admin`, `Doctor`, and `Pharmacist` users specified in `SPEC.md` using pre-hashed passwords.
*   **Definition of Done:**
    *   A seeding mechanism (`backend/initial_data.py` or integrated into `database.py`) populates the `User` table.
    *   Passwords are appropriately hashed before insertion.
*   **Verification:**
    *   Reinitialize the database (if applicable) and restart the backend.
    *   `GET /api/v1/users` (from previous task) and confirm the three seed users exist with their correct roles and emails.

### **Phase 2: Backend Authentication & Authorization**

**Task 4: Implement JWT Authentication Endpoint**
*   **Commit Name:** `feat: Implement JWT /auth/token endpoint`
*   **Description:** Create the `POST /api/v1/auth/token` endpoint to handle user login, verify credentials, and issue short-lived access tokens and longer-lived refresh tokens.
*   **Definition of Done:**
    *   `backend/routers/auth.py` created.
    *   `POST /api/v1/auth/token` endpoint implemented.
    *   Pydantic schemas for login request and token response.
    *   Util functions for password hashing/verification and JWT encoding/decoding (`backend/security.py`).
*   **Verification:**
    *   Attempt login with correct `admin@placient.com`/`admin123` credentials; expect an access token and refresh token.
    *   Attempt login with incorrect credentials; expect 401 Unauthorized.
    *   Verify the structure of the returned JWTs.

**Task 5: Implement JWT Authentication Middleware**
*   **Commit Name:** `feat: Add JWT authentication middleware to protected endpoints`
*   **Description:** Develop FastAPI dependency injection to extract and validate JWTs from `Authorization` headers. Protect all current and future API endpoints (except `/auth/token`) using this dependency.
*   **Definition of Done:**
    *   `backend/dependencies.py` with `get_current_user` or similar function that validates JWTs.
    *   All protected endpoints in `backend/routers/users.py` (and any others) updated to use this dependency.
*   **Verification:**
    *   Attempt to access a protected user endpoint (`GET /api/v1/users`) without a token; expect 401 Unauthorized.
    *   Attempt to access a protected user endpoint with a valid token; expect 200 OK and data.
    *   Attempt to access with an expired or invalid token; expect 401 Unauthorized.

**Task 6: Implement Role-Based Access Control Middleware**
*   **Commit Name:** `feat: Implement role-based authorization middleware`
*   **Description:** Extend the authentication middleware to include role-based authorization. Create decorators or dependencies to restrict access to API endpoints based on the `User`'s role as defined in `SPEC.md`'s Roles & Permissions table.
*   **Definition of Done:**
    *   Authorization dependencies (e.g., `role_required('doctor')`) created in `backend/dependencies.py`.
    *   API endpoints updated with correct role requirements (e.g., `POST /api/v1/patients` requires Doctor role).
*   **Verification:**
    *   Log in as Admin, Doctor, and Pharmacist users.
    *   Test each role against all defined API endpoints according to the Roles & Permissions table in `SPEC.md`. Expect 403 Forbidden for unauthorized actions and 200 OK for authorized ones.

### **Phase 3: Backend Core API Endpoints**

**Task 7: Patient API Endpoints**
*   **Commit Name:** `feat: Implement patient CRUD and DoctorPatientMap logic`
*   **Description:** Implement `POST /api/v1/patients`, `PATCH /api/v1/patients/:id`, `GET /api/v1/patients` (with pagination, search, filters), and `GET /api/v1/patients/:id` (with nested prescriptions/medical reports). Include logic for `DoctorPatientMap` creation/updates on `POST` and `PATCH` patient requests.
*   **Definition of Done:**
    *   `backend/routers/patients.py` created with all specified patient endpoints.
    *   Pydantic schemas for Patient creation, update, and response (including nested data) in `backend/schemas.py`.
    *   Database queries and logic for `DoctorPatientMap` creation/update.
    *   Pagination, search (`name`, `gender`), and filter (`min_age`, `max_age` as discussed) logic for `GET /patients`.
*   **Verification:**
    *   Use API client to test all patient endpoints with various data, including valid and invalid `doctor_id` for `POST`/`PATCH`.
    *   Verify correct `DoctorPatientMap` entries are created/updated in the DB.
    *   Test pagination and filtering on `GET /patients`.
    *   Verify `GET /patients/:id` returns patient details along with associated medical reports and prescriptions.

**Task 8: Medical Report API Endpoints**
*   **Commit Name:** `feat: Implement medical report CRUD endpoints`
*   **Description:** Implement `POST /api/v1/medical-reports` and `PATCH /api/v1/medical-reports/:id` for creating and updating medical reports.
*   **Definition of Done:**
    *   `backend/routers/medical_reports.py` created.
    *   Pydantic schemas for Medical Report in `backend/schemas.py`.
*   **Verification:**
    *   Create a patient.
    *   Use API client to `POST` a new medical report for that patient.
    *   `PATCH` the notes of an existing medical report.
    *   Verify correct data and status codes.

**Task 9: Prescription API Endpoints**
*   **Commit Name:** `feat: Implement prescription CRUD and status update endpoints`
*   **Description:** Implement `POST /api/v1/prescriptions`, `PATCH /api/v1/prescriptions/:id` (for updating details or status), and `GET /api/v1/prescriptions` (with pagination and status filter).
*   **Definition of Done:**
    *   `backend/routers/prescriptions.py` created.
    *   Pydantic schemas for Prescription in `backend/schemas.py`.
    *   Logic for doctors to edit `medicine`/`dosage` (if pending) and pharmacists to change `status` to `Dispensed`.
*   **Verification:**
    *   Create a patient and medical report.
    *   As a Doctor, `POST` a new prescription.
    *   As a Doctor, `PATCH` the `medicine` and `dosage` of a pending prescription.
    *   As a Pharmacist, `PATCH` the status of a pending prescription to `Dispensed`.
    *   Test `GET /api/v1/prescriptions` with different `status` filters and pagination.

### **Phase 4: Frontend Implementation**

**Task 10: Frontend Project Setup & Routing**
*   **Commit Name:** `feat: Initialize React project and implement basic routing`
*   **Description:** Set up the React/TypeScript project using Vite, configure basic routing (e.g., using React Router DOM) for the main views (`/login`, `/patients`, `/patients/:id`, `/add-patient`, `/add-medical-report`, `/pending-prescriptions`).
*   **Definition of Done:**
    *   Vite React project initialized.
    *   `package.json` contains necessary dependencies.
    *   Basic routing configured in `src/App.tsx` or similar.
    *   Placeholder components for each view created (e.g., `src/pages/LoginPage.tsx`).
*   **Verification:**
    *   Run `npm install` and `npm run dev`.
    *   Navigate to different routes in the browser and confirm the correct placeholder component is rendered for each.

**Task 11: Login Page and JWT Handling**
*   **Commit Name:** `feat: Implement login page with JWT auth and HttpOnly cookies`
*   **Description:** Build the login page, integrate with the `POST /api/v1/auth/token` endpoint, and handle the returned JWTs by storing them in HttpOnly cookies as per the spec. Implement basic redirect after successful login.
*   **Definition of Done:**
    *   `src/pages/LoginPage.tsx` (or similar) implemented with a login form.
    *   API call to `/auth/token` implemented.
    *   Logic to handle HttpOnly cookies for access and refresh tokens.
    *   User context (e.g., user role) stored and available application-wide.
    *   Protected routes redirect to login if not authenticated.
*   **Verification:**
    *   Attempt login with valid credentials; verify redirection to a protected page and check browser cookies for HttpOnly tokens.
    *   Attempt login with invalid credentials; verify error message.
    *   Attempt to navigate directly to a protected route without logging in; verify redirection to login page.

**Task 12: Patient Registration Component**
*   **Commit Name:** `feat: Implement patient registration component with form validation`
*   **Description:** Build the "Add Patient" page with a form for patient registration, using React Hook Forms and Zod for validation. Integrate with `POST /api/v1/patients`. Include a field to assign a doctor (which will correspond to a `doctor_id`).
*   **Definition of Done:**
    *   `src/pages/AddPatientPage.tsx` (or similar) implemented.
    *   Form uses React Hook Forms and Zod for validation (name, dob, email, etc.).
    *   Successful form submission sends data to `POST /api/v1/patients`.
*   **Verification:**
    *   As a Doctor, navigate to the "Add Patient" page.
    *   Test form validation (empty fields, invalid email, etc.).
    *   Submit a valid patient record with and without assigning a doctor. Verify success message and check the backend to confirm patient and `DoctorPatientMap` entries.

**Task 13: Patient List Component with Search and Filters**
*   **Commit Name:** `feat: Implement patient list with search, filters, and pagination`
*   **Description:** Build the "View Patients" page (`/patients`) to display a paginated list of patients. Implement UI for searching by name and filtering by gender and age range. Integrate with `GET /api/v1/patients`.
*   **Definition of Done:**
    *   `src/pages/PatientsListPage.tsx` (or similar) implemented.
    *   UI for search input (name), gender filter (dropdown), and age range filters.
    *   Pagination controls implemented.
    *   Fetches and displays patient data from `GET /api/v1/patients`.
*   **Verification:**
    *   As a Doctor or Admin, navigate to the "View Patients" page.
    *   Test search by name, filter by gender, and filter by age range.
    *   Verify pagination works correctly.
    *   Confirm only authorized roles can access this page.

**Task 14: Patient Details Component**
*   **Commit Name:** `feat: Implement patient details page with medical records and prescriptions`
*   **Description:** Build the "Patient Details" page (`/patients/:id`) to display a single patient's profile information, a list of their historical medical reports, and a list of all their prescriptions. Integrate with `GET /api/v1/patients/:id`.
*   **Definition of Done:**
    *   `src/pages/PatientDetailsPage.tsx` (or similar) implemented.
    *   Displays patient's personal details.
    *   Lists all associated medical reports and prescriptions.
*   **Verification:**
    *   As a Doctor or Admin, navigate to a specific patient's details page.
    *   Verify all patient information, medical reports, and prescriptions are correctly displayed.
    *   Confirm only authorized roles can access this page.

**Task 15: Add Medical Report & Prescription Components**
*   **Commit Name:** `feat: Implement add medical report and prescription components`
*   **Description:** Build the "Add Medical Record" page, allowing a Doctor to add new medical reports for a patient. Include an option to concurrently add one or more prescriptions linked to this report. Integrate with `POST /api/v1/medical-reports` and `POST /api/v1/prescriptions`.
*   **Definition of Done:**
    *   `src/pages/AddMedicalReportPage.tsx` (or similar) implemented.
    *   Form for medical report notes and consultation time.
    *   Dynamic forms for adding multiple prescriptions simultaneously (medicine, dosage).
    *   Integrates with relevant backend endpoints.
*   **Verification:**
    *   As a Doctor, navigate to the "Add Medical Record" page for a patient.
    *   Add a new medical report, with and without an accompanying prescription.
    *   Verify successful creation via backend checks.

**Task 16: Pending Prescriptions Page and Update Status UI**
*   **Commit Name:** `feat: Implement pending prescriptions page and status update UI`
*   **Description:** Build the "Pending Prescriptions" page (`/pending-prescriptions`) to list all prescriptions with `Pending` status. Provide UI for Pharmacists to update a prescription's status to `Dispensed` and for Doctors to update prescription details (medicine, dosage) if pending. Integrate with `GET /api/v1/prescriptions?status=Pending` and `PATCH /api/v1/prescriptions/:id`.
*   **Definition of Done:**
    *   `src/pages/PendingPrescriptionsPage.tsx` (or similar) implemented.
    *   Displays a list of pending prescriptions.
    *   UI for Pharmacists to change status to "Dispensed".
    *   UI for Doctors to edit `medicine`/`dosage` for pending prescriptions.
*   **Verification:**
    *   As a Doctor, create several pending prescriptions.
    *   As a Pharmacist, navigate to the "Pending Prescriptions" page and mark one as `Dispensed`. Verify the change.
    *   As a Doctor, navigate to the "Pending Prescriptions" page and edit the details of a *pending* prescription. Verify the change.
    *   Ensure proper role-based access to edit/update actions.

### **Phase 4: Frontend Implementation**

**Task 10: Frontend Project Setup & Routing**
*   **Commit Name:** `feat: Initialize React project and implement basic routing`
*   **Description:** Set up the React/TypeScript project using Vite, configure basic routing (e.g., using React Router DOM) for the main views (`/login`, `/patients`, `/patients/:id`, `/add-patient`, `/add-medical-report`, `/pending-prescriptions`).
*   **Definition of Done:**
    *   Vite React project initialized.
    *   `package.json` contains necessary dependencies.
    *   Basic routing configured in `src/App.tsx` or similar.
    *   Placeholder components for each view created (e.g., `src/pages/LoginPage.tsx`).
*   **Verification:**
    *   Run `npm install` and `npm run dev`.
    *   Navigate to different routes in the browser and confirm the correct placeholder component is rendered for each.

**Task 11: Login Page and JWT Handling**
*   **Commit Name:** `feat: Implement login page with JWT auth and HttpOnly cookies`
*   **Description:** Build the login page, integrate with the `POST /api/v1/auth/token` endpoint, and handle the returned JWTs by storing them in HttpOnly cookies as per the spec. Implement basic redirect after successful login.
*   **Definition of Done:**
    *   `src/pages/LoginPage.tsx` (or similar) implemented with a login form.
    *   API call to `/auth/token` implemented.
    *   Logic to handle HttpOnly cookies for access and refresh tokens.
    *   User context (e.g., user role) stored and available application-wide.
    *   Protected routes redirect to login if not authenticated.
*   **Verification:**
    *   Attempt login with valid credentials; verify redirection to a protected page and check browser cookies for HttpOnly tokens.
    *   Attempt login with incorrect credentials; verify error message.
    *   Attempt to navigate directly to a protected route without logging in; verify redirection to login page.

**Task 12: Patient Registration Component**
*   **Commit Name:** `feat: Implement patient registration component with form validation`
*   **Description:** Build the "Add Patient" page with a form for patient registration, using React Hook Forms and Zod for validation. Integrate with `POST /api/v1/patients`. Include a field to assign a doctor (which will correspond to a `doctor_id`).
*   **Definition of Done:**
    *   `src/pages/AddPatientPage.tsx` (or similar) implemented.
    *   Form uses React Hook Forms and Zod for validation (name, dob, email, etc.).
    *   Successful form submission sends data to `POST /api/v1/patients`.
*   **Verification:**
    *   As a Doctor, navigate to the "Add Patient" page.
    *   Test form validation (empty fields, invalid email, etc.).
    *   Submit a valid patient record with and without assigning a doctor. Verify success message and check the backend to confirm patient and `DoctorPatientMap` entries.

**Task 13: Patient List Component with Search and Filters**
*   **Commit Name:** `feat: Implement patient list with search, filters, and pagination`
*   **Description:** Build the "View Patients" page (`/patients`) to display a paginated list of patients. Implement UI for searching by name and filtering by gender and age range. Integrate with `GET /api/v1/patients`.
*   **Definition of Done:**
    *   `src/pages/PatientsListPage.tsx` (or similar) implemented.
    *   UI for search input (name), gender filter (dropdown), and age range filters.
    *   Pagination controls implemented.
    *   Fetches and displays patient data from `GET /api/v1/patients`.
*   **Verification:**
    *   As a Doctor or Admin, navigate to the "View Patients" page.
    *   Test search by name, filter by gender, and filter by age range.
    *   Verify pagination works correctly.
    *   Confirm only authorized roles can access this page.

**Task 14: Patient Details Component**
*   **Commit Name:** `feat: Implement patient details page with medical records and prescriptions`
*   **Description:** Build the "Patient Details" page (`/patients/:id`) to display a single patient's profile information, a list of their historical medical reports, and a list of all their prescriptions. Integrate with `GET /api/v1/patients/:id`.
*   **Definition of Done:**
    *   `src/pages/PatientDetailsPage.tsx` (or similar) implemented.
    *   Displays patient's personal details.
    *   Lists all associated medical reports and prescriptions.
*   **Verification:**
    *   As a Doctor or Admin, navigate to a specific patient's details page.
    *   Verify all patient information, medical reports, and prescriptions are correctly displayed.
    *   Confirm only authorized roles can access this page.

**Task 15: Add Medical Report & Prescription Components**
*   **Commit Name:** `feat: Implement add medical report and prescription components`
*   **Description:** Build the "Add Medical Record" page, allowing a Doctor to add new medical reports for a patient. Include an option to concurrently add one or more prescriptions linked to this report. Integrate with `POST /api/v1/medical-reports` and `POST /api/v1/prescriptions`.
*   **Definition of Done:**
    *   `src/pages/AddMedicalReportPage.tsx` (or similar) implemented.
    *   Form for medical report notes and consultation time.
    *   Dynamic forms for adding multiple prescriptions simultaneously (medicine, dosage).
    *   Integrates with relevant backend endpoints.
*   **Verification:**
    *   As a Doctor, navigate to the "Add Medical Record" page for a patient.
    *   Add a new medical report, with and without an accompanying prescription.
    *   Verify successful creation via backend checks.

**Task 16: Pending Prescriptions Page and Update Status UI**
*   **Commit Name:** `feat: Implement pending prescriptions page and status update UI`
*   **Description:** Build the "Pending Prescriptions" page (`/pending-prescriptions`) to list all prescriptions with `Pending` status. Provide UI for Pharmacists to update a prescription's status to `Dispensed` and for Doctors to update prescription details (medicine, dosage) if pending. Integrate with `GET /api/v1/prescriptions?status=Pending` and `PATCH /api/v1/prescriptions/:id`.
*   **Definition of Done:**
    *   `src/pages/PendingPrescriptionsPage.tsx` (or similar) implemented.
    *   Displays a list of pending prescriptions.
    *   UI for Pharmacists to change status to "Dispensed".
    *   UI for Doctors to edit `medicine`/`dosage` for pending prescriptions.
*   **Verification:**
    *   As a Doctor, create several pending prescriptions.
    *   As a Pharmacist, navigate to the "Pending Prescriptions" page and mark one as `Dispensed`. Verify the change.
    *   As a Doctor, navigate to the "Pending Prescriptions" page and edit the details of a *pending* prescription. Verify the change.
    *   Ensure proper role-based access to edit/update actions.

### **Phase 5: Frontend Layout & Navigation**

**Task 17: Implement Sidebar Navigation**
*   **Commit Name:** `feat: Implement persistent sidebar navigation`
*   **Description:** Create a permanent, left-positioned sidebar that appears after login and contains role-based navigation links. The main content area should shift to the right to accommodate the sidebar. This will also involve creating a new `/users` page for Admins.
*   **Definition of Done:**
    *   A new `Sidebar` component (`frontend/src/components/Sidebar.tsx`) is created.
    *   The `App.tsx` layout is updated to include the `Sidebar` and a main content area that shifts accordingly.
    *   The `Sidebar` is only rendered if `isAuthenticated` is true.
    *   The `Sidebar` displays the following links based on `userRole`:
        *   **Doctor:** `/patients`, `/add-patient`, `/add-medical-report`, `/pending-prescriptions`.
        *   **Pharmacist:** `/pending-prescriptions`.
        *   **Admin:** `/patients`, `/pending-prescriptions`, `/users`.
    *   A new `/users` page (`frontend/src/pages/UsersListPage.tsx`) is created for Admins to view all users (can be a simple list for now).
    *   The `App.tsx`'s top navigation bar is removed and its functionality (user info, logout) is moved into the `Sidebar` or a new top bar that complements the sidebar.
*   **Verification:**
    *   Log in as a Doctor. Verify the sidebar is visible on the left, the content is shifted, and the correct links are displayed.
    *   Log in as a Pharmacist. Verify the sidebar is visible with only the "Pending Prescriptions" link.
    *   Log in as an Admin. Verify the sidebar is visible with the "Patients", "Pending Prescriptions", and "Users" links.
    *   Navigate to the new `/users` page as an Admin and confirm it loads.
    *   Verify that navigating to any page (e.g., `/patients`, `/add-patient`) keeps the sidebar visible and the content correctly displayed in the main area.
    *   Verify the `/login` page does *not* have a sidebar.

## 11. Initial Seed Data
The database will be seeded with the following users (passwords are pre-hashed for seeding):
-   **Admin**:
    -   **Name**: "System Admin"
    -   **Email**: `admin@placient.com`
    -   **Hashed Password**: `admin123`
-   **Doctor**:
    -   **Name**: "Dr. Smith"\n    -   **Email**: `doctor@placient.com`
    -   **Hashed Password**: `doctor123`
-   **Pharmacist**:
    -   **Name**: "Lloyd Pharmacist"
    -   **Email**: `pharmacist@placient.com`
    -   **Hashed Password**: `pharma123`

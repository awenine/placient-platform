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

## 9. Initial Seed Data
The database will be seeded with the following users (passwords are pre-hashed for seeding):
-   **Admin**:
    -   **Name**: "System Admin"
    -   **Email**: `admin@placient.com`
    -   **Hashed Password**: `admin123`
-   **Doctor**:
    -   **Name**: "Dr. Smith"
    -   **Email**: `doctor@placient.com`
    -   **Hashed Password**: `doctor123`
-   **Pharmacist**:
    -   **Name**: "Lloyd Pharmacist"
    -   **Email**: `pharmacist@placient.com`
    -   **Hashed Password**: `pharma123`

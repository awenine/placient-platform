from typing import List, Optional
from datetime import datetime, date, timedelta

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlmodel import Session, select, func # Import func
from pydantic import Field # Import Field for query parameter defaults

from backend.database import get_session
from backend.models import Patient, DoctorPatientMap, MedicalReport, Prescription, User, UserRole, DoctorPatientStatus
from backend.schemas import PatientCreate, PatientUpdate, PatientResponse, MedicalReportResponse, PrescriptionResponse, PatientListResponse # Import PatientListResponse
from backend.dependencies import get_current_user, role_required

router = APIRouter()

@router.post("/patients", response_model=PatientResponse)
def create_patient(
    *, 
    session: Session = Depends(get_session), 
    patient: PatientCreate,
    current_user: User = Depends(role_required(UserRole.doctor)) # Only Doctor can create patients
):
    db_patient = Patient.from_orm(patient)
    session.add(db_patient)
    session.commit()
    session.refresh(db_patient)

    return db_patient

@router.get("/patients", response_model=PatientListResponse) # Use PatientListResponse
def read_patients(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user), # Accessible by Doctor and Admin
    offset: int = 0,
    limit: int = Query(default=100, le=10000),
    name: Optional[str] = None,
    gender: Optional[str] = None,
    min_age: Optional[int] = None,
    max_age: Optional[int] = None
):
    print(f"Debug: read_patients received - offset={offset}, limit={limit}, name={name}, gender={gender}, min_age={min_age}, max_age={max_age}") # Debug print
    # Role-based access control
    if current_user.role not in [UserRole.doctor, UserRole.admin]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Operation not permitted")

    query = select(Patient)

    if name:
        query = query.where(Patient.name.contains(name))
    if gender:
        query = query.where(Patient.gender == gender)

    # Age filtering: Calculate DOB range from age
    if min_age is not None:
        max_dob = date.today() - timedelta(days=min_age * 365.25) # Approximate calculation
        query = query.where(Patient.dob <= max_dob)
    if max_age is not None:
        min_dob = date.today() - timedelta(days=(max_age + 1) * 365.25) # Approximate calculation
        query = query.where(Patient.dob >= min_dob)

    # Get total count before applying offset and limit
    total_count = session.exec(select(func.count()).select_from(query)).one()

    patients = session.exec(query.offset(offset).limit(limit)).all()
    return {"count": total_count, "patients": patients}

# Extend PatientResponse for nested data
class PatientDetailResponse(PatientResponse):
    medical_reports: List[MedicalReportResponse] = []
    prescriptions: List[PrescriptionResponse] = []

@router.get("/patients/{patient_id}", response_model=PatientDetailResponse)
def read_patient_details(
    *, 
    session: Session = Depends(get_session), 
    patient_id: int,
    current_user: User = Depends(get_current_user) # Accessible by Doctor and Admin
):
    # Role-based access control
    if current_user.role not in [UserRole.doctor, UserRole.admin]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Operation not permitted")

    patient = session.get(Patient, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Fetch medical reports
    medical_reports = session.exec(
        select(MedicalReport).where(MedicalReport.patient_id == patient_id)
    ).all()

    # Fetch prescriptions
    prescriptions = session.exec(
        select(Prescription).where(Prescription.patient_id == patient_id)
    ).all()

    # Create a response object that includes nested data
    patient_response_data = patient.dict()
    patient_response_data["medical_reports"] = [MedicalReportResponse.from_orm(mr).dict() for mr in medical_reports]
    patient_response_data["prescriptions"] = [PrescriptionResponse.from_orm(p).dict() for p in prescriptions]

    return PatientDetailResponse(**patient_response_data)


@router.patch("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(
    *, 
    session: Session = Depends(get_session), 
    patient_id: int, 
    patient: PatientUpdate,
    current_user: User = Depends(role_required(UserRole.doctor)) # Only Doctor can update patients
):
    db_patient = session.get(Patient, patient_id)
    if not db_patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    patient_data = patient.model_dump(exclude_unset=True)
    doctor_id = patient_data.pop("doctor_id", None)

    for key, value in patient_data.items():
        setattr(db_patient, key, value)
    
    session.add(db_patient)
    session.commit()
    session.refresh(db_patient)

    # Handle DoctorPatientMap update
    if doctor_id is not None:
        # Check if the doctor exists
        doctor = session.get(User, doctor_id)
        if not doctor or doctor.role != UserRole.doctor:
            raise HTTPException(status_code=400, detail="Invalid doctor_id provided")

        # Find existing active map for this patient
        existing_map = session.exec(
            select(DoctorPatientMap)
            .where(DoctorPatientMap.patient_id == patient_id)
            .where(DoctorPatientMap.status == DoctorPatientStatus.active)
        ).first()

        if existing_map:
            if existing_map.doctor_id != doctor_id:
                # Discharge old doctor and assign new one
                existing_map.status = DoctorPatientStatus.discharged
                existing_map.discharged_at = datetime.now()
                session.add(existing_map)
                
                new_map = DoctorPatientMap(doctor_id=doctor_id, patient_id=patient_id, status=DoctorPatientStatus.active)
                session.add(new_map)
        else:
            # Create a new map if none exists or all were discharged
            new_map = DoctorPatientMap(doctor_id=doctor_id, patient_id=patient_id, status=DoctorPatientStatus.active)
            session.add(new_map)
        session.commit() # Commit DoctorPatientMap changes
        session.refresh(db_patient)

    return db_patient

# Extend PatientResponse for nested data
class PatientDetailResponse(PatientResponse):
    medical_reports: List[MedicalReportResponse] = []
    prescriptions: List[PrescriptionResponse] = []

@router.get("/patients/{patient_id}", response_model=PatientDetailResponse)
def read_patient_details(
    *, 
    session: Session = Depends(get_session), 
    patient_id: int,
    current_user: User = Depends(get_current_user) # Accessible by Doctor and Admin
):
    # Role-based access control
    if current_user.role not in [UserRole.doctor, UserRole.admin]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Operation not permitted")

    patient = session.get(Patient, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Fetch medical reports
    medical_reports = session.exec(
        select(MedicalReport).where(MedicalReport.patient_id == patient_id)
    ).all()

    # Fetch prescriptions
    prescriptions = session.exec(
        select(Prescription).where(Prescription.patient_id == patient_id)
    ).all()

    # Create a response object that includes nested data
    patient_response_data = patient.dict()
    patient_response_data["medical_reports"] = [MedicalReportResponse.from_orm(mr).dict() for mr in medical_reports]
    patient_response_data["prescriptions"] = [PrescriptionResponse.from_orm(p).dict() for p in prescriptions]

    return PatientDetailResponse(**patient_response_data)


@router.patch("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(
    *, 
    session: Session = Depends(get_session), 
    patient_id: int, 
    patient: PatientUpdate,
    current_user: User = Depends(role_required(UserRole.doctor)) # Only Doctor can update patients
):
    db_patient = session.get(Patient, patient_id)
    if not db_patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    patient_data = patient.model_dump(exclude_unset=True)
    doctor_id = patient_data.pop("doctor_id", None)

    for key, value in patient_data.items():
        setattr(db_patient, key, value)
    
    session.add(db_patient)
    session.commit()
    session.refresh(db_patient)

    # Handle DoctorPatientMap update
    if doctor_id is not None:
        # Check if the doctor exists
        doctor = session.get(User, doctor_id)
        if not doctor or doctor.role != UserRole.doctor:
            raise HTTPException(status_code=400, detail="Invalid doctor_id provided")

        # Find existing active map for this patient
        existing_map = session.exec(
            select(DoctorPatientMap)
            .where(DoctorPatientMap.patient_id == patient_id)
            .where(DoctorPatientMap.status == DoctorPatientStatus.active)
        ).first()

        if existing_map:
            if existing_map.doctor_id != doctor_id:
                # Discharge old doctor and assign new one
                existing_map.status = DoctorPatientStatus.discharged
                existing_map.discharged_at = datetime.now()
                session.add(existing_map)
                
                new_map = DoctorPatientMap(doctor_id=doctor_id, patient_id=patient_id, status=DoctorPatientStatus.active)
                session.add(new_map)
        else:
            # Create a new map if none exists or all were discharged
            new_map = DoctorPatientMap(doctor_id=doctor_id, patient_id=patient_id, status=DoctorPatientStatus.active)
            session.add(new_map)
        session.commit() # Commit DoctorPatientMap changes
        session.refresh(db_patient)

    return db_patient
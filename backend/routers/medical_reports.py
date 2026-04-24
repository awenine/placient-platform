from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlmodel import Session, select, func # Import func
from backend.database import get_session
from backend.models import MedicalReport, User, Patient, Prescription, UserRole, PrescriptionStatus
from backend.schemas import MedicalReportCreate, MedicalReportUpdate, MedicalReportResponse, PrescriptionCreate, PrescriptionUpdate, PrescriptionResponse, PrescriptionListResponse # Import PrescriptionListResponse
from backend.dependencies import get_current_user, role_required

router = APIRouter()

@router.post("/medical-reports", response_model=MedicalReportResponse)
def create_medical_report(
    *, 
    session: Session = Depends(get_session), 
    medical_report: MedicalReportCreate,
    current_user: User = Depends(role_required(UserRole.doctor)) # Only Doctor can create medical reports
):
    # Verify patient exists
    patient = session.get(Patient, medical_report.patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Verify author is the current doctor
    if current_user.id != medical_report.author_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Operation not permitted: Author ID mismatch")

    db_medical_report = MedicalReport.from_orm(medical_report)
    session.add(db_medical_report)
    session.commit()
    session.refresh(db_medical_report)
    return db_medical_report

@router.patch("/medical-reports/{report_id}", response_model=MedicalReportResponse)
def update_medical_report(
    *, 
    session: Session = Depends(get_session), 
    report_id: int, 
    medical_report: MedicalReportUpdate,
    current_user: User = Depends(role_required(UserRole.doctor)) # Only Doctor can update medical reports
):
    db_medical_report = session.get(MedicalReport, report_id)
    if not db_medical_report:
        raise HTTPException(status_code=404, detail="Medical Report not found")
    
    # Ensure only the author (doctor) can update their own report
    if db_medical_report.author_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Operation not permitted: Not the author")

    report_data = medical_report.model_dump(exclude_unset=True)
    for key, value in report_data.items():
        setattr(db_medical_report, key, value)
    
    session.add(db_medical_report)
    session.commit()
    session.refresh(db_medical_report)
    return db_medical_report

@router.post("/prescriptions", response_model=PrescriptionResponse)
def create_prescription(
    *, 
    session: Session = Depends(get_session), 
    prescription: PrescriptionCreate,
    current_user: User = Depends(role_required(UserRole.doctor)) # Only Doctor can create prescriptions
):
    # Verify patient exists
    patient = session.get(Patient, prescription.patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Verify medical report exists
    medical_report = session.get(MedicalReport, prescription.report_id)
    if not medical_report:
        raise HTTPException(status_code=404, detail="Medical Report not found")

    # Verify prescribed_by is the current doctor
    if current_user.id != prescription.prescribed_by_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Operation not permitted: Prescribed by ID mismatch")

    db_prescription = Prescription.from_orm(prescription)
    session.add(db_prescription)
    session.commit()
    session.refresh(db_prescription)
    return db_prescription

@router.get("/prescriptions", response_model=PrescriptionListResponse) # Use PrescriptionListResponse
def read_prescriptions(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user), # Accessible by Doctor, Pharmacist, Admin
    offset: int = 0,
    limit: int = Query(default=100, le=10000),
    status: Optional[PrescriptionStatus] = None
):
    # Role-based access control
    if current_user.role not in [UserRole.doctor, UserRole.pharmacist, UserRole.admin]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Operation not permitted")

    query = select(Prescription)

    if status:
        query = query.where(Prescription.status == status)
    
    # Get total count before applying offset and limit
    total_count = session.exec(select(func.count()).select_from(query)).one()

    prescriptions = session.exec(query.offset(offset).limit(limit)).all()
    return {"count": total_count, "prescriptions": prescriptions}

@router.patch("/prescriptions/{prescription_id}", response_model=PrescriptionResponse)
def update_prescription(
    *, 
    session: Session = Depends(get_session), 
    prescription_id: int, 
    prescription: PrescriptionUpdate,
    current_user: User = Depends(get_current_user) # Accessible by Doctor and Pharmacist
):
    db_prescription = session.get(Prescription, prescription_id)
    if not db_prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")

    # Doctors can update medicine and dosage if status is Pending
    if current_user.role == UserRole.doctor:
        if db_prescription.prescribed_by_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Operation not permitted: Not the prescriber")
        if db_prescription.status != PrescriptionStatus.pending:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot modify a non-pending prescription.")

        # Allow updating medicine and dosage
        if prescription.medicine is not None: db_prescription.medicine = prescription.medicine
        if prescription.dosage is not None: db_prescription.dosage = prescription.dosage
        
    # Pharmacists can change status to Dispensed
    elif current_user.role == UserRole.pharmacist:
        if prescription.status == PrescriptionStatus.dispensed:
            if db_prescription.status == PrescriptionStatus.pending:
                db_prescription.status = PrescriptionStatus.dispensed
                db_prescription.dispensed_by_id = current_user.id
            else:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only pending prescriptions can be dispensed.")
        else:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Pharmacists can only change status to 'Dispensed'.")
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Operation not permitted for this role.")

    session.add(db_prescription)
    session.commit()
    session.refresh(db_prescription)
    return db_prescription
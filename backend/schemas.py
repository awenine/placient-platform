from typing import List, Optional
from pydantic import BaseModel, EmailStr
from datetime import datetime, date
from backend.models import UserRole, PrescriptionStatus, DoctorPatientStatus

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    refresh_token: Optional[str] = None

class TokenData(BaseModel):
    email: Optional[str] = None

# User Login Schema
class UserLogin(BaseModel):
    email: EmailStr
    password: str

# User Schemas
class UserBase(BaseModel):
    name: str
    email: EmailStr
    role: UserRole

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    password: Optional[str] = None

class UserInDBBase(UserBase):
    id: int

    class Config:
        from_attributes = True

class UserResponse(UserInDBBase):
    pass

# Patient Schemas
class PatientBase(BaseModel):
    name: str
    dob: date
    gender: str
    address: str
    email: EmailStr

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    name: Optional[str] = None
    dob: Optional[date] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    email: Optional[EmailStr] = None
    doctor_id: Optional[int] = None # For DoctorPatientMap

class PatientInDBBase(PatientBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class PatientResponse(PatientInDBBase):
    pass

class PatientListResponse(BaseModel):
    count: int
    patients: List[PatientResponse]

# Medical Report Schemas
class MedicalReportBase(BaseModel):
    notes: str
    consultation_time: datetime

class MedicalReportCreate(MedicalReportBase):
    patient_id: int
    author_id: int

class MedicalReportUpdate(BaseModel):
    notes: Optional[str] = None

class MedicalReportInDBBase(MedicalReportBase):
    id: int
    patient_id: int
    author_id: int
    created_at: datetime

    class Config:
        from_attributes = True

class MedicalReportResponse(MedicalReportInDBBase):
    pass

# Prescription Schemas
class PrescriptionBase(BaseModel):
    medicine: str
    dosage: str
    status: PrescriptionStatus = PrescriptionStatus.pending

class PrescriptionCreate(PrescriptionBase):
    patient_id: int
    report_id: int
    prescribed_by_id: int

class PrescriptionUpdate(BaseModel):
    medicine: Optional[str] = None
    dosage: Optional[str] = None
    status: Optional[PrescriptionStatus] = None
    dispensed_by_id: Optional[int] = None

class PrescriptionInDBBase(PrescriptionBase):
    id: int
    created_at: datetime
    patient_id: int
    report_id: int
    prescribed_by_id: int
    dispensed_by_id: Optional[int] = None

    class Config:
        from_attributes = True

class PrescriptionResponse(PrescriptionInDBBase):
    pass

class PrescriptionListResponse(BaseModel):
    count: int
    prescriptions: List[PrescriptionResponse]

# DoctorPatientMap Schemas
class DoctorPatientMapBase(BaseModel):
    status: DoctorPatientStatus = DoctorPatientStatus.active
    assigned_at: datetime = datetime.now()

class DoctorPatientMapCreate(DoctorPatientMapBase):
    doctor_id: int
    patient_id: int

class DoctorPatientMapUpdate(BaseModel):
    status: Optional[DoctorPatientStatus] = None
    discharged_at: Optional[datetime] = None

class DoctorPatientMapInDBBase(DoctorPatientMapBase):
    id: int
    doctor_id: int
    patient_id: int

    class Config:
        from_attributes = True

class DoctorPatientMapResponse(DoctorPatientMapInDBBase):
    pass

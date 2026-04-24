from typing import List, Optional
from datetime import date, datetime
from enum import Enum

from sqlmodel import Field, Relationship, SQLModel

# Enums
class UserRole(str, Enum):
    doctor = "Doctor"
    pharmacist = "Pharmacist"
    admin = "Admin"

class PrescriptionStatus(str, Enum):
    pending = "Pending"
    dispensed = "Dispensed"

class DoctorPatientStatus(str, Enum):
    active = "Active"
    discharged = "Discharged"

# Base Model for all entities
class Base(SQLModel):
    pass

# User Model
class User(Base, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    email: str = Field(unique=True, index=True)
    hashed_password: str
    role: UserRole

    # Relationships
    prescriptions_prescribed: List["Prescription"] = Relationship(back_populates="prescribed_by", sa_relationship_kwargs={"foreign_keys": "[Prescription.prescribed_by_id]"})
    prescriptions_dispensed: List["Prescription"] = Relationship(back_populates="dispensed_by", sa_relationship_kwargs={"foreign_keys": "[Prescription.dispensed_by_id]"})
    medical_reports: List["MedicalReport"] = Relationship(back_populates="author")
    doctor_patient_maps: List["DoctorPatientMap"] = Relationship(back_populates="doctor")

# Patient Model
class Patient(Base, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    dob: date
    gender: str
    address: str
    email: str = Field(unique=True, index=True)
    created_at: datetime = Field(default_factory=datetime.now)

    # Relationships
    medical_reports: List["MedicalReport"] = Relationship(back_populates="patient")
    prescriptions: List["Prescription"] = Relationship(back_populates="patient")
    doctor_patient_maps: List["DoctorPatientMap"] = Relationship(back_populates="patient")

# MedicalReport Model
class MedicalReport(Base, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    patient_id: int = Field(foreign_key="patient.id")
    author_id: int = Field(foreign_key="user.id")
    notes: str
    consultation_time: datetime
    created_at: datetime = Field(default_factory=datetime.now)

    # Relationships
    patient: Patient = Relationship(back_populates="medical_reports")
    author: User = Relationship(back_populates="medical_reports")
    prescriptions: List["Prescription"] = Relationship(back_populates="medical_report")

# Prescription Model
class Prescription(Base, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    created_at: datetime = Field(default_factory=datetime.now)
    patient_id: int = Field(foreign_key="patient.id")
    report_id: int = Field(foreign_key="medicalreport.id")
    prescribed_by_id: int = Field(foreign_key="user.id")
    dispensed_by_id: Optional[int] = Field(default=None, foreign_key="user.id")
    medicine: str
    dosage: str
    status: PrescriptionStatus = Field(default=PrescriptionStatus.pending)

    # Relationships
    patient: Patient = Relationship(back_populates="prescriptions")
    medical_report: MedicalReport = Relationship(back_populates="prescriptions")
    prescribed_by: User = Relationship(back_populates="prescriptions_prescribed", sa_relationship_kwargs={"foreign_keys": "[Prescription.prescribed_by_id]"})
    dispensed_by: Optional[User] = Relationship(back_populates="prescriptions_dispensed", sa_relationship_kwargs={"foreign_keys": "[Prescription.dispensed_by_id]"})

# DoctorPatientMap Model
class DoctorPatientMap(Base, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    doctor_id: int = Field(foreign_key="user.id")
    patient_id: int = Field(foreign_key="patient.id")
    status: DoctorPatientStatus = Field(default=DoctorPatientStatus.active)
    assigned_at: datetime = Field(default_factory=datetime.now)
    discharged_at: Optional[datetime] = None

    # Relationships
    doctor: User = Relationship(back_populates="doctor_patient_maps")
    patient: Patient = Relationship(back_populates="doctor_patient_maps")

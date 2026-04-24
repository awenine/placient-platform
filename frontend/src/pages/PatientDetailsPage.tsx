import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface PatientDetails {
  id: number;
  name: string;
  dob: string;
  gender: string;
  address: string;
  email: string;
  created_at: string;
  medical_reports: MedicalReport[];
  prescriptions: Prescription[];
}

interface MedicalReport {
  id: number;
  patient_id: number;
  author_id: number;
  notes: string;
  consultation_time: string;
  created_at: string;
}

interface Prescription {
  id: number;
  patient_id: number;
  report_id: number;
  prescribed_by_id: number;
  dispensed_by_id: number | null;
  medicine: string;
  dosage: string;
  status: string; // Pending, Dispensed
  created_at: string;
}

interface PatientDetailsError {
  detail: string;
}

export default function PatientDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, userRole, logout } = useAuth();
  const [patient, setPatient] = useState<PatientDetails | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || (userRole !== 'Doctor' && userRole !== 'Admin')) {
      navigate('/login');
      return;
    }

    if (id) {
      fetchPatientDetails(parseInt(id));
    }
  }, [id, isAuthenticated, userRole, navigate]);

  const fetchPatientDetails = async (patientId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/v1/patients/${patientId}`, { credentials: 'include' });

      if (response.status === 401) {
        logout("Session expired");
        return;
      }

      if (!response.ok) {
        const errorData: PatientDetailsError = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch patient details');
      }

      const data: PatientDetails = await response.json();
      setPatient(data);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '20px' }}>Loading patient details...</div>;
  }

  if (error) {
    return <div style={{ textAlign: 'center', padding: '20px', color: 'red' }}>Error: {error}</div>;
  }

  if (!patient) {
    return <div style={{ textAlign: 'center', padding: '20px' }}>Patient not found.</div>;
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '20px',
      backgroundColor: 'var(--background-page)',
      minHeight: '100vh'
    }}>
      <div style={{
        backgroundColor: 'var(--background-main)',
        padding: '30px',
        borderRadius: '8px',
        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
        width: '100%',
        maxWidth: '800px',
        marginBottom: '20px'
      }}>
        <h1 style={{ color: 'var(--text-primary)', marginBottom: '20px', textAlign: 'center' }}>Patient Details: {patient.name}</h1>
        <div style={{ marginBottom: '15px' }}>
          <p><strong>ID:</strong> {patient.id}</p>
          <p><strong>Email:</strong> {patient.email}</p>
          <p><strong>Date of Birth:</strong> {patient.dob}</p>
          <p><strong>Gender:</strong> {patient.gender}</p>
          <p><strong>Address:</strong> {patient.address}</p>
          <p><strong>Created At:</strong> {new Date(patient.created_at).toLocaleString()}</p>
        </div>

        <h2 style={{ color: 'var(--text-primary)', marginTop: '30px', marginBottom: '15px' }}>Medical Reports</h2>
        {patient.medical_reports.length > 0 ? (
          <div style={{ border: '1px solid var(--text-secondary)', borderRadius: '4px', maxHeight: '300px', overflowY: 'auto' }}>
            {patient.medical_reports.map((report) => (
              <div key={report.id} style={{ padding: '15px', borderBottom: '1px solid #eee', backgroundColor: 'var(--background-main)' }}>
                <p><strong>Report ID:</strong> {report.id}</p>
                <p><strong>Consultation Time:</strong> {new Date(report.consultation_time).toLocaleString()}</p>
                <p><strong>Notes:</strong> {report.notes}</p>
                {/* Add more report details as needed */}
              </div>
            ))}
          </div>
        ) : (
          <p>No medical reports found for this patient.</p>
        )}

        <h2 style={{ color: 'var(--text-primary)', marginTop: '30px', marginBottom: '15px' }}>Prescriptions</h2>
        {patient.prescriptions.length > 0 ? (
          <div style={{ border: '1px solid var(--text-secondary)', borderRadius: '4px', maxHeight: '300px', overflowY: 'auto' }}>
            {patient.prescriptions.map((prescription) => (
              <div key={prescription.id} style={{ padding: '15px', borderBottom: '1px solid #eee', backgroundColor: 'var(--background-main)' }}>
                <p><strong>Prescription ID:</strong> {prescription.id}</p>
                <p><strong>Medicine:</strong> {prescription.medicine}</p>
                <p><strong>Dosage:</strong> {prescription.dosage}</p>
                <p><strong>Status:</strong> {prescription.status}</p>
                <p><strong>Prescribed By:</strong> {prescription.prescribed_by_id}</p>
                {prescription.dispensed_by_id && <p><strong>Dispensed By:</strong> {prescription.dispensed_by_id}</p>}
                <p><strong>Created At:</strong> {new Date(prescription.created_at).toLocaleString()}</p>
                {/* Add more prescription details as needed */}
              </div>
            ))}
          </div>
        ) : (
          <p>No prescriptions found for this patient.</p>
        )}

      </div>
    </div>
  );
}

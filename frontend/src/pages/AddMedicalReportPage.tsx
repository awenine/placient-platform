import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface MedicalReportForm {
  patient_id: number;
  author_id: number; 
  notes: string;
  consultation_time: string; // ISO 8601 string
}

interface PrescriptionForm {
  medicine: string;
  dosage: string;
}

interface AddMedicalReportError {
  detail: string;
}

export default function AddMedicalReportPage() {
  const navigate = useNavigate();
  const { isAuthenticated, userRole, isLoadingAuth, userId, logout } = useAuth(); // Destructure userId and logout
  const [patientId, setPatientId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [consultationTime, setConsultationTime] = useState<string>(new Date().toISOString().slice(0, 16)); // Default to current time
  const [prescriptions, setPrescriptions] = useState<PrescriptionForm[]>([{ medicine: '', dosage: '' }]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [availablePatients, setAvailablePatients] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    if (isLoadingAuth) { // Wait for auth to load
      return;
    }
    console.log("AddMedicalReportPage - isAuthenticated:", isAuthenticated);
    console.log("AddMedicalReportPage - userRole:", userRole);
    console.log("AddMedicalReportPage - userId:", userId);

    if (!isAuthenticated || userRole !== 'Doctor') {
      navigate('/login');
    } else {
      fetchAvailablePatients();
    }
  }, [isAuthenticated, userRole, isLoadingAuth, navigate, userId]);

  const fetchAvailablePatients = async () => {
    try {
      const response = await fetch('/api/v1/patients?limit=9999', { credentials: 'include' });
      
      if (response.status === 401) {
        logout("Session expired");
        return;
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch patients for dropdown');
      }
      const data = await response.json();
      setAvailablePatients(data.patients.map((p: any) => ({ id: p.id, name: p.name })));
    } catch (err: any) {
      console.error("Error fetching patients for dropdown", err);
      setError(err.message || 'Failed to load patients for selection');
    }
  };

  const handleAddPrescriptionField = () => {
    setPrescriptions([...prescriptions, { medicine: '', dosage: '' }]);
  };

  const handleRemovePrescriptionField = (index: number) => {
    const newPrescriptions = [...prescriptions];
    newPrescriptions.splice(index, 1);
    setPrescriptions(newPrescriptions);
  };

  const handlePrescriptionChange = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const newPrescriptions = [...prescriptions];
    // @ts-ignore
    newPrescriptions[index][e.target.name] = e.target.value;
    setPrescriptions(newPrescriptions);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    if (!patientId || !notes || !consultationTime) {
      setError("Please fill in all required fields.");
      setIsLoading(false);
      return;
    }
    
    if (userId === null) {
      setError("User ID not found. Please log in again.");
      setIsLoading(false);
      return;
    }

    const medicalReportData: MedicalReportForm = {
      patient_id: parseInt(patientId),
      author_id: userId, // Use actual userId from AuthContext
      notes: notes,
      consultation_time: consultationTime,
    };

    try {
      const reportResponse = await fetch('/api/v1/medical-reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(medicalReportData),
        credentials: 'include', // Include cookies with the request
      });

      if (!reportResponse.ok) {
        const errorData: AddMedicalReportError = await reportResponse.json();
        throw new Error(errorData.detail || 'Failed to add medical report');
      }

      const newReport = await reportResponse.json();
      const newReportId = newReport.id;

      // Submit prescriptions if any
      for (const prescription of prescriptions) {
        if (prescription.medicine && prescription.dosage) {
          const prescriptionData = {
            patient_id: parseInt(patientId),
            report_id: newReportId,
            prescribed_by_id: userId, // Use actual userId from AuthContext
            medicine: prescription.medicine,
            dosage: prescription.dosage,
          };
          const prescriptionResponse = await fetch('/api/v1/prescriptions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(prescriptionData),
            credentials: 'include', // Include cookies with the request
          });

          if (!prescriptionResponse.ok) {
            const errorData: AddMedicalReportError = await prescriptionResponse.json();
            throw new Error(errorData.detail || 'Failed to add one or more prescriptions');
          }
        }
      }

      setSuccess(`Medical report (ID: ${newReportId}) and associated prescriptions added successfully!`);
      // Clear form
      setPatientId('');
      setNotes('');
      setConsultationTime(new Date().toISOString().slice(0, 16));
      setPrescriptions([{ medicine: '', dosage: '' }]);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoadingAuth) {
    return <div style={{ textAlign: 'center', padding: '20px' }}>Loading authentication state...</div>;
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
        padding: '40px',
        borderRadius: '8px',
        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
        width: '100%',
        maxWidth: '700px'
      }}>
        <h1 style={{ textAlign: 'center', color: 'var(--text-primary)', marginBottom: '30px' }}>Add Medical Report & Prescription</h1>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
          
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="patientId" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Select Patient:</label>
            <select id="patientId" value={patientId} onChange={(e) => setPatientId(e.target.value)} required
                    style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }}>
              <option value="">-- Select a Patient --</option>
              {availablePatients.map(p => <option key={p.id} value={p.id}>{p.name} (ID: {p.id})</option>)}
            </select>
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="notes" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Notes:</label>
            <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} required rows={5}
                      style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }}></textarea>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="consultationTime" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Consultation Time:</label>
            <input type="datetime-local" id="consultationTime" value={consultationTime} onChange={(e) => setConsultationTime(e.target.value)} required
                   style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }} />
          </div>

          <h2 style={{ color: 'var(--text-primary)', marginTop: '20px', marginBottom: '15px' }}>Prescriptions (Optional)</h2>
          {prescriptions.map((prescription, index) => (
            <div key={index} style={{ 
              border: '1px dashed var(--text-secondary)', 
              padding: '15px', 
              borderRadius: '4px', 
              marginBottom: '15px', 
              backgroundColor: 'var(--background-main)'
            }}>
              <div style={{ marginBottom: '10px' }}>
                <label htmlFor={`medicine-${index}`} style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Medicine:</label>
                <input type="text" id={`medicine-${index}`} name="medicine" value={prescription.medicine} onChange={(e) => handlePrescriptionChange(index, e)} 
                       style={{ width: '100%', padding: '8px', border: '1px solid var(--text-secondary)', borderRadius: '4px' }} />
              </div>
              <div style={{ marginBottom: '10px' }}>
                <label htmlFor={`dosage-${index}`} style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Dosage:</label>
                <input type="text" id={`dosage-${index}`} name="dosage" value={prescription.dosage} onChange={(e) => handlePrescriptionChange(index, e)} 
                       style={{ width: '100%', padding: '8px', border: '1px solid var(--text-secondary)', borderRadius: '4px' }} />
              </div>
              {prescriptions.length > 1 && (
                <button type="button" onClick={() => handleRemovePrescriptionField(index)}
                        style={{
                          backgroundColor: 'var(--action-destructive)',
                          color: 'var(--background-main)',
                          border: 'none',
                          padding: '8px 12px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '14px'
                        }}>
                  Remove Prescription
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={handleAddPrescriptionField}
                  style={{
                    backgroundColor: 'var(--primary-ui)',
                    color: 'var(--background-main)',
                    border: 'none',
                    padding: '10px 15px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '16px',
                    marginBottom: '20px'
                  }}>
            Add Another Prescription
          </button>

          {error && (
            <div style={{ color: 'var(--action-destructive)', marginBottom: '15px', textAlign: 'center' }}>
              {error}
            </div>
          )}
          {success && (
            <div style={{ color: 'var(--action-primary)', marginBottom: '15px', textAlign: 'center' }}>
              {success}
            </div>
          )}
          <button 
            type="submit" 
            disabled={isLoading} 
            style={{ 
              backgroundColor: isLoading ? 'var(--action-accent)' : 'var(--action-primary)', 
              color: 'var(--text-primary)', 
              padding: '12px 20px', 
              border: 'none', 
              borderRadius: '4px', 
              cursor: isLoading ? 'not-allowed' : 'pointer', 
              fontSize: '16px' 
            }}>
            {isLoading ? 'Submitting...' : 'Submit Report & Prescriptions'}
          </button>
        </form>
      </div>
    </div>
  );
}

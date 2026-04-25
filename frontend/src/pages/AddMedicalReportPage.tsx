import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  MedicalReportFormSchema,
  PrescriptionFormSchema,
} from '../types/schemas';
import  type{ MedicalReportFormData } from '../types/schemas';
import type { components } from '../types/api';

type MedicalReportCreate = components['schemas']['MedicalReportCreate'];
type PrescriptionCreate = components['schemas']['PrescriptionCreate'];
type AddMedicalReportError = components['schemas']['HTTPValidationError'];

export default function AddMedicalReportPage() {
  const navigate = useNavigate();
  const { isAuthenticated, userRole, isLoadingAuth, userId, logout } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [availablePatients, setAvailablePatients] = useState<{ id: number; name: string }[]>([]);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<MedicalReportFormData>({
    resolver: zodResolver(MedicalReportFormSchema),
    defaultValues: {
      patientId: '',
      notes: '',
      consultationTime: new Date().toISOString().slice(0, 16),
      prescriptions: [{ medicine: '', dosage: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'prescriptions',
  });

  useEffect(() => {
    if (isLoadingAuth) {
      return;
    }
    if (!isAuthenticated || userRole !== 'Doctor') {
      navigate('/login');
    } else {
      fetchAvailablePatients();
    }
  }, [isAuthenticated, userRole, isLoadingAuth, navigate]);

  const fetchAvailablePatients = async () => {
    try {
      const response = await fetch('/api/v1/patients?limit=9999', { credentials: 'include' });

      if (response.status === 401) {
        logout("Session expired");
        return;
      }

      if (!response.ok) {
        const errorData = await response.json();
        // @ts-ignore
        throw new Error(errorData.detail?.[0]?.msg || 'Failed to fetch patients for dropdown');
      }
      const data = await response.json();
      setAvailablePatients(data.patients.map((p: any) => ({ id: p.id, name: p.name })));
    } catch (err: any) {
      console.error("Error fetching patients for dropdown", err);
      setError(err.message || 'Failed to load patients for selection');
    }
  };

  const onSubmit = async (data: MedicalReportFormData) => {
    setError(null);
    setSuccess(null);

    if (userId === null) {
      setError("User ID not found. Please log in again.");
      return;
    }

    const medicalReportData: MedicalReportCreate = {
      patient_id: parseInt(data.patientId),
      author_id: userId,
      notes: data.notes,
      consultation_time: data.consultationTime,
    };

    try {
      const reportResponse = await fetch('/api/v1/medical-reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(medicalReportData),
        credentials: 'include',
      });

      if (reportResponse.status === 401) {
        logout("Session expired");
        return;
      }

      if (!reportResponse.ok) {
        const errorData: AddMedicalReportError = await reportResponse.json();
        // @ts-ignore
        throw new Error(errorData.detail?.[0]?.msg || 'Failed to add medical report');
      }

      const newReport = await reportResponse.json();
      const newReportId = newReport.id;

      // Submit prescriptions if any
      for (const prescription of data.prescriptions || []) {
        if (prescription.medicine && prescription.dosage) {
          const prescriptionData: PrescriptionCreate = {
            patient_id: parseInt(data.patientId),
            report_id: newReportId,
            prescribed_by_id: userId,
            medicine: prescription.medicine,
            dosage: prescription.dosage,
            status: components['schemas']['PrescriptionStatus']['Pending'], // Default to Pending
          };
          const prescriptionResponse = await fetch('/api/v1/prescriptions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(prescriptionData),
            credentials: 'include',
          });

          if (!prescriptionResponse.ok) {
            const errorData: AddMedicalReportError = await prescriptionResponse.json();
            // @ts-ignore
            throw new Error(errorData.detail?.[0]?.msg || 'Failed to add one or more prescriptions');
          }
        }
      }

      setSuccess(`Medical report (ID: ${newReportId}) and associated prescriptions added successfully!`);
      reset({
        patientId: '',
        notes: '',
        consultationTime: new Date().toISOString().slice(0, 16),
        prescriptions: [{ medicine: '', dosage: '' }],
      });
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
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
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column' }}>
          
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="patientId" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Select Patient:</label>
            <select id="patientId" {...register('patientId')}
                    style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }}>
              <option value="">-- Select a Patient --</option>
              {availablePatients.map(p => <option key={p.id} value={p.id}>{p.name} (ID: {p.id})</option>)}
            </select>
            {errors.patientId && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.patientId.message}</p>}
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="notes" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Notes:</label>
            <textarea id="notes" {...register('notes')} rows={5}
                      style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }}></textarea>
            {errors.notes && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.notes.message}</p>}
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="consultationTime" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Consultation Time:</label>
            <input type="datetime-local" id="consultationTime" {...register('consultationTime')}
                   style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }} />
            {errors.consultationTime && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.consultationTime.message}</p>}
          </div>

          <h2 style={{ color: 'var(--text-primary)', marginTop: '20px', marginBottom: '15px' }}>Prescriptions (Optional)</h2>
          {fields.map((field, index) => (
            <div key={field.id} style={{ 
              border: '1px dashed var(--text-secondary)', 
              padding: '15px', 
              borderRadius: '4px', 
              marginBottom: '15px', 
              backgroundColor: 'var(--background-main)'
            }}>
              <div style={{ marginBottom: '10px' }}>
                <label htmlFor={`prescriptions.${index}.medicine`} style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Medicine:</label>
                <input type="text" id={`prescriptions.${index}.medicine`} {...register(`prescriptions.${index}.medicine` as const)}
                       style={{ width: '100%', padding: '8px', border: '1px solid var(--text-secondary)', borderRadius: '4px' }} />
                {errors.prescriptions?.[index]?.medicine && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.prescriptions[index]?.medicine?.message}</p>}
              </div>
              <div style={{ marginBottom: '10px' }}>
                <label htmlFor={`prescriptions.${index}.dosage`} style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Dosage:</label>
                <input type="text" id={`prescriptions.${index}.dosage`} {...register(`prescriptions.${index}.dosage` as const)}
                       style={{ width: '100%', padding: '8px', border: '1px solid var(--text-secondary)', borderRadius: '4px' }} />
                {errors.prescriptions?.[index]?.dosage && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.prescriptions[index]?.dosage?.message}</p>}
              </div>
              {fields.length > 1 && (
                <button type="button" onClick={() => remove(index)}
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
          <button type="button" onClick={() => append({ medicine: '', dosage: '' })}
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
            disabled={isSubmitting} 
            style={{ 
              backgroundColor: isSubmitting ? 'var(--action-accent)' : 'var(--action-primary)', 
              color: 'var(--text-primary)', 
              padding: '12px 20px', 
              border: 'none', 
              borderRadius: '4px', 
              cursor: isSubmitting ? 'not-allowed' : 'pointer', 
              fontSize: '16px' 
            }}>
            {isSubmitting ? 'Submitting...' : 'Submit Report & Prescriptions'}
          </button>
        </form>
      </div>
    </div>
  );
}

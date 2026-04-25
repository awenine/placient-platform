import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PatientCreateSchema } from '../types/schemas';
import type { PatientCreateData } from '../types/schemas';
import type { components } from '../types/api';

type PatientCreate = components['schemas']['PatientCreate'];
type PatientCreateError = components['schemas']['HTTPValidationError'];

export default function AddPatientPage() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const navigate = useNavigate();
  const { isAuthenticated, userRole, logout } = useAuth();
  
  const { register, handleSubmit, formState: { errors }, reset } = useForm<PatientCreateData>({
    resolver: zodResolver(PatientCreateSchema),
  });

  useEffect(() => {
    if (!isAuthenticated || userRole !== 'Doctor') {
      navigate('/login');
    }
  }, [isAuthenticated, userRole, navigate]);

  const onSubmit = async (data: PatientCreateData) => {
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    const patientData: PatientCreate = {
      ...data,
      // Any transformations needed between form data and API data can go here
    };

    try {
      const response = await fetch('/api/v1/patients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(patientData),
        credentials: 'include',
      });

      if (response.status === 401) {
        logout("Session expired");
        return;
      }

      if (!response.ok) {
        const errorData: PatientCreateError = await response.json();
        // @ts-ignore
        throw new Error(errorData.detail?.[0]?.msg || 'Failed to add patient');
      }

      const newPatient = await response.json();
      setSuccess(`Patient ${newPatient.name} added successfully!`);
      reset();
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      minHeight: '100vh', 
      backgroundColor: 'var(--background-page)' 
    }}>
      <div style={{ 
        backgroundColor: 'var(--background-main)', 
        padding: '40px', 
        borderRadius: '8px', 
        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)', 
        width: '100%', 
        maxWidth: '500px' 
      }}>
        <h1 style={{ 
          textAlign: 'center', 
          color: 'var(--text-primary)', 
          marginBottom: '30px' 
        }}>Add New Patient</h1>
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="name" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Name:</label>
            <input type="text" id="name" {...register('name')} 
                   style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }} />
            {errors.name && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.name.message}</p>}
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="dob" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Date of Birth:</label>
            <input type="date" id="dob" {...register('dob')}
                   style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }} />
            {errors.dob && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.dob.message}</p>}
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="gender" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Gender:</label>
            <select id="gender" {...register('gender')}
                    style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }}>
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
            {errors.gender && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.gender.message}</p>}
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="address" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Address:</label>
            <input type="text" id="address" {...register('address')}
                   style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }} />
            {errors.address && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.address.message}</p>}
          </div>
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="email" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Email:</label>
            <input type="email" id="email" {...register('email')}
                   style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }} />
            {errors.email && <p style={{ color: 'var(--action-destructive)', fontSize: '0.8rem', marginTop: '4px' }}>{errors.email.message}</p>}
          </div>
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
            {isLoading ? 'Adding Patient...' : 'Add Patient'}
          </button>
        </form>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface PatientForm {
  name: string;
  dob: string; // YYYY-MM-DD
  gender: string;
  address: string;
  email: string;
  doctor_id?: number; // Optional, for assigning a doctor
}

interface PatientCreateError {
  detail: string;
}

export default function AddPatientPage() {
  const [formData, setFormData] = useState<PatientForm>({
    name: '',
    dob: '',
    gender: '',
    address: '',
    email: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const navigate = useNavigate();
  const { isAuthenticated, userRole, logout } = useAuth();

  // Redirect if not authenticated or not a doctor
  if (!isAuthenticated || userRole !== 'Doctor') {
    navigate('/login');
    return null; // Prevent rendering the component
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value,
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/v1/patients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
        credentials: 'include', // Include cookies with the request
      });

      if (response.status === 401) {
        logout("Session expired");
        return;
      }

      if (!response.ok) {
        const errorData: PatientCreateError = await response.json();
        throw new Error(errorData.detail || 'Failed to add patient');
      }

      const newPatient = await response.json();
      setSuccess(`Patient ${newPatient.name} added successfully!`);
      setFormData({
        name: '',
        dob: '',
        gender: '',
        address: '',
        email: '',
      });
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
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="name" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Name:</label>
            <input type="text" id="name" value={formData.name} onChange={handleChange} required 
                   style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }} />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="dob" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Date of Birth:</label>
            <input type="date" id="dob" value={formData.dob} onChange={handleChange} required 
                   style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }} />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="gender" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Gender:</label>
            <select id="gender" value={formData.gender} onChange={handleChange} required
                    style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }}>
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="address" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Address:</label>
            <input type="text" id="address" value={formData.address} onChange={handleChange} required 
                   style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }} />
          </div>
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="email" style={{ display: 'block', marginBottom: '5px', color: 'var(--text-secondary)' }}>Email:</label>
            <input type="email" id="email" value={formData.email} onChange={handleChange} required 
                   style={{ width: '100%', padding: '10px', border: '1px solid var(--text-secondary)', borderRadius: '4px', boxSizing: 'border-box' }} />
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

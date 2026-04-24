import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface Patient {
  id: number;
  name: string;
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

interface PendingPrescriptionError {
  detail: string;
}

export default function PendingPrescriptionsPage() {
  const navigate = useNavigate();
  const { isAuthenticated, userRole, isLoadingAuth } = useAuth(); // Destructure isLoadingAuth
  const [pendingPrescriptions, setPendingPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoadingAuth) { // Wait for auth to load
      return;
    }
    if (!isAuthenticated || (userRole !== 'Doctor' && userRole !== 'Pharmacist' && userRole !== 'Admin')) {
      navigate('/login');
      return;
    }
    fetchPendingPrescriptions();
  }, [isAuthenticated, userRole, isLoadingAuth, navigate]);

  const fetchPendingPrescriptions = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/v1/prescriptions?status=Pending', { credentials: 'include' });
      if (!response.ok) {
        const errorData: PendingPrescriptionError = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch pending prescriptions');
      }
      const data = await response.json();
      setPendingPrescriptions(data.prescriptions); // Correctly extract from paginated response
    } catch (err: any) {
      console.error("Error fetching pending prescriptions:", err);
      setError(err.message || 'An unexpected error occurred while fetching pending prescriptions');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePrescription = async (prescriptionId: number, updateData: any) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/v1/prescriptions/${prescriptionId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
        credentials: 'include', // Include cookies with the request
      });

      if (!response.ok) {
        const errorData: PendingPrescriptionError = await response.json();
        throw new Error(errorData.detail || 'Failed to update prescription');
      }
      // Refresh the list after successful update
      fetchPendingPrescriptions();
    } catch (err: any) {
      console.error("Error updating prescription:", err);
      setError(err.message || 'An unexpected error occurred while updating prescription');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '20px' }}>Loading pending prescriptions...</div>;
  }

  if (error) {
    return <div style={{ textAlign: 'center', padding: '20px', color: 'red' }}>Error: {error}</div>;
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '20px',
      backgroundColor: '#f0f2f5',
      minHeight: '100vh'
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        padding: '30px',
        borderRadius: '8px',
        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
        width: '100%',
        maxWidth: '800px',
        marginBottom: '20px'
      }}>
        <h1 style={{ color: '#333', marginBottom: '20px', textAlign: 'center' }}>Pending Prescriptions</h1>

        {pendingPrescriptions.length > 0 ? (
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
            <thead>
              <tr style={{ backgroundColor: '#eee' }}>
                <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>ID</th>
                <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Patient ID</th>
                <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Medicine</th>
                <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Dosage</th>
                <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Status</th>
                <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingPrescriptions.map((prescription) => (
                <tr key={prescription.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '10px', border: '1px solid #ddd' }}>{prescription.id}</td>
                  <td style={{ padding: '10px', border: '1px solid #ddd' }}>{prescription.patient_id}</td>
                  <td style={{ padding: '10px', border: '1px solid #ddd' }}>{prescription.medicine}</td>
                  <td style={{ padding: '10px', border: '1px solid #ddd' }}>{prescription.dosage}</td>
                  <td style={{ padding: '10px', border: '1px solid #ddd' }}>{prescription.status}</td>
                  <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                    {userRole === 'Pharmacist' && prescription.status === 'Pending' && (
                      <button onClick={() => handleUpdatePrescription(prescription.id, { status: 'Dispensed' })}
                              style={{
                                backgroundColor: '#007bff',
                                color: 'white',
                                border: 'none',
                                padding: '5px 10px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '14px'
                              }}>
                        Dispense
                      </button>
                    )}
                    {userRole === 'Doctor' && prescription.status === 'Pending' && (
                      <button onClick={() => navigate(`/edit-prescription/${prescription.id}`)} // Placeholder for edit page
                              style={{
                                backgroundColor: '#ffc107',
                                color: '#333',
                                border: 'none',
                                padding: '5px 10px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '14px',
                                marginLeft: '5px'
                              }}>
                        Edit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p style={{ textAlign: 'center' }}>No pending prescriptions found.</p>
        )}
      </div>
    </div>
  );
}

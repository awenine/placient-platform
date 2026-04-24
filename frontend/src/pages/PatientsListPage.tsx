import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface Patient {
  id: number;
  name: string;
  dob: string;
  gender: string;
  address: string;
  email: string;
  created_at: string;
}

interface PatientListError {
  detail: string;
}

export default function PatientsListPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // State for the form inputs
  const [searchName, setSearchName] = useState<string>('');
  const [filterGender, setFilterGender] = useState<string>('');
  const [filterMinAge, setFilterMinAge] = useState<string>('');
  const [filterMaxAge, setFilterMaxAge] = useState<string>('');
  
  // State for the active filters, which will trigger the useEffect
  const [activeFilters, setActiveFilters] = useState({
    name: '',
    gender: '',
    minAge: '',
    maxAge: '',
  });
  
  const [offset, setOffset] = useState<number>(0);
  const [limit, setLimit] = useState<number>(10);
  const [totalCount, setTotalCount] = useState<number>(0);
  const navigate = useNavigate();
  const { isAuthenticated, userRole } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || (userRole !== 'Doctor' && userRole !== 'Admin')) {
      navigate('/login');
      return;
    }

    fetchPatients();
  }, [isAuthenticated, userRole, activeFilters, offset, limit]); // Depends on activeFilters

  const fetchPatients = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.append('offset', String(offset));
      params.append('limit', String(limit));
      if (activeFilters.name) params.append('name', activeFilters.name);
      if (activeFilters.gender) params.append('gender', activeFilters.gender);
      if (activeFilters.minAge) params.append('min_age', activeFilters.minAge);
      if (activeFilters.maxAge) params.append('max_age', activeFilters.maxAge);

      const response = await fetch(`/api/v1/patients?${params.toString()}`, { credentials: 'include' });

      if (!response.ok) {
        const errorData: PatientListError = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch patients');
      }

      const data = await response.json();
      setPatients(data.patients);
      setTotalCount(data.count); // Assuming backend returns {count: int, patients: []}
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOffset(0); // Reset offset on new search/filter
    setActiveFilters({ // Update activeFilters to trigger the fetch
      name: searchName,
      gender: filterGender,
      minAge: filterMinAge,
      maxAge: filterMaxAge,
    });
  };

  const handlePageChange = (newOffset: number) => {
    setOffset(newOffset);
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '20px' }}>Loading patients...</div>;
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
      <h1 style={{ color: '#333', marginBottom: '20px' }}>Patient List</h1>

      <form onSubmit={handleSearchSubmit} style={{
        backgroundColor: '#ffffff',
        padding: '20px',
        borderRadius: '8px',
        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
        width: '100%',
        maxWidth: '800px',
        marginBottom: '20px',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '15px'
      }}>
        <div>
          <label htmlFor="searchName" style={{ display: 'block', marginBottom: '5px', color: '#555' }}>Search by Name:</label>
          <input type="text" id="searchName" value={searchName} onChange={(e) => setSearchName(e.target.value)} 
                 style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }} />
        </div>
        <div>
          <label htmlFor="filterGender" style={{ display: 'block', marginBottom: '5px', color: '#555' }}>Filter by Gender:</label>
          <select id="filterGender" value={filterGender} onChange={(e) => setFilterGender(e.target.value)}
                  style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }}>
            <option value="">All</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div>
          <label htmlFor="filterMinAge" style={{ display: 'block', marginBottom: '5px', color: '#555' }}>Min Age:</label>
          <input type="number" id="filterMinAge" value={filterMinAge} onChange={(e) => setFilterMinAge(e.target.value)} 
                 style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }} />
        </div>
        <div>
          <label htmlFor="filterMaxAge" style={{ display: 'block', marginBottom: '5px', color: '#555' }}>Max Age:</label>
          <input type="number" id="filterMaxAge" value={filterMaxAge} onChange={(e) => setFilterMaxAge(e.target.value)} 
                 style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }} />
        </div>
        <div style={{ gridColumn: '1 / -1', textAlign: 'right' }}>
          <button type="submit" style={{
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            padding: '10px 15px',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '16px'
          }}>Apply Filters</button>
        </div>
      </form>

      <div style={{
        backgroundColor: '#ffffff',
        padding: '20px',
        borderRadius: '8px',
        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
        width: '100%',
        maxWidth: '800px'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
          <thead>
            <tr style={{ backgroundColor: '#eee' }}>
              <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>ID</th>
              <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Name</th>
              <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Email</th>
              <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Gender</th>
              <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {patients.length > 0 ? (patients.map((patient) => (
              <tr key={patient.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '10px', border: '1px solid #ddd' }}>{patient.id}</td>
                <td style={{ padding: '10px', border: '1px solid #ddd' }}>{patient.name}</td>
                <td style={{ padding: '10px', border: '1px solid #ddd' }}>{patient.email}</td>
                <td style={{ padding: '10px', border: '1px solid #ddd' }}>{patient.gender}</td>
                <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                  <button onClick={() => navigate(`/patients/${patient.id}`)} 
                          style={{
                            backgroundColor: '#007bff',
                            color: 'white',
                            border: 'none',
                            padding: '5px 10px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '14px'
                          }}>
                    View Details
                  </button>
                </td>
              </tr>
            ))) : (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '10px', border: '1px solid #ddd' }}>No patients found.</td>
              </tr>
            )}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button 
            onClick={() => handlePageChange(offset - limit)} 
            disabled={offset === 0 || loading}
            style={{
              backgroundColor: offset === 0 || loading ? '#ccc' : '#007bff',
              color: 'white',
              border: 'none',
              padding: '10px 15px',
              borderRadius: '4px',
              cursor: offset === 0 || loading ? 'not-allowed' : 'pointer',
              fontSize: '16px'
            }}>
            Previous
          </button>
          <span>Page {Math.floor(offset / limit) + 1} of {Math.ceil(totalCount / limit)}</span>
          <button 
            onClick={() => handlePageChange(offset + limit)} 
            disabled={offset + limit >= totalCount || loading}
            style={{
              backgroundColor: offset + limit >= totalCount || loading ? '#ccc' : '#007bff',
              color: 'white',
              border: 'none',
              padding: '10px 15px',
              borderRadius: '4px',
              cursor: offset + limit >= totalCount || loading ? 'not-allowed' : 'pointer',
              fontSize: '16px'
            }}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

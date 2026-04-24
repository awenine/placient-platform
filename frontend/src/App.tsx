import React from 'react';
import { useAuth } from './context/AuthContext';
import { Outlet, Link, useNavigate } from 'react-router-dom';

function App() {
  const { isAuthenticated, userRole, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div>
      <nav style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '10px 20px',
        backgroundColor: '#333',
        color: 'white'
      }}>
        <Link to="/" style={{ color: 'white', textDecoration: 'none' }}>Placient Platform</Link>
        <div>
          {isAuthenticated ? (
            <>
              <span style={{ marginRight: '10px' }}>Welcome, {userRole}</span>
              <button onClick={handleLogout} style={{
                backgroundColor: '#dc3545',
                color: 'white',
                border: 'none',
                padding: '8px 12px',
                borderRadius: '4px',
                cursor: 'pointer'
              }}>Logout</button>
            </>
          ) : (
            <Link to="/login" style={{ color: 'white', textDecoration: 'none' }}>Login</Link>
          )}
        </div>
      </nav>
      {/* This is where your routes will render. The actual routes are in main.tsx */}
      {/* For now, this App.tsx is just a wrapper for layout/nav. */}
      <Outlet /> 
    </div>
  );
}

export default App;

import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

const Sidebar = () => {
  const { userRole, userName, logout } = useAuth();

  const getNavLinks = () => {
    switch (userRole) {
      case 'Doctor':
        return [
          { to: '/patients', label: 'View Patients' },
          { to: '/add-patient', label: 'Add Patient' },
          { to: '/add-medical-report', label: 'Add Medical Report' },
          { to: '/pending-prescriptions', label: 'Pending Prescriptions' },
        ];
      case 'Pharmacist':
        return [{ to: '/pending-prescriptions', label: 'Pending Prescriptions' }];
      case 'Admin':
        return [
          { to: '/patients', label: 'View Patients' },
          { to: '/pending-prescriptions', label: 'Pending Prescriptions' },
          { to: '/users', label: 'Manage Users' },
        ];
      default:
        return [];
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>Placient</h2>
      </div>
      <nav className="sidebar-nav">
        {getNavLinks().map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <p>Welcome, {userName || userRole}</p>
        <button onClick={logout} className="logout-button">
          Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;

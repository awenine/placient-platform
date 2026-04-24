import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage'; // Import HomePage
import PatientsListPage from './pages/PatientsListPage';
import PatientDetailsPage from './pages/PatientDetailsPage';
import AddPatientPage from './pages/AddPatientPage';
import AddMedicalReportPage from './pages/AddMedicalReportPage';
import PendingPrescriptionsPage from './pages/PendingPrescriptionsPage';
import UsersListPage from './pages/UsersListPage';
import Sidebar from './components/Sidebar';
import './App.css';

function App() {
  const { isAuthenticated, userRole, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return <div style={{ textAlign: 'center', padding: '50px' }}>Loading...</div>;
  }

  const PrivateRoute = ({ children, requiredRole }: { children: JSX.Element; requiredRole: string | string[] }) => {
    if (!isAuthenticated) {
      return <Navigate to="/login" />;
    }
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (userRole && !roles.includes(userRole)) {
      return <Navigate to="/" />; // Redirect to home if role doesn't match
    }
    return children;
  };

  return (
    <div style={{ display: 'flex' }}>
      {isAuthenticated && <Sidebar />}
      <main style={{ flexGrow: 1, marginLeft: isAuthenticated ? '250px' : '0' }}>
        <Routes>
          <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <LoginPage />} />
          <Route
            path="/"
            element={
              <PrivateRoute requiredRole={['Doctor', 'Pharmacist', 'Admin']}>
                <HomePage />
              </PrivateRoute>
            }
          />
          <Route
            path="/patients"
            element={
              <PrivateRoute requiredRole={['Doctor', 'Admin']}>
                <PatientsListPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/patients/:id"
            element={
              <PrivateRoute requiredRole={['Doctor', 'Admin']}>
                <PatientDetailsPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/add-patient"
            element={
              <PrivateRoute requiredRole="Doctor">
                <AddPatientPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/add-medical-report"
            element={
              <PrivateRoute requiredRole="Doctor">
                <AddMedicalReportPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/pending-prescriptions"
            element={
              <PrivateRoute requiredRole={['Doctor', 'Pharmacist', 'Admin']}>
                <PendingPrescriptionsPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/users"
            element={
              <PrivateRoute requiredRole="Admin">
                <UsersListPage />
              </PrivateRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;

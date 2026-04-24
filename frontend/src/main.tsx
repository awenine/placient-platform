import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import LoginPage from './pages/LoginPage.tsx'
import PatientsListPage from './pages/PatientsListPage.tsx'
import PatientDetailsPage from './pages/PatientDetailsPage.tsx'
import AddPatientPage from './pages/AddPatientPage.tsx'
import AddMedicalReportPage from './pages/AddMedicalReportPage.tsx'
import PendingPrescriptionsPage from './pages/PendingPrescriptionsPage.tsx'
import { AuthProvider } from './context/AuthContext.tsx'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<App />}> {/* App as layout wrapper */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/patients" element={<PatientsListPage />} />
            <Route path="/patients/:id" element={<PatientDetailsPage />} />
            <Route path="/add-patient" element={<AddPatientPage />} />
            <Route path="/add-medical-report" element={<AddMedicalReportPage />} />
            <Route path="/pending-prescriptions" element={<PendingPrescriptionsPage />} />
            {/* Add a redirect for the root path or a default page later */}
            <Route path="*" element={<h1>Not Found</h1>} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)

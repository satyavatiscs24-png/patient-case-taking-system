import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/ProtectedRoute';

// Patient Pages
import { PatientAuthPage } from './pages/patient/PatientAuthPage';
import { LanguagePage } from './pages/patient/LanguagePage';
import { ConsentPage } from './pages/patient/ConsentPage';
import { PatientDashboard } from './pages/patient/PatientDashboard';
import { NewCasePage } from './pages/patient/NewCasePage';
import { AiCaseTakingPage } from './pages/patient/AiCaseTakingPage';
import { MedicalHistoryPage } from './pages/patient/MedicalHistoryPage';
import { DocumentsPage } from './pages/patient/DocumentsPage';
import { AyushAssessmentPage } from './pages/patient/AyushAssessmentPage';
import { ClinicalSummaryPage } from './pages/patient/ClinicalSummaryPage';
import { RecordsPage } from './pages/patient/RecordsPage';
import { PatientProfilePage } from './pages/patient/PatientProfilePage';

// Doctor Pages
import { DoctorLoginPage } from './pages/doctor/DoctorLoginPage';
import { DoctorDashboard } from './pages/doctor/DoctorDashboard';
import { DoctorPatientsPage } from './pages/doctor/DoctorPatientsPage';
import { DoctorPatientDetailPage } from './pages/doctor/DoctorPatientDetailPage';
import { DoctorReviewsQueuePage } from './pages/doctor/DoctorReviewsQueuePage';
import { DoctorReviewScreen } from './pages/doctor/DoctorReviewScreen';
import { DoctorAlertsPage } from './pages/doctor/DoctorAlertsPage';
import { DoctorClinicalRecordsPage } from './pages/doctor/DoctorClinicalRecordsPage';
import { DoctorProfilePage } from './pages/doctor/DoctorProfilePage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/patient/login" replace />} />

            {/* Patient Auth */}
            <Route path="/patient/login" element={<PatientAuthPage />} />
            <Route path="/patient/register" element={<PatientAuthPage />} />

            {/* Patient Protected Routes */}
            <Route
              path="/patient/language"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <LanguagePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/consent"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <ConsentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/dashboard"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <PatientDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/new-case"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <NewCasePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/case-taking"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <AiCaseTakingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/medical-history"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <MedicalHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/documents"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <DocumentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/ayush-assessment"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <AyushAssessmentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/clinical-summary"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <ClinicalSummaryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/records"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <RecordsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/profile"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <PatientProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Doctor Auth */}
            <Route path="/doctor/login" element={<DoctorLoginPage />} />

            {/* Doctor Protected Routes */}
            <Route
              path="/doctor/dashboard"
              element={
                <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                  <DoctorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/patients"
              element={
                <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                  <DoctorPatientsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/patients/:id"
              element={
                <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                  <DoctorPatientDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/reviews"
              element={
                <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                  <DoctorReviewsQueuePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/review/:id"
              element={
                <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                  <DoctorReviewScreen />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/alerts"
              element={
                <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                  <DoctorAlertsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/clinical-records"
              element={
                <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                  <DoctorClinicalRecordsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/profile"
              element={
                <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                  <DoctorProfilePage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/patient/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

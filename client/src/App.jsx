import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";

import EnterPage from "./pages/EnterPage";
import LandingPage from "./pages/LandingPage";
import AboutPage from "./pages/AboutPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import EmergencyReportsPage from "./pages/EmergencyReportsPage";
import ReportEmergencyPage from "./pages/ReportEmergencyPage";
import EmergencyDetailPage from "./pages/EmergencyDetailPage";
import SheltersPage from "./pages/SheltersPage";
import VolunteersPage from "./pages/VolunteersPage";
import LostFoundPage from "./pages/LostFoundPage";
import UserDashboardPage from "./pages/UserDashboardPage";
import ProfilePage from "./pages/ProfilePage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import UnauthorizedPage from "./pages/UnauthorizedPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<EnterPage />} />
          <Route element={<MainLayout />}>
            <Route path="/home" element={<LandingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/emergencies" element={<EmergencyReportsPage />} />
            <Route path="/emergencies/:id" element={<EmergencyDetailPage />} />
            <Route path="/shelters" element={<SheltersPage />} />
            <Route path="/volunteers" element={<VolunteersPage />} />
            <Route path="/lost-found" element={<LostFoundPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            <Route
              path="/report-emergency"
              element={
                <ProtectedRoute>
                  <ReportEmergencyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <UserDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

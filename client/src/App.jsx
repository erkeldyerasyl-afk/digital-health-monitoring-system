import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import OfflineBanner from "./components/OfflineBanner";
import SyncIndicator from "./components/SyncIndicator";
import { useAuth } from "./context/AuthContext";
import { useLanguage } from "./context/LanguageContext";
import AlertsPage from "./pages/AlertsPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/RegisterPage";
import SettingsPage from "./pages/SettingsPage";
import PatientDetailsPage from "./pages/PatientDetailsPage";
import AdminClinicianDashboard from "./pages/AdminClinicianDashboard";
import PatientDashboard from "./pages/PatientDashboard";
import NotFoundPage from "./pages/NotFoundPage";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  if (loading) return <div className="page">{t("common.loading")}</div>;
  return user ? children : <Navigate to="/login" replace />;
}

function RoleRoute({ children, allowedRoles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return allowedRoles.includes(user.role) ? children : <Navigate to="/dashboard" replace />;
}

function DashboardResolver() {
  const { user } = useAuth();
  if (user?.role === "admin") return <AdminClinicianDashboard dashboardType="admin" pageMode="dashboard" />;
  if (user?.role === "clinician") return <AdminClinicianDashboard dashboardType="clinician" pageMode="dashboard" />;
  return <PatientDashboard />;
}

function PatientsResolver() {
  const { user } = useAuth();
  if (user?.role === "admin") return <AdminClinicianDashboard dashboardType="admin" pageMode="patients" />;
  return <AdminClinicianDashboard dashboardType="clinician" pageMode="patients" />;
}

function App() {
  return (
    <div>
      <Navbar />
      <OfflineBanner />
      <SyncIndicator />
      <div className="layout">
        <Sidebar />
        <main className="content">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/dashboard" element={<ProtectedRoute><DashboardResolver /></ProtectedRoute>} />
            <Route
              path="/admin-dashboard"
              element={
                <ProtectedRoute>
                  <RoleRoute allowedRoles={["admin"]}>
                    <AdminClinicianDashboard dashboardType="admin" pageMode="dashboard" />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/patients"
              element={
                <ProtectedRoute>
                  <RoleRoute allowedRoles={["admin", "clinician"]}>
                    <PatientsResolver />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route path="/patients/:id" element={<ProtectedRoute><PatientDetailsPage /></ProtectedRoute>} />
            <Route path="/alerts" element={<ProtectedRoute><AlertsPage /></ProtectedRoute>} />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <RoleRoute allowedRoles={["admin"]}>
                    <AnalyticsPage />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <RoleRoute allowedRoles={["admin", "clinician", "patient"]}>
                    <SettingsPage />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;

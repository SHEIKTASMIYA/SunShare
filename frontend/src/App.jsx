import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppDataProvider } from './context/AppDataContext';
import { useAuth } from './hooks/useAuth';
import { ROLES, ROLE_HOME_ROUTES } from './utils/formatters';

import ProtectedRoute from './components/common/ProtectedRoute';
import ToastContainer from './components/common/ToastContainer';

import ProsumerLayout from './layouts/ProsumerLayout';
import MemberLayout from './layouts/MemberLayout';
import CoordinatorLayout from './layouts/CoordinatorLayout';

// Public & Auth Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Prosumer Pages
import ProsumerDashboard from './pages/prosumer/ProsumerDashboard';
import MyInstallations from './pages/prosumer/MyInstallations';
import AddInstallation from './pages/prosumer/AddInstallation';
import SubmitEnergyReading from './pages/prosumer/SubmitEnergyReading';
import EnergyOffers from './pages/prosumer/EnergyOffers';
import EnergyAnalytics from './pages/prosumer/EnergyAnalytics';

// Member Pages
import MemberDashboard from './pages/member/MemberDashboard';
import SubmitConsumption from './pages/member/SubmitConsumption';
import EnergyRequests from './pages/member/EnergyRequests';
import AvailableOffers from './pages/member/AvailableOffers';
import ConsumptionAnalytics from './pages/member/ConsumptionAnalytics';

// Coordinator Pages
import CoordinatorDashboard from './pages/coordinator/CoordinatorDashboard';
import CommunityManagement from './pages/coordinator/CommunityManagement';
import UserManagement from './pages/coordinator/UserManagement';
import InstallationManagement from './pages/coordinator/InstallationManagement';
import PendingReadings from './pages/coordinator/PendingReadings';
import ReadingReviewHistory from './pages/coordinator/ReadingReviewHistory';
import CoordinatorOffers from './pages/coordinator/CoordinatorOffers';
import CoordinatorRequests from './pages/coordinator/CoordinatorRequests';
import EnergyAllocations from './pages/coordinator/EnergyAllocations';
import CommunityAnalytics from './pages/coordinator/CommunityAnalytics';
import EnvironmentalAnalytics from './pages/coordinator/EnvironmentalAnalytics';
import ReportsPage from './pages/coordinator/ReportsPage';

// Shared Pages
import MyReadingsPage from './pages/common/MyReadingsPage';
import AiInsightsPage from './pages/common/AiInsightsPage';
import CommunityBoard from './pages/common/CommunityBoard';
import NotificationsPage from './pages/common/NotificationsPage';
import ProfilePage from './pages/common/ProfilePage';

function RootRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME_ROUTES[user.role] || '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppDataProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Prosumer Routes */}
            <Route
              path="/prosumer"
              element={
                <ProtectedRoute allowedRoles={[ROLES.PROSUMER]}>
                  <ProsumerLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<ProsumerDashboard />} />
              <Route path="installations" element={<MyInstallations />} />
              <Route path="installations/new" element={<AddInstallation />} />
              <Route path="submit-reading" element={<SubmitEnergyReading />} />
              <Route path="readings" element={<MyReadingsPage />} />
              <Route path="offers" element={<EnergyOffers />} />
              <Route path="requests" element={<EnergyRequests />} />
              <Route path="analytics" element={<EnergyAnalytics />} />
              <Route path="ai-insights" element={<AiInsightsPage />} />
              <Route path="community-board" element={<CommunityBoard />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Community Member Routes */}
            <Route
              path="/member"
              element={
                <ProtectedRoute allowedRoles={[ROLES.MEMBER]}>
                  <MemberLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<MemberDashboard />} />
              <Route path="submit-consumption" element={<SubmitConsumption />} />
              <Route path="readings" element={<MyReadingsPage />} />
              <Route path="requests" element={<EnergyRequests />} />
              <Route path="offers" element={<AvailableOffers />} />
              <Route path="analytics" element={<ConsumptionAnalytics />} />
              <Route path="ai-insights" element={<AiInsightsPage />} />
              <Route path="community-board" element={<CommunityBoard />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Cooperative Coordinator Routes */}
            <Route
              path="/coordinator"
              element={
                <ProtectedRoute allowedRoles={[ROLES.COORDINATOR]}>
                  <CoordinatorLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<CoordinatorDashboard />} />
              <Route path="communities" element={<CommunityManagement />} />
              <Route path="users" element={<UserManagement />} />
              <Route path="installations" element={<InstallationManagement />} />
              <Route path="pending-readings" element={<PendingReadings />} />
              <Route path="review-history" element={<ReadingReviewHistory />} />
              <Route path="offers" element={<CoordinatorOffers />} />
              <Route path="requests" element={<CoordinatorRequests />} />
              <Route path="allocations" element={<EnergyAllocations />} />
              <Route path="analytics" element={<CommunityAnalytics />} />
              <Route path="ai-insights" element={<AiInsightsPage />} />
              <Route path="moderation" element={<CommunityBoard moderationMode />} />
              <Route path="environmental" element={<EnvironmentalAnalytics />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
          <ToastContainer />
        </BrowserRouter>
      </AppDataProvider>
    </AuthProvider>
  );
}

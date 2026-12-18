import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../components/dashboard/Sidebar';
import TopNavbar from '../components/dashboard/TopNavbar';
import ConfirmationDialog from '../components/common/ConfirmationDialog';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { useAppData } from '../hooks/useAppData';

export default function DashboardLayout({
  navItems,
  profileRoute,
  notificationsRoute,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const { user, logout } = useAuth();
  const { dataLoading, apiError, refreshData } = useAppData();
  const location = useLocation();
  const navigate = useNavigate();

  const activeNav = navItems.find((item) =>
    item.exact
      ? location.pathname === item.path
      : location.pathname.startsWith(item.path)
  );
  const pageTitle = activeNav?.label || 'SunShare Dashboard';

  const handleConfirmLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <Sidebar
        navItems={navItems}
        role={user?.role}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={() => setLogoutConfirmOpen(true)}
      />

      <div className="main-wrapper">
        <TopNavbar
          pageTitle={pageTitle}
          onOpenMenu={() => setSidebarOpen(true)}
          profileRoute={profileRoute}
          notificationsRoute={notificationsRoute}
        />

        <main className="page-content">
          {apiError && (
            <div className="alert-banner alert-danger mb-3" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <span>{apiError}</span>
              <button type="button" className="btn btn-outline btn-sm" onClick={refreshData}>
                Retry Sync
              </button>
            </div>
          )}
          {dataLoading ? (
            <LoadingSpinner label="Syncing live data from SunShare server..." />
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      <ConfirmationDialog
        isOpen={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Sign out of SunShare?"
        message="You will be returned to the login page. Your SunShare records remain stored in the backend database."
        confirmLabel="Logout"
        confirmVariant="danger"
      />
    </div>
  );
}

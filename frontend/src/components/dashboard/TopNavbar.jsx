import { Menu, Leaf } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import NotificationDropdown from '../common/NotificationDropdown';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { getInitials, ROLE_LABELS } from '../../utils/formatters';

export default function TopNavbar({ pageTitle, onOpenMenu, profileRoute, notificationsRoute }) {
  const { user } = useAuth();
  const { communities, getUserCommunityId } = useAppData();
  const navigate = useNavigate();

  const activeCommunityId = getUserCommunityId(user?.userId);
  const activeCommunity = communities.find((c) => c.communityId === activeCommunityId);

  return (
    <header className="top-navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="navbar-breadcrumb">
          <span className="navbar-page-name">{pageTitle}</span>
          <span className="navbar-context">
            {activeCommunity?.communityName || 'SunShare Community'} • {ROLE_LABELS[user?.role] || user?.role}
          </span>
        </div>
      </div>

      <div className="navbar-right">
        <div className="navbar-env-pill" title="Community renewable exchange network">
          <Leaf size={14} />
          <span>{activeCommunity?.city || 'Clean Grid'}</span>
        </div>

        <NotificationDropdown notificationsRoute={notificationsRoute} />

        <button
          type="button"
          className="navbar-user-btn"
          onClick={() => navigate(profileRoute)}
          title="View profile"
        >
          <div className="user-avatar">{getInitials(user?.fullName)}</div>
          <div className="navbar-user-meta">
            <div className="navbar-user-name">{user?.fullName}</div>
            <div className="navbar-user-role">{ROLE_LABELS[user?.role] || user?.role}</div>
          </div>
        </button>
      </div>
    </header>
  );
}

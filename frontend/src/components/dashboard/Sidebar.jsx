import { NavLink } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { ROLE_LABELS } from '../../utils/formatters';

export default function Sidebar({
  navItems,
  role,
  isOpen,
  onClose,
  onLogout,
}) {
  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <BrandLogo size="sm" />
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-role-pill">
          <div>
            <div className="sidebar-role-label">{ROLE_LABELS[role] || role}</div>
            <div className="sidebar-role-sub">SunShare Workspace</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Sidebar Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.exact}
                onClick={onClose}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <span className="sidebar-link-main">
                  <Icon size={18} strokeWidth={2} />
                  <span className="sidebar-link-label">{item.label}</span>
                </span>
                {item.badge > 0 && <span className="sidebar-badge">{item.badge}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-link sidebar-logout"
            onClick={onLogout}
          >
            <span className="sidebar-link-main">
              <LogOut size={18} />
              <span>Logout</span>
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}

import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { formatDateTime } from '../../utils/formatters';

export default function NotificationDropdown({ notificationsRoute }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAppData();

  const userNotifications = notifications.filter(
    (n) => n.userId === Number(user?.userId)
  );
  const unreadCount = userNotifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className="notif-wrapper" ref={containerRef}>
      <button
        type="button"
        className="notif-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && <span className="notif-count">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-dropdown-header">
            <span className="font-semibold" style={{ fontSize: '0.9rem' }}>
              Notifications ({unreadCount} unread)
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => markAllNotificationsRead(user?.userId)}
              >
                <CheckCheck size={14} />
                Mark all read
              </button>
            )}
          </div>

          <div className="notif-dropdown-list">
            {userNotifications.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--color-text-muted)' }}>
                No notifications yet.
              </div>
            ) : (
              userNotifications.slice(0, 5).map((item) => (
                <div
                  key={item.notificationId}
                  className={`notif-item ${!item.isRead ? 'unread' : ''}`}
                  onClick={() => markNotificationRead(item.notificationId)}
                >
                  <span
                    className="notif-dot"
                    style={{ opacity: item.isRead ? 0 : 1 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{item.title}</div>
                    <div
                      style={{
                        fontSize: '0.79rem',
                        color: 'var(--color-text-secondary)',
                        marginTop: 2,
                      }}
                    >
                      {item.message}
                    </div>
                    <div
                      style={{
                        fontSize: '0.72rem',
                        color: 'var(--color-text-light)',
                        marginTop: 4,
                      }}
                    >
                      {formatDateTime(item.createdAt)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {notificationsRoute && (
            <div
              style={{
                padding: '10px 16px',
                borderTop: '1px solid var(--color-border)',
                textAlign: 'center',
                background: 'var(--color-bg)',
              }}
            >
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ width: '100%', color: 'var(--color-primary)' }}
                onClick={() => {
                  setOpen(false);
                  navigate(notificationsRoute);
                }}
              >
                View all notifications
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

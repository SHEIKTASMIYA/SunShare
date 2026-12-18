import { useState } from 'react';
import { Bell, CheckCheck, CheckCircle2, AlertCircle, Sparkles, FileText } from 'lucide-react';
import FilterDropdown from '../../components/common/FilterDropdown';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { formatDateTime } from '../../utils/formatters';

function getIconForType(notificationType = '') {
  const t = notificationType.toUpperCase();
  if (t.includes('APPROVED') || t.includes('PUBLISHED')) {
    return { Icon: CheckCircle2, color: '#166534', bg: '#dcfce7' };
  }
  if (t.includes('REJECTED') || t.includes('PENDING')) {
    return { Icon: AlertCircle, color: '#dc2626', bg: '#fee2e2' };
  }
  if (t.includes('ALLOCATION') || t.includes('OFFER')) {
    return { Icon: Sparkles, color: '#a16207', bg: '#fef9c3' };
  }
  return { Icon: FileText, color: '#0284c7', bg: '#e0f2fe' };
}

export default function NotificationsPage() {
  const { user } = useAuth();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAppData();
  const [filter, setFilter] = useState('');

  const userNotifications = notifications
    .filter((n) => n.userId === Number(user?.userId))
    .filter((n) => {
      if (filter === 'Unread') return !n.isRead;
      if (filter === 'Read') return n.isRead;
      return true;
    });

  const unreadCount = notifications.filter(
    (n) => n.userId === Number(user?.userId) && !n.isRead
  ).length;

  return (
    <div className="section-stack" style={{ maxWidth: 920 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Notification Center</h1>
          <p className="page-subtitle">
            User-scoped alerts for reading reviews, energy allocations, and community posts ({unreadCount} unread).
          </p>
        </div>
        <div className="page-actions">
          <FilterDropdown
            value={filter}
            onChange={setFilter}
            options={['Unread', 'Read']}
            allLabel="All Notifications"
          />
          {unreadCount > 0 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => markAllNotificationsRead(user?.userId)}
            >
              <CheckCheck size={16} /> Mark all as read
            </button>
          )}
        </div>
      </div>

      {userNotifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications in this view"
          description="You are all caught up! New updates will appear here automatically."
        />
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {userNotifications.map((item) => {
            const { Icon, color, bg } = getIconForType(item.notificationType);
            return (
              <div
                key={item.notificationId}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 14,
                  padding: '16px 20px',
                  borderBottom: '1px solid var(--color-border)',
                  background: item.isRead ? 'var(--color-surface)' : '#f0fdf4',
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: bg,
                    color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={19} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="font-semibold" style={{ fontSize: '0.94rem' }}>
                      {item.title}
                    </span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>
                  <p style={{ marginTop: 4, color: 'var(--color-text-secondary)', fontSize: '0.86rem' }}>
                    {item.message}
                  </p>
                </div>

                {!item.isRead && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => markNotificationRead(item.notificationId)}
                  >
                    Mark as read
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

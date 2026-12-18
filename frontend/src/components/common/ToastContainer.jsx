import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { useAppData } from '../../hooks/useAppData';

export default function ToastContainer() {
  const { toasts, dismissToast } = useAppData();

  if (!toasts.length) return null;

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast-item ${
            toast.type === 'error' ? 'toast-error' : toast.type === 'warning' ? 'toast-warning' : ''
          }`}
        >
          {toast.type === 'error' || toast.type === 'warning' ? (
            <AlertTriangle size={18} style={{ color: toast.type === 'error' ? '#dc2626' : '#d97706', flexShrink: 0, marginTop: 1 }} />
          ) : (
            <CheckCircle2 size={18} style={{ color: '#166534', flexShrink: 0, marginTop: 1 }} />
          )}
          <span style={{ flex: 1, lineHeight: 1.4 }}>{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--color-text-muted)',
              padding: 2,
            }}
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

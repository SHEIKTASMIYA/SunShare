import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px',
        gap: 10,
        color: 'var(--color-text-muted)',
      }}
    >
      <Loader2 size={28} style={{ animation: 'spin 1s linear infinite', color: 'var(--color-primary)' }} />
      <span style={{ fontSize: '0.88rem', fontWeight: 500 }}>{label}</span>
    </div>
  );
}

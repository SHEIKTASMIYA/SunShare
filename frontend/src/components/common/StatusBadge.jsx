const STATUS_VARIANT_MAP = {
  approved: 'badge-success',
  active: 'badge-success',
  published: 'badge-success',
  available: 'badge-success',
  confirmed: 'badge-success',
  completed: 'badge-success',
  allocated: 'badge-success',
  interested: 'badge-success',
  pending: 'badge-warning',
  reserved: 'badge-warning',
  rejected: 'badge-danger',
  inactive: 'badge-danger',
  cancelled: 'badge-danger',
  withdrawn: 'badge-danger',
  closed: 'badge-neutral',
};

export default function StatusBadge({ status, variant }) {
  const key = String(status || '').toLowerCase();
  const badgeClass = variant || STATUS_VARIANT_MAP[key] || 'badge-neutral';

  return (
    <span className={`status-badge ${badgeClass}`}>
      <span className="status-badge-dot" />
      {status}
    </span>
  );
}

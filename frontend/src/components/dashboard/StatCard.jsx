export default function StatCard({
  label,
  value,
  icon: Icon,
  color = 'green',
  trend,
  trendDirection = 'up',
  subtitle,
}) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <div>
          <div className="stat-label">{label}</div>
          <div className="stat-value mt-2">{value}</div>
        </div>
        {Icon && (
          <div className={`stat-icon-box stat-icon-${color}`}>
            <Icon size={20} strokeWidth={2.1} />
          </div>
        )}
      </div>

      {(trend || subtitle) && (
        <div className="stat-footer">
          {trend && (
            <span className={trendDirection === 'down' ? 'stat-trend-down' : 'stat-trend-up'}>
              {trend}
            </span>
          )}
          {subtitle && <span>{subtitle}</span>}
        </div>
      )}
    </div>
  );
}

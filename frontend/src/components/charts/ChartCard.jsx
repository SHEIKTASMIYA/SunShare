export default function ChartCard({ title, subtitle, action, children, height = 280 }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">{title}</h3>
          {subtitle && <p className="card-subtitle">{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
      <div style={{ width: '100%', height }}>{children}</div>
    </div>
  );
}

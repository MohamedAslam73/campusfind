export default function StatCard({ label, value, icon: Icon, variant = 'blue', hint }) {
  return (
    <div className={`stat-card stat-${variant}`}>
      <div className="stat-icon-wrap">
        <Icon size={22} />
      </div>
      <div className="stat-content">
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {hint && <p className="stat-hint">{hint}</p>}
      </div>
    </div>
  );
}

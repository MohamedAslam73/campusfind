import { Link } from 'react-router-dom';

export default function StatCard({ label, value, icon: Icon, variant = 'blue', hint, to }) {
  const content = (
    <>
      <div className="stat-icon-wrap">
        <Icon size={22} />
      </div>
      <div className="stat-content">
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {hint && <p className="stat-hint">{hint}</p>}
      </div>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={`stat-card stat-${variant} stat-card-link`}>
        {content}
      </Link>
    );
  }

  return <div className={`stat-card stat-${variant}`}>{content}</div>;
}

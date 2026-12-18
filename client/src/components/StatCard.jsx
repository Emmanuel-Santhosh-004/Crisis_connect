export default function StatCard({ label, value, sub, icon: Icon }) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span>{label}</span>
        {Icon && <Icon size={17} color="#287c75" />}
      </div>
      <div className="stat-value">{value ?? 0}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

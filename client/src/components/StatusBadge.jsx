export function SeverityBadge({ severity }) {
  const key = (severity || "medium").toLowerCase();
  return <span className={`badge badge-${key}`}>{severity || "Medium"}</span>;
}

export function StatusBadge({ status }) {
  const key = (status || "pending").toLowerCase().replace(/\s+/g, "-");
  return <span className={`badge badge-${key}`}>{status || "Pending"}</span>;
}

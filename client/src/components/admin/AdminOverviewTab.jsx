import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PackageSearch,
  ShieldCheck,
  UserCheck,
  Users
} from "lucide-react";
import StatCard from "../StatCard";
import { formatDateTime } from "../../utils/constants";

function BarChartCard({ title, items, color = "#287c75" }) {
  const max = Math.max(...items.map((i) => i.count), 1);
  return (
    <div className="card">
      <h3 style={{ fontSize: "17px", marginBottom: 14 }}>{title}</h3>
      {items.length === 0 ? (
        <p style={{ fontSize: 13, color: "var(--text-muted)", margin: 0 }}>No records yet.</p>
      ) : (
        items.map((item) => (
          <div key={item._id || "unknown"} className="chart-row">
            <div className="chart-row-head">
              <span>{item._id || "Unspecified"}</span>
              <span>{item.count}</span>
            </div>
            <div className="chart-track">
              <div
                className="chart-fill"
                style={{ width: `${Math.round((item.count / max) * 100)}%`, background: color }}
              />
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default function AdminOverviewTab({ overview, onNavigateTab }) {
  if (!overview) return <div className="card">Loading overview metrics...</div>;

  const { stats, charts, recentActivities } = overview;

  return (
    <div style={{ display: "grid", gap: 24 }}>
      {/* 8 Requested Metric Cards */}
      <div className="grid-4">
        <StatCard label="Registered Users" value={stats.totalUsers} icon={Users} />
        <StatCard label="Total Emergency Reports" value={stats.totalReports} icon={AlertTriangle} />
        <StatCard label="Pending Reports" value={stats.pendingReports} sub="Awaiting verification" icon={Clock} />
        <StatCard
          label="Verified Emergencies"
          value={stats.verifiedReports}
          sub={`${stats.inProgressReports} in progress`}
          icon={ShieldCheck}
        />
        <StatCard label="Resolved Emergencies" value={stats.resolvedReports} icon={CheckCircle2} />
        <StatCard
          label="Total Volunteers"
          value={stats.totalVolunteers}
          sub={`${stats.approvedVolunteers} approved`}
          icon={UserCheck}
        />
        <StatCard label="Pending Applications" value={stats.pendingVolunteers} icon={Clock} />
        <StatCard
          label="Lost & Found Notices"
          value={stats.totalLostFound}
          sub={`${stats.recoveredLostFound} recovered`}
          icon={PackageSearch}
        />
      </div>

      {/* Charts */}
      <div className="grid-3">
        <BarChartCard title="Emergencies by Category" items={charts.reportsByCategory || []} color="#142b45" />
        <BarChartCard title="Emergencies by Severity" items={charts.reportsBySeverity || []} color="#bd3434" />
        <BarChartCard title="Volunteers by Wing" items={charts.volunteersByCategory || []} color="#287c75" />
      </div>

      {/* Recent Admin Activity */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3 style={{ fontSize: "18px", margin: 0 }}>
            <Activity size={17} style={{ verticalAlign: "middle", marginRight: 6 }} />
            Recent Administrative Actions
          </h3>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigateTab("activity")}>
            Full Activity Log
          </button>
        </div>

        {!recentActivities || recentActivities.length === 0 ? (
          <p style={{ fontSize: 14, color: "var(--text-muted)", margin: 0 }}>No administrative actions recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Description</th>
                  <th>Administrator</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {recentActivities.map((act) => (
                  <tr key={act._id}>
                    <td>
                      <span className="badge badge-navy">{act.action}</span>
                    </td>
                    <td>{act.description}</td>
                    <td>{act.admin?.name || act.admin?.email || "Admin"}</td>
                    <td>{formatDateTime(act.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

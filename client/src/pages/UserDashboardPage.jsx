import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  MapPin,
  PackageSearch,
  PlusCircle,
  UserCheck
} from "lucide-react";
import { userApi } from "../services/api";
import StatCard from "../components/StatCard";
import { SeverityBadge, StatusBadge } from "../components/StatusBadge";
import { formatDate, roleLabel } from "../utils/constants";

export default function UserDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    userApi
      .getDashboard()
      .then(setData)
      .catch((err) => setError(err.response?.data?.message || "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="container page-section">
        <div className="card">Loading your dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container page-section">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  const { user, volunteer, assignedEmergencies, recentReports, myReports, recentLostFound, activitySummary } = data;

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">USER DASHBOARD</p>
          <h1>Welcome back, {user.name}</h1>
          <p>
            Signed in as <strong>{roleLabel(user.role)}</strong> • {user.email}
            {user.location ? ` • ${user.location}` : ""}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="btn btn-red" to="/report-emergency">
            <PlusCircle size={16} /> Quick Emergency Report
          </Link>
          <Link className="btn btn-teal" to="/volunteers">
            Volunteer Portal
          </Link>
          <Link className="btn btn-outline" to="/profile">
            Edit Profile
          </Link>
        </div>
      </div>

      {/* Activity Summary Cards */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        <StatCard
          label="My Emergency Reports"
          value={activitySummary.myReportsTotal}
          sub={`${activitySummary.myResolvedReports} resolved`}
          icon={AlertTriangle}
        />
        <StatCard
          label="Volunteer Status"
          value={activitySummary.volunteerStatus}
          sub={volunteer ? volunteer.category : "Not registered yet"}
          icon={UserCheck}
        />
        <StatCard
          label="My Lost & Found Posts"
          value={activitySummary.myLostFoundCount}
          sub={`${activitySummary.openLostFoundNotices} open in community`}
          icon={PackageSearch}
        />
        <StatCard
          label="Active Community Alerts"
          value={activitySummary.activeCommunityEmergencies}
          sub={`${activitySummary.activeVolunteers} approved volunteers`}
          icon={ClipboardList}
        />
      </div>

      <div className="grid-2" style={{ marginBottom: 28 }}>
        {/* Volunteer Status & Profile Card */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2 style={{ fontSize: "19px", margin: 0 }}>Volunteer Registration Status</h2>
            {volunteer ? <StatusBadge status={volunteer.applicationStatus} /> : <span className="badge badge-navy">Citizen</span>}
          </div>

          {volunteer ? (
            <div style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: 1.7 }}>
              <p style={{ margin: "0 0 6px" }}>
                <strong>Wing:</strong> {volunteer.category} • <strong>Organization:</strong> {volunteer.organization}
              </p>
              <p style={{ margin: "0 0 6px" }}>
                <strong>Location:</strong> {volunteer.location} • <strong>Availability:</strong> {volunteer.availability}
              </p>
              {assignedEmergencies?.length > 0 && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border-light)" }}>
                  <strong style={{ color: "var(--navy)" }}>Assigned Response Tasks ({assignedEmergencies.length}):</strong>
                  <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                    {assignedEmergencies.map((task) => (
                      <li key={task._id}>
                        <Link to={`/emergencies/${task._id}`} style={{ color: "var(--teal)", fontWeight: 600 }}>
                          {task.title}
                        </Link>{" "}
                        ({task.status})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div style={{ marginTop: 14 }}>
                <Link className="btn btn-outline btn-sm" to="/volunteers">
                  Manage Volunteer Details
                </Link>
              </div>
            </div>
          ) : (
            <div>
              <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: 1.65 }}>
                You have not submitted a volunteer application yet. Join NCC, NSS, Scouts &amp; Guides, JRC, or
                General Social Volunteers to support local emergencies.
              </p>
              <Link className="btn btn-teal btn-sm" to="/volunteers">
                Apply to Become a Volunteer
              </Link>
            </div>
          )}
        </div>

        {/* Profile Summary Card */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2 style={{ fontSize: "19px", margin: 0 }}>Profile Information</h2>
            <Link className="btn btn-outline btn-sm" to="/profile">
              Edit Info
            </Link>
          </div>
          <div style={{ display: "grid", gap: 8, fontSize: "14px" }}>
            <div>
              <strong>Full Name:</strong> {user.name}
            </div>
            <div>
              <strong>Email:</strong> {user.email}
            </div>
            <div>
              <strong>Phone:</strong> {user.phone || "Not added"}
            </div>
            <div>
              <strong>Location:</strong> {user.location || "Not added"}
            </div>
            <div>
              <strong>Role:</strong> {roleLabel(user.role)}
            </div>
            <div>
              <strong>Member Since:</strong> {formatDate(user.createdAt)}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Emergency Reports */}
      <div className="card" style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
          <h2 style={{ fontSize: "20px", margin: 0 }}>Recent Community Emergency Reports</h2>
          <Link className="btn btn-outline btn-sm" to="/emergencies">
            Browse &amp; Filter All
          </Link>
        </div>

        {recentReports.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>No emergency reports submitted yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Reported</th>
                </tr>
              </thead>
              <tbody>
                {recentReports.map((rep) => (
                  <tr key={rep._id}>
                    <td>
                      <Link to={`/emergencies/${rep._id}`} style={{ fontWeight: 700, color: "var(--navy)" }}>
                        {rep.title}
                      </Link>
                    </td>
                    <td>{rep.category}</td>
                    <td>
                      <MapPin size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                      {rep.location}
                    </td>
                    <td>
                      <SeverityBadge severity={rep.severity} />
                    </td>
                    <td>
                      <StatusBadge status={rep.status} />
                    </td>
                    <td>{formatDate(rep.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* My Submitted Reports & Recent Lost & Found */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2 style={{ fontSize: "19px", margin: 0 }}>My Submitted Reports</h2>
            <Link className="btn btn-red btn-sm" to="/report-emergency">
              + New Report
            </Link>
          </div>
          {myReports.length === 0 ? (
            <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>You have not reported any emergencies yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {myReports.map((rep) => (
                <Link
                  key={rep._id}
                  to={`/emergencies/${rep._id}`}
                  style={{
                    padding: 12,
                    border: "1px solid var(--border-light)",
                    borderRadius: "var(--radius)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--navy)" }}>{rep.title}</div>
                    <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                      {rep.category} • {rep.location}
                    </div>
                  </div>
                  <StatusBadge status={rep.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2 style={{ fontSize: "19px", margin: 0 }}>Recent Lost &amp; Found Notices</h2>
            <Link className="btn btn-outline btn-sm" to="/lost-found">
              Open Module
            </Link>
          </div>
          {recentLostFound.length === 0 ? (
            <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>No lost &amp; found notices posted yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {recentLostFound.map((item) => (
                <Link
                  key={item._id}
                  to="/lost-found"
                  style={{
                    padding: 12,
                    border: "1px solid var(--border-light)",
                    borderRadius: "var(--radius)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--navy)" }}>
                      [{item.type}] {item.title}
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                      {item.category} • {item.location}
                    </div>
                  </div>
                  <StatusBadge status={item.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

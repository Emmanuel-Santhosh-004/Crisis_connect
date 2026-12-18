import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, Save } from "lucide-react";
import { authApi, userApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { SeverityBadge, StatusBadge } from "../components/StatusBadge";
import { formatDate, isValidPhone10, roleLabel, sanitizePhoneInput } from "../utils/constants";

export default function ProfilePage() {
  const { refreshUser } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "", location: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });
  const [pwMessage, setPwMessage] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  async function handlePasswordChange(e) {
    e.preventDefault();
    setPwMessage("");
    setPwError("");
    setPwSaving(true);
    try {
      await authApi.changePassword(pwForm);
      setPwMessage("Password updated successfully.");
      setPwForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      setPwError(err.response?.data?.message || "Failed to update password");
    } finally {
      setPwSaving(false);
    }
  }

  useEffect(() => {
    userApi
      .getProfile()
      .then((data) => {
        setProfileData(data);
        setForm({
          name: data.user.name || "",
          phone: data.user.phone || "",
          location: data.user.location || ""
        });
      })
      .catch((err) => setError(err.response?.data?.message || "Failed to load profile"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    if (form.phone && !isValidPhone10(form.phone)) {
      setError("Phone number must contain exactly 10 digits (numbers 0-9 only).");
      return;
    }
    setSaving(true);
    try {
      const res = await userApi.updateProfile(form);
      setProfileData((prev) => ({ ...prev, user: res.user }));
      await refreshUser();
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="container page-section">
        <div className="card">Loading profile...</div>
      </div>
    );
  }

  const { user, volunteer, reports, lostFound, activitySummary } = profileData;

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">MY ACCOUNT</p>
          <h1>Profile &amp; Activity</h1>
          <p>Update your personal contact details and inspect your Crisis Connect activity.</p>
        </div>
        <Link className="btn btn-outline" to="/dashboard">
          Back to Dashboard
        </Link>
      </div>

      <div className="grid-2" style={{ marginBottom: 28 }}>
        <div className="card">
          <h2 style={{ fontSize: "20px", marginBottom: 14 }}>Edit Profile Details</h2>
          {message && <div className="alert alert-success">{message}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSave} className="form-grid" style={{ gridTemplateColumns: "1fr" }}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                className="form-control"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address (read-only)</label>
              <input type="email" className="form-control" value={user.email} disabled />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number (10 digits only)</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="[0-9]{10}"
                className="form-control"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: sanitizePhoneInput(e.target.value) })}
                placeholder="9876543210"
              />
            </div>

            <div className="form-group">
              <label className="form-label">City / Locality</label>
              <input
                type="text"
                className="form-control"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-navy" disabled={saving}>
              <Save size={16} /> {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ fontSize: "20px", marginBottom: 14 }}>Account &amp; Volunteer Summary</h2>
          <div style={{ display: "grid", gap: 10, fontSize: "14px", marginBottom: 20 }}>
            <div>
              <strong>Account Role:</strong> {roleLabel(user.role)}
            </div>
            <div>
              <strong>Account Status:</strong> <StatusBadge status={user.status} />
            </div>
            <div>
              <strong>Emergency Reports Submitted:</strong> {activitySummary.totalReports} (
              {activitySummary.resolvedReports} resolved)
            </div>
            <div>
              <strong>Lost &amp; Found Notices Posted:</strong> {activitySummary.totalLostFound} (
              {activitySummary.recoveredLostFound} recovered)
            </div>
            <div>
              <strong>Volunteer Status:</strong>{" "}
              <StatusBadge status={volunteer ? volunteer.applicationStatus : "Pending"} />{" "}
              {!volunteer && <span style={{ color: "var(--text-light)", fontSize: 12 }}>(Not Applied)</span>}
            </div>
          </div>

          {volunteer && (
            <div style={{ padding: 14, background: "var(--bg)", borderRadius: "var(--radius)", border: "1px solid var(--border-light)" }}>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Volunteer Profile ({volunteer.category})</div>
              <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                {volunteer.organization} • {volunteer.location}
              </div>
              <div style={{ marginTop: 10 }}>
                <Link className="btn btn-outline btn-sm" to="/volunteers">
                  Edit Volunteer Application
                </Link>
              </div>
            </div>
          )}

          <div style={{ marginTop: 20, paddingTop: 18, borderTop: "1px solid var(--border-light)" }}>
            <h3 style={{ fontSize: 16, marginBottom: 10 }}>
              <KeyRound size={15} style={{ verticalAlign: "middle", marginRight: 6 }} />
              Change Password
            </h3>
            {pwMessage && <div className="alert alert-success">{pwMessage}</div>}
            {pwError && <div className="alert alert-error">{pwError}</div>}
            <form onSubmit={handlePasswordChange} className="form-grid" style={{ gridTemplateColumns: "1fr", gap: 10 }}>
              <input
                type="password"
                className="form-control"
                placeholder="Current password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                required
              />
              <input
                type="password"
                className="form-control"
                placeholder="New password (min 6 characters)"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                required
                minLength={6}
              />
              <button type="submit" className="btn btn-outline btn-sm" disabled={pwSaving}>
                {pwSaving ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: "20px", marginBottom: 14 }}>My Submitted Emergency Reports ({reports.length})</h2>
        {reports.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>No reports submitted yet.</p>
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
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r._id}>
                    <td>
                      <Link to={`/emergencies/${r._id}`} style={{ fontWeight: 700, color: "var(--navy)" }}>
                        {r.title}
                      </Link>
                    </td>
                    <td>{r.category}</td>
                    <td>{r.location}</td>
                    <td>
                      <SeverityBadge severity={r.severity} />
                    </td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td>{formatDate(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h2 style={{ fontSize: "20px", marginBottom: 14 }}>My Lost &amp; Found Notices ({lostFound.length})</h2>
        {lostFound.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>No notices posted yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Posted</th>
                </tr>
              </thead>
              <tbody>
                {lostFound.map((item) => (
                  <tr key={item._id}>
                    <td style={{ fontWeight: 700 }}>{item.title}</td>
                    <td>{item.type}</td>
                    <td>{item.category}</td>
                    <td>{item.location}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>{formatDate(item.createdAt)}</td>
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

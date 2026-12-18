import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, Edit3, ExternalLink, MapPin, Phone, Send, Trash2, Users } from "lucide-react";
import { getAssetUrl, publicApi, reportsApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { SeverityBadge, StatusBadge } from "../components/StatusBadge";
import MapView from "../components/MapView";
import {
  EMERGENCY_CATEGORIES,
  EMERGENCY_SEVERITIES,
  formatDateTime,
  isValidPhone10,
  sanitizePhoneInput
} from "../utils/constants";

export default function EmergencyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin } = useAuth();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.message || "");
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [updateNote, setUpdateNote] = useState("");
  const [updateStatus, setUpdateStatus] = useState("");
  const [postingUpdate, setPostingUpdate] = useState(false);

  const loadReport = useCallback(() => {
    reportsApi
      .getById(id)
      .then((data) => {
        setReport(data.report);
        setUpdateStatus(data.report.status);
        setEditForm({
          title: data.report.title,
          category: data.report.category,
          severity: data.report.severity,
          location: data.report.location,
          contactInfo: data.report.contactHidden ? "" : data.report.contactInfo,
          description: data.report.description
        });
      })
      .catch((err) => setError(err.response?.data?.message || "Failed to load report details"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadReport();
    const es = new EventSource(publicApi.eventsUrl);
    es.addEventListener("report:updated", (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (data.id === id) loadReport();
      } catch {
        loadReport();
      }
    });
    return () => es.close();
  }, [id, loadReport]);

  async function handlePostFieldUpdate(e) {
    e.preventDefault();
    setError("");
    setPostingUpdate(true);
    try {
      const fd = new FormData();
      fd.append("note", updateNote);
      if (updateStatus) fd.append("status", updateStatus);
      const data = await reportsApi.addFieldUpdate(id, fd);
      setReport(data.report);
      setUpdateNote("");
      setNotice("Field response update posted.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not post field update");
    } finally {
      setPostingUpdate(false);
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setError("");
    if (!isValidPhone10(editForm.contactInfo)) {
      setError("Contact phone number must be exactly 10 digits.");
      return;
    }
    try {
      const fd = new FormData();
      Object.entries(editForm).forEach(([k, v]) => fd.append(k, v));
      const data = await reportsApi.update(id, fd);
      setReport(data.report);
      setEditing(false);
      setNotice("Report updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not update report");
    }
  }

  async function handleDelete() {
    if (!window.confirm("Are you sure you want to delete this emergency report?")) return;
    try {
      await reportsApi.remove(id);
      navigate("/emergencies");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete report");
    }
  }

  if (loading) {
    return (
      <div className="container page-section">
        <div className="card">Loading emergency report...</div>
      </div>
    );
  }

  if (error && !report) {
    return (
      <div className="container page-section">
        <div className="alert alert-error">{error}</div>
        <Link className="btn btn-outline" to="/emergencies">
          Back to Emergency Reports
        </Link>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <div style={{ marginBottom: 18 }}>
        <Link className="btn btn-outline btn-sm" to="/emergencies">
          <ArrowLeft size={15} /> Back to Emergency Reports
        </Link>
      </div>

      {notice && <div className="alert alert-success">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14, marginBottom: 16 }}>
          <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
              <SeverityBadge severity={report.severity} />
              <StatusBadge status={report.status} />
              <span className="badge badge-navy">{report.category}</span>
            </div>
            <h1 style={{ fontSize: "28px", marginBottom: 6 }}>{report.title}</h1>
            <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>
              Reported by <strong>{report.reportedBy?.name || "Community Member"}</strong>
            </p>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            {report.canEdit && (
              <>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(!editing)}>
                  <Edit3 size={15} /> {editing ? "Cancel Edit" : "Edit Report"}
                </button>
                <button type="button" className="btn btn-danger-outline btn-sm" onClick={handleDelete}>
                  <Trash2 size={15} /> Delete
                </button>
              </>
            )}
            {isAdmin && (
              <Link className="btn btn-navy btn-sm" to="/admin">
                Manage in Admin Panel
              </Link>
            )}
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleSaveEdit} className="form-grid" style={{ marginTop: 18 }}>
            <div className="form-group full">
              <label className="form-label">Title</label>
              <input
                type="text"
                className="form-control"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-control"
                value={editForm.category}
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
              >
                {EMERGENCY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Severity</label>
              <select
                className="form-control"
                value={editForm.severity}
                onChange={(e) => setEditForm({ ...editForm, severity: e.target.value })}
              >
                {EMERGENCY_SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input
                type="text"
                className="form-control"
                value={editForm.location}
                onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Contact Phone Number (10 digits)</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="[0-9]{10}"
                className="form-control"
                value={editForm.contactInfo}
                onChange={(e) => setEditForm({ ...editForm, contactInfo: sanitizePhoneInput(e.target.value) })}
                required
              />
            </div>
            <div className="form-group full">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                required
              />
            </div>
            <div className="form-group full">
              <button type="submit" className="btn btn-teal">
                Save Changes
              </button>
            </div>
          </form>
        ) : (
          <>
            {report.image && (
              <img
                src={getAssetUrl(report.image)}
                alt={report.title}
                style={{
                  width: "100%",
                  maxHeight: 380,
                  objectFit: "cover",
                  borderRadius: "var(--radius)",
                  marginBottom: 20,
                  border: "1px solid var(--border-light)"
                }}
              />
            )}

            <div className="grid-3" style={{ marginBottom: 20, background: "var(--bg)", padding: 16, borderRadius: "var(--radius)" }}>
              <div>
                <div style={{ fontSize: 12, color: "var(--text-light)", fontWeight: 700 }}>LOCATION</div>
                <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>
                  <MapPin size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  {report.location}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: "var(--text-light)", fontWeight: 700 }}>INCIDENT DATE &amp; TIME</div>
                <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>
                  <Calendar size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  {formatDateTime(report.incidentDate || report.createdAt)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: "var(--text-light)", fontWeight: 700 }}>CONTACT INFORMATION</div>
                <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>
                  <Phone size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  {report.contactHidden ? (
                    <Link to="/login" style={{ color: "var(--teal)" }}>
                      Sign in to view full contact ({report.contactInfo})
                    </Link>
                  ) : (
                    report.contactInfo
                  )}
                </div>
              </div>
            </div>

            <h3 style={{ fontSize: "17px", marginBottom: 8 }}>Incident Description</h3>
            <p style={{ fontSize: "15px", lineHeight: 1.75, color: "var(--text)", whiteSpace: "pre-line" }}>
              {report.description}
            </p>

            {report.adminNotes && (
              <div className="alert alert-info" style={{ marginTop: 18 }}>
                <strong>Administrator Coordination Note:</strong> {report.adminNotes}
              </div>
            )}
          </>
        )}
      </div>

      {/* Assigned Volunteers */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: "19px", marginBottom: 12 }}>
          <Users size={18} style={{ verticalAlign: "middle", marginRight: 8 }} />
          Assigned Response Volunteers ({report.assignedVolunteers?.length || 0})
        </h2>
        {!report.assignedVolunteers || report.assignedVolunteers.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "14px", margin: 0 }}>
            No volunteers have been assigned to this incident yet.
          </p>
        ) : (
          <div className="grid-3">
            {report.assignedVolunteers.map((vol) => (
              <div
                key={vol._id}
                style={{
                  padding: 14,
                  border: "1px solid var(--border-light)",
                  borderRadius: "var(--radius)",
                  background: "var(--bg)"
                }}
              >
                <div style={{ fontWeight: 700, color: "var(--navy)" }}>{vol.fullName}</div>
                <div style={{ fontSize: 12, color: "var(--teal)", fontWeight: 700, marginTop: 2 }}>{vol.category}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                  {vol.organization} • {vol.location}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Geolocation Map */}
      {report.coordinates?.lat != null && report.coordinates?.lng != null && (
        <div className="card" style={{ marginBottom: 24, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
            <h2 style={{ fontSize: "18px", margin: 0 }}>
              <MapPin size={17} style={{ verticalAlign: "middle", marginRight: 6 }} />
              Incident Coordinates ({report.coordinates.lat}, {report.coordinates.lng})
            </h2>
            <a
              href={`https://www.google.com/maps?q=${report.coordinates.lat},${report.coordinates.lng}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline btn-sm"
            >
              <ExternalLink size={14} /> Track on Google Maps
            </a>
          </div>
          <MapView
            height={260}
            markers={[
              {
                id: report._id,
                lat: report.coordinates.lat,
                lng: report.coordinates.lng,
                title: report.title,
                subtitle: report.location,
                badge: `${report.severity} • ${report.status}`,
                color: report.severity === "Critical" || report.severity === "High" ? "#bd3434" : "#287c75"
              }
            ]}
          />
        </div>
      )}

      {/* Field Response Timeline */}
      <div className="card">
        <h2 style={{ fontSize: "19px", marginBottom: 14 }}>
          <Clock size={18} style={{ verticalAlign: "middle", marginRight: 8 }} />
          Field Response &amp; Status Timeline ({report.timeline?.length || 0})
        </h2>

        {report.canPostUpdate && (
          <form onSubmit={handlePostFieldUpdate} className="form-grid" style={{ marginBottom: 20, padding: 16, background: "var(--bg)", borderRadius: 8 }}>
            <div className="form-group full">
              <label className="form-label">Post Field Update / Check-In</label>
              <textarea
                className="form-control"
                style={{ minHeight: 74 }}
                value={updateNote}
                onChange={(e) => setUpdateNote(e.target.value)}
                placeholder="Share field progress, resources delivered, or arrival status..."
                required
              />
            </div>
            {(isAdmin || report.isAssignedVolunteer) && (
              <div className="form-group">
                <label className="form-label">Update Status</label>
                <select
                  className="form-control"
                  value={updateStatus}
                  onChange={(e) => setUpdateStatus(e.target.value)}
                >
                  {isAdmin ? (
                    <>
                      <option value="Pending">Pending</option>
                      <option value="Verified">Verified</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Rejected">Rejected</option>
                    </>
                  ) : (
                    <>
                      <option value={report.status}>{report.status} (Keep current)</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </>
                  )}
                </select>
              </div>
            )}
            <div className="form-group" style={{ justifyContent: "flex-end" }}>
              <button type="submit" className="btn btn-teal" disabled={postingUpdate}>
                <Send size={15} /> {postingUpdate ? "Posting..." : "Post Field Update"}
              </button>
            </div>
          </form>
        )}

        {!report.timeline || report.timeline.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: 14, margin: 0 }}>No timeline entries yet.</p>
        ) : (
          <div className="timeline-list">
            {[...report.timeline].reverse().map((entry, idx) => (
              <div key={entry._id || idx} className="timeline-entry">
                <div className="timeline-entry-head">
                  <strong>{entry.authorName}</strong>
                  <span className="badge badge-navy">{entry.statusSnapshot}</span>
                  <span style={{ fontSize: 12, color: "var(--text-light)", marginLeft: "auto" }}>
                    {formatDateTime(entry.createdAt)}
                  </span>
                </div>
                <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--text)" }}>{entry.note}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

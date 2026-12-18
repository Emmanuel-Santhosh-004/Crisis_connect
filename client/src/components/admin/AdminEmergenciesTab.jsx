import { useCallback, useEffect, useState } from "react";
import { Check, Edit3, PlusCircle, Search, Trash2, UserPlus, X } from "lucide-react";
import { adminApi } from "../../services/api";
import { SeverityBadge, StatusBadge } from "../StatusBadge";
import {
  EMERGENCY_CATEGORIES,
  EMERGENCY_SEVERITIES,
  EMERGENCY_STATUSES,
  formatDateTime,
  sanitizePhoneInput
} from "../../utils/constants";

export default function AdminEmergenciesTab({ onChanged }) {
  const [reports, setReports] = useState([]);
  const [approvedVolunteers, setApprovedVolunteers] = useState([]);
  const [filters, setFilters] = useState({ q: "", category: "All", severity: "All", status: "All" });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Modals
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: "",
    category: "Flood",
    severity: "High",
    status: "Verified",
    location: "",
    contactInfo: "",
    description: "",
    adminNotes: ""
  });
  const [editingReport, setEditingReport] = useState(null);
  const [assignModalReport, setAssignModalReport] = useState(null);
  const [selectedVolIds, setSelectedVolIds] = useState([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [repData, volData] = await Promise.all([
        adminApi.getReports(filters),
        adminApi.getVolunteers({ status: "Approved" })
      ]);
      setReports(repData.reports || []);
      setApprovedVolunteers(volData.volunteers || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load emergency reports");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const fd = new FormData();
      Object.entries(createForm).forEach(([k, v]) => fd.append(k, v));
      await adminApi.createReport(fd);
      setShowCreate(false);
      setCreateForm({
        title: "",
        category: "Flood",
        severity: "High",
        status: "Verified",
        location: "",
        contactInfo: "",
        description: "",
        adminNotes: ""
      });
      setNotice("Emergency report created.");
      await loadAll();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create report");
    }
  }

  async function handleQuickStatus(id, status) {
    setError("");
    setNotice("");
    try {
      await adminApi.updateReportStatus(id, { status });
      setNotice(`Report marked as ${status}.`);
      await loadAll();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update report status");
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await adminApi.updateReport(editingReport._id, {
        title: editingReport.title,
        category: editingReport.category,
        severity: editingReport.severity,
        status: editingReport.status,
        location: editingReport.location,
        contactInfo: editingReport.contactInfo,
        description: editingReport.description,
        adminNotes: editingReport.adminNotes || ""
      });
      setEditingReport(null);
      setNotice("Emergency report updated.");
      await loadAll();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save report changes");
    }
  }

  async function handleAssignSave() {
    setError("");
    setNotice("");
    try {
      await adminApi.assignVolunteers(assignModalReport._id, selectedVolIds);
      setAssignModalReport(null);
      setNotice("Volunteers assigned to emergency.");
      await loadAll();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to assign volunteers");
    }
  }

  async function handleDelete(rep) {
    if (!window.confirm(`Delete emergency report "${rep.title}"?`)) return;
    setError("");
    setNotice("");
    try {
      await adminApi.deleteReport(rep._id);
      setNotice("Emergency report deleted.");
      await loadAll();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete report");
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {notice && <div className="alert alert-success">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h2 style={{ fontSize: "20px", margin: 0 }}>Emergency Reports Coordination</h2>
        <button type="button" className="btn btn-red btn-sm" onClick={() => setShowCreate(true)}>
          <PlusCircle size={15} /> Create Emergency Report
        </button>
      </div>

      <div className="filter-bar" style={{ marginBottom: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: "1.4", minWidth: 200 }}>
          <Search size={16} color="#6b7c8c" />
          <input
            type="text"
            className="form-control"
            placeholder="Search reports..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>
        <select
          className="form-control"
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
        >
          <option value="All">All Categories</option>
          {EMERGENCY_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          className="form-control"
          value={filters.severity}
          onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
        >
          <option value="All">All Severities</option>
          {EMERGENCY_SEVERITIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          className="form-control"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="All">All Statuses</option>
          {EMERGENCY_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="card">Loading emergency reports...</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Incident</th>
                <th>Category &amp; Location</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Volunteers</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((rep) => (
                <tr key={rep._id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{rep.title}</div>
                    <div style={{ fontSize: 12, color: "var(--text-light)" }}>
                      {rep.reportedBy?.name || "Citizen"} • {formatDateTime(rep.createdAt)}
                    </div>
                  </td>
                  <td>
                    <div>{rep.category}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{rep.location}</div>
                  </td>
                  <td>
                    <SeverityBadge severity={rep.severity} />
                  </td>
                  <td>
                    <StatusBadge status={rep.status} />
                  </td>
                  <td>{rep.assignedVolunteers?.length || 0} assigned</td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {rep.status === "Pending" && (
                        <>
                          <button
                            type="button"
                            className="btn btn-teal btn-sm"
                            onClick={() => handleQuickStatus(rep._id, "Verified")}
                          >
                            <Check size={14} /> Verify
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => handleQuickStatus(rep._id, "Rejected")}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setAssignModalReport(rep);
                          setSelectedVolIds((rep.assignedVolunteers || []).map((v) => v._id));
                        }}
                      >
                        <UserPlus size={14} /> Assign
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingReport({ ...rep })}>
                        <Edit3 size={14} /> Edit
                      </button>
                      <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(rep)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Report Modal */}
      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create Emergency Report</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowCreate(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="form-grid">
              <div className="form-group full">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-control"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-control"
                  value={createForm.category}
                  onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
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
                  value={createForm.severity}
                  onChange={(e) => setCreateForm({ ...createForm, severity: e.target.value })}
                >
                  {EMERGENCY_SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-control"
                  value={createForm.status}
                  onChange={(e) => setCreateForm({ ...createForm, status: e.target.value })}
                >
                  {EMERGENCY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Location *</label>
                <input
                  type="text"
                  className="form-control"
                  value={createForm.location}
                  onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })}
                  required
                />
              </div>
              <div className="form-group full">
                <label className="form-label">Contact Phone (10 digits) *</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  className="form-control"
                  value={createForm.contactInfo}
                  onChange={(e) => setCreateForm({ ...createForm, contactInfo: sanitizePhoneInput(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group full">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-control"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  required
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-red">
                  Publish Emergency Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Report Modal */}
      {editingReport && (
        <div className="modal-backdrop" onClick={() => setEditingReport(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Emergency Report</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingReport(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="form-grid">
              <div className="form-group full">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingReport.title}
                  onChange={(e) => setEditingReport({ ...editingReport, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-control"
                  value={editingReport.category}
                  onChange={(e) => setEditingReport({ ...editingReport, category: e.target.value })}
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
                  value={editingReport.severity}
                  onChange={(e) => setEditingReport({ ...editingReport, severity: e.target.value })}
                >
                  {EMERGENCY_SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-control"
                  value={editingReport.status}
                  onChange={(e) => setEditingReport({ ...editingReport, status: e.target.value })}
                >
                  {EMERGENCY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Location *</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingReport.location}
                  onChange={(e) => setEditingReport({ ...editingReport, location: e.target.value })}
                  required
                />
              </div>
              <div className="form-group full">
                <label className="form-label">Contact Phone (10 digits) *</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  className="form-control"
                  value={editingReport.contactInfo}
                  onChange={(e) => setEditingReport({ ...editingReport, contactInfo: sanitizePhoneInput(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group full">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-control"
                  value={editingReport.description}
                  onChange={(e) => setEditingReport({ ...editingReport, description: e.target.value })}
                  required
                />
              </div>
              <div className="form-group full">
                <label className="form-label">Admin Notes</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingReport.adminNotes || ""}
                  onChange={(e) => setEditingReport({ ...editingReport, adminNotes: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-navy">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Volunteers Modal */}
      {assignModalReport && (
        <div className="modal-backdrop" onClick={() => setAssignModalReport(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Assign Volunteers: {assignModalReport.title}</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setAssignModalReport(null)}>
                <X size={16} />
              </button>
            </div>
            {approvedVolunteers.length === 0 ? (
              <p style={{ fontSize: 14, color: "var(--text-muted)" }}>
                No approved volunteers available yet. Approve volunteer applications in the Volunteers tab first.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 8, marginBottom: 18 }}>
                {approvedVolunteers.map((v) => {
                  const checked = selectedVolIds.includes(v._id);
                  return (
                    <label
                      key={v._id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: 10,
                        border: "1px solid var(--border-light)",
                        borderRadius: "var(--radius)",
                        cursor: "pointer"
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setSelectedVolIds((prev) =>
                            checked ? prev.filter((id) => id !== v._id) : [...prev, v._id]
                          );
                        }}
                      />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{v.fullName}</div>
                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {v.category} • {v.organization} • {v.location}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
            <button type="button" className="btn btn-teal" onClick={handleAssignSave}>
              Save Volunteer Assignment
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

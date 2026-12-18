import { useCallback, useEffect, useState } from "react";
import { Check, Edit3, Search, Trash2, X } from "lucide-react";
import { adminApi } from "../../services/api";
import { StatusBadge } from "../StatusBadge";
import { VOLUNTEER_CATEGORIES, VOLUNTEER_STATUSES, sanitizePhoneInput } from "../../utils/constants";

export default function AdminVolunteersTab({ onChanged }) {
  const [volunteers, setVolunteers] = useState([]);
  const [filters, setFilters] = useState({ q: "", category: "All", status: "All" });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [editingVol, setEditingVol] = useState(null);

  const loadVolunteers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getVolunteers(filters);
      setVolunteers(data.volunteers || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load volunteers");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadVolunteers();
  }, [loadVolunteers]);

  async function handleStatus(id, applicationStatus) {
    setError("");
    setNotice("");
    try {
      await adminApi.updateVolunteerStatus(id, applicationStatus);
      setNotice(`Volunteer application ${applicationStatus.toLowerCase()}.`);
      await loadVolunteers();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update volunteer status");
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await adminApi.updateVolunteer(editingVol._id, {
        ...editingVol,
        skills: editingVol.skillsText
      });
      setEditingVol(null);
      setNotice("Volunteer record updated.");
      await loadVolunteers();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update volunteer");
    }
  }

  async function handleDelete(v) {
    if (!window.confirm(`Remove volunteer registration for ${v.fullName}?`)) return;
    setError("");
    setNotice("");
    try {
      await adminApi.deleteVolunteer(v._id);
      setNotice("Volunteer removed.");
      await loadVolunteers();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to remove volunteer");
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {notice && <div className="alert alert-success">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="filter-bar" style={{ marginBottom: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: "1.4", minWidth: 200 }}>
          <Search size={16} color="#6b7c8c" />
          <input
            type="text"
            className="form-control"
            placeholder="Search volunteers, organization, location..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>
        <select
          className="form-control"
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
        >
          <option value="All">All Volunteer Wings</option>
          {VOLUNTEER_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          className="form-control"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="All">All Statuses</option>
          {VOLUNTEER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="card">Loading volunteers...</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Volunteer</th>
                <th>Category &amp; Organization</th>
                <th>Location &amp; Availability</th>
                <th>Status</th>
                <th>Assigned Tasks</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {volunteers.map((v) => (
                <tr key={v._id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{v.fullName}</div>
                    <div style={{ fontSize: 12, color: "var(--text-light)" }}>
                      {v.email} • {v.phone}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-navy">{v.category}</span>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>{v.organization}</div>
                  </td>
                  <td>
                    <div>{v.location}</div>
                    <div style={{ fontSize: 12, color: "var(--text-light)" }}>{v.availability}</div>
                  </td>
                  <td>
                    <StatusBadge status={v.applicationStatus} />
                  </td>
                  <td>{v.assignedEmergenciesCount || 0}</td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {v.applicationStatus !== "Approved" && (
                        <button
                          type="button"
                          className="btn btn-teal btn-sm"
                          onClick={() => handleStatus(v._id, "Approved")}
                        >
                          <Check size={14} /> Approve
                        </button>
                      )}
                      {v.applicationStatus !== "Rejected" && (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => handleStatus(v._id, "Rejected")}
                        >
                          Reject
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() =>
                          setEditingVol({
                            ...v,
                            skillsText: Array.isArray(v.skills) ? v.skills.join(", ") : ""
                          })
                        }
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(v)}>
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

      {editingVol && (
        <div className="modal-backdrop" onClick={() => setEditingVol(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Volunteer Details</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingVol(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="form-grid">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingVol.fullName}
                  onChange={(e) => setEditingVol({ ...editingVol, fullName: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone (10 digits)</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  className="form-control"
                  value={editingVol.phone}
                  onChange={(e) => setEditingVol({ ...editingVol, phone: sanitizePhoneInput(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-control"
                  value={editingVol.category}
                  onChange={(e) => setEditingVol({ ...editingVol, category: e.target.value })}
                >
                  {VOLUNTEER_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-control"
                  value={editingVol.applicationStatus}
                  onChange={(e) => setEditingVol({ ...editingVol, applicationStatus: e.target.value })}
                >
                  {VOLUNTEER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group full">
                <label className="form-label">Organization</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingVol.organization}
                  onChange={(e) => setEditingVol({ ...editingVol, organization: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingVol.location}
                  onChange={(e) => setEditingVol({ ...editingVol, location: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Availability</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingVol.availability}
                  onChange={(e) => setEditingVol({ ...editingVol, availability: e.target.value })}
                  required
                />
              </div>
              <div className="form-group full">
                <label className="form-label">Skills</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingVol.skillsText}
                  onChange={(e) => setEditingVol({ ...editingVol, skillsText: e.target.value })}
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-navy">
                  Save Volunteer Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

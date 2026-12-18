import { useCallback, useEffect, useState } from "react";
import { Eye, Search, Trash2, UserCog, X } from "lucide-react";
import { adminApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { StatusBadge } from "../StatusBadge";
import { USER_ROLES, formatDate, roleLabel, sanitizePhoneInput } from "../../utils/constants";

export default function AdminUsersTab({ onChanged }) {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ q: "", role: "All", status: "All" });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [detailData, setDetailData] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getUsers(filters);
      setUsers(data.users || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function viewDetails(id) {
    setError("");
    try {
      const data = await adminApi.getUserById(id);
      setDetailData(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load user details");
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await adminApi.updateUser(editingUser._id, {
        name: editingUser.name,
        email: editingUser.email,
        phone: editingUser.phone,
        location: editingUser.location,
        role: editingUser.role,
        status: editingUser.status
      });
      setEditingUser(null);
      setNotice("User updated successfully.");
      await loadUsers();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update user");
    }
  }

  async function handleToggleStatus(target) {
    const nextStatus = target.status === "active" ? "suspended" : "active";
    setError("");
    setNotice("");
    try {
      await adminApi.updateUser(target._id, { status: nextStatus });
      setNotice(`Account ${nextStatus === "suspended" ? "suspended" : "activated"}.`);
      await loadUsers();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update account status");
    }
  }

  async function handleDelete(target) {
    if (!window.confirm(`Permanently delete user ${target.name} (${target.email})?`)) return;
    setError("");
    setNotice("");
    try {
      await adminApi.deleteUser(target._id);
      setNotice("User deleted successfully.");
      await loadUsers();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete user");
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
            placeholder="Search users by name or email..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>
        <select
          className="form-control"
          value={filters.role}
          onChange={(e) => setFilters({ ...filters, role: e.target.value })}
        >
          <option value="All">All Roles</option>
          {USER_ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <select
          className="form-control"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="All">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {loading ? (
        <div className="card">Loading users...</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u._id === currentUser?.id;
                return (
                  <tr key={u._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{u.name}</div>
                      <div style={{ fontSize: 12, color: "var(--text-light)" }}>{u.phone || u.location || "—"}</div>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className="badge badge-navy">{roleLabel(u.role)}</span>
                    </td>
                    <td>
                      <StatusBadge status={u.status} />
                    </td>
                    <td>{formatDate(u.createdAt)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => viewDetails(u._id)}>
                          <Eye size={14} /> View
                        </button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingUser({ ...u })}>
                          <UserCog size={14} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={isSelf}
                          onClick={() => handleToggleStatus(u)}
                        >
                          {u.status === "active" ? "Suspend" : "Activate"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          disabled={isSelf}
                          onClick={() => handleDelete(u)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* User Details Modal */}
      {detailData && (
        <div className="modal-backdrop" onClick={() => setDetailData(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>User Details: {detailData.user.name}</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setDetailData(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ fontSize: 14, display: "grid", gap: 6, marginBottom: 16 }}>
              <div>
                <strong>Email:</strong> {detailData.user.email}
              </div>
              <div>
                <strong>Phone:</strong> {detailData.user.phone || "—"}
              </div>
              <div>
                <strong>Location:</strong> {detailData.user.location || "—"}
              </div>
              <div>
                <strong>Role:</strong> {roleLabel(detailData.user.role)} • <StatusBadge status={detailData.user.status} />
              </div>
              <div>
                <strong>Reports Submitted:</strong> {detailData.reports.length} •{" "}
                <strong>Lost &amp; Found Posts:</strong> {detailData.lostFound.length}
              </div>
              {detailData.volunteer && (
                <div>
                  <strong>Volunteer Record:</strong> {detailData.volunteer.category} (
                  {detailData.volunteer.applicationStatus})
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="modal-backdrop" onClick={() => setEditingUser(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit User Account</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingUser(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="form-grid">
              <div className="form-group full">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group full">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-control"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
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
                  value={editingUser.phone || ""}
                  onChange={(e) => setEditingUser({ ...editingUser, phone: sanitizePhoneInput(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingUser.location || ""}
                  onChange={(e) => setEditingUser({ ...editingUser, location: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select
                  className="form-control"
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                >
                  {USER_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-control"
                  value={editingUser.status}
                  onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value })}
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-navy">
                  Save User Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

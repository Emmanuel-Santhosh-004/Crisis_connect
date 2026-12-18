import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Edit3, PlusCircle, Search, Trash2, X } from "lucide-react";
import { adminApi } from "../../services/api";
import { StatusBadge } from "../StatusBadge";
import {
  LOST_FOUND_CATEGORIES,
  LOST_FOUND_STATUSES,
  LOST_FOUND_TYPES,
  formatDate,
  sanitizePhoneInput
} from "../../utils/constants";

export default function AdminLostFoundTab({ onChanged }) {
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState({ q: "", type: "All", category: "All", status: "All" });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: "",
    type: "Found",
    category: "Documents",
    location: "",
    contact: "",
    description: "",
    status: "Active"
  });
  const [editingItem, setEditingItem] = useState(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getLostFound(filters);
      setItems(data.items || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load Lost & Found notices");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const fd = new FormData();
      Object.entries(createForm).forEach(([k, v]) => fd.append(k, v));
      await adminApi.createLostFound(fd);
      setShowCreate(false);
      setCreateForm({
        title: "",
        type: "Found",
        category: "Documents",
        location: "",
        contact: "",
        description: "",
        status: "Active"
      });
      setNotice("Lost & Found notice created.");
      await loadItems();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create notice");
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await adminApi.updateLostFound(editingItem._id, {
        title: editingItem.title,
        type: editingItem.type,
        category: editingItem.category,
        location: editingItem.location,
        contact: editingItem.contact,
        description: editingItem.description,
        status: editingItem.status
      });
      setEditingItem(null);
      setNotice("Notice updated.");
      await loadItems();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update notice");
    }
  }

  async function handleMarkRecovered(item) {
    try {
      await adminApi.updateLostFound(item._id, { status: "Recovered" });
      setNotice("Item marked as recovered.");
      await loadItems();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to mark recovered");
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete notice "${item.title}"?`)) return;
    try {
      await adminApi.deleteLostFound(item._id);
      setNotice("Notice deleted.");
      await loadItems();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete notice");
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {notice && <div className="alert alert-success">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h2 style={{ fontSize: "20px", margin: 0 }}>Lost &amp; Found Moderation</h2>
        <button type="button" className="btn btn-navy btn-sm" onClick={() => setShowCreate(true)}>
          <PlusCircle size={15} /> Add Notice
        </button>
      </div>

      <div className="filter-bar" style={{ marginBottom: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: "1.4", minWidth: 200 }}>
          <Search size={16} color="#6b7c8c" />
          <input
            type="text"
            className="form-control"
            placeholder="Search notices..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>
        <select
          className="form-control"
          value={filters.type}
          onChange={(e) => setFilters({ ...filters, type: e.target.value })}
        >
          <option value="All">All Types</option>
          {LOST_FOUND_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          className="form-control"
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
        >
          <option value="All">All Categories</option>
          {LOST_FOUND_CATEGORIES.map((c) => (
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
          {LOST_FOUND_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="card">Loading Lost &amp; Found notices...</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Type &amp; Category</th>
                <th>Location &amp; Contact</th>
                <th>Status</th>
                <th>Posted</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: "var(--text-light)" }}>
                      By {item.postedBy?.name || "User"} • Claims: {item.claims?.length || 0}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-navy">{item.type}</span>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>{item.category}</div>
                  </td>
                  <td>
                    <div>{item.location}</div>
                    <div style={{ fontSize: 12, color: "var(--text-light)" }}>{item.contact}</div>
                  </td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td>{formatDate(item.createdAt)}</td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {item.status !== "Recovered" && (
                        <button
                          type="button"
                          className="btn btn-teal btn-sm"
                          onClick={() => handleMarkRecovered(item)}
                        >
                          <CheckCircle2 size={14} /> Recovered
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setEditingItem({ ...item })}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleDelete(item)}
                      >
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

      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Lost &amp; Found Notice</h3>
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
                <label className="form-label">Type</label>
                <select
                  className="form-control"
                  value={createForm.type}
                  onChange={(e) => setCreateForm({ ...createForm, type: e.target.value })}
                >
                  {LOST_FOUND_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-control"
                  value={createForm.category}
                  onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                >
                  {LOST_FOUND_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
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
              <div className="form-group">
                <label className="form-label">Contact Phone (10 digits) *</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  className="form-control"
                  value={createForm.contact}
                  onChange={(e) => setCreateForm({ ...createForm, contact: sanitizePhoneInput(e.target.value) })}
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
                <button type="submit" className="btn btn-navy">
                  Publish Notice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingItem && (
        <div className="modal-backdrop" onClick={() => setEditingItem(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Lost &amp; Found Notice</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingItem(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="form-grid">
              <div className="form-group full">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingItem.title}
                  onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select
                  className="form-control"
                  value={editingItem.type}
                  onChange={(e) => setEditingItem({ ...editingItem, type: e.target.value })}
                >
                  {LOST_FOUND_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-control"
                  value={editingItem.category}
                  onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                >
                  {LOST_FOUND_CATEGORIES.map((c) => (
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
                  value={editingItem.status}
                  onChange={(e) => setEditingItem({ ...editingItem, status: e.target.value })}
                >
                  {LOST_FOUND_STATUSES.map((s) => (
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
                  value={editingItem.location}
                  onChange={(e) => setEditingItem({ ...editingItem, location: e.target.value })}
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
                  value={editingItem.contact}
                  onChange={(e) => setEditingItem({ ...editingItem, contact: sanitizePhoneInput(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group full">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-control"
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  required
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-navy">
                  Save Notice Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

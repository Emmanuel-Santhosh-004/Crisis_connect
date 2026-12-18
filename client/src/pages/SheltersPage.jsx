import { useCallback, useEffect, useState } from "react";
import { Building2, LocateFixed, MapPin, Phone, PlusCircle, Search, Trash2 } from "lucide-react";
import { publicApi, sheltersApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import MapView from "../components/MapView";
import { SHELTER_STATUSES, SHELTER_TYPES } from "../utils/constants";

export default function SheltersPage() {
  const { isAdmin } = useAuth();
  const [shelters, setShelters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState({ q: "", type: "All", status: "All" });
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    type: "Relief Camp",
    location: "",
    capacity: 150,
    occupied: 0,
    resourcesAvailable: "Clean Water, Meals, First Aid",
    contactPhone: "",
    status: "Open",
    notes: "",
    lat: "",
    lng: ""
  });

  const loadShelters = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await sheltersApi.list(filters);
      setShelters(data.shelters || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load relief shelters");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadShelters();
  }, [loadShelters]);

  // Real-time refresh via SSE
  useEffect(() => {
    const es = new EventSource(publicApi.eventsUrl);
    es.addEventListener("shelter:updated", () => loadShelters());
    return () => es.close();
  }, [loadShelters]);

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await sheltersApi.create({
        ...form,
        coordinates: form.lat && form.lng ? { lat: Number(form.lat), lng: Number(form.lng) } : undefined
      });
      setNotice("Relief hub added successfully.");
      setShowForm(false);
      setForm({
        name: "",
        type: "Relief Camp",
        location: "",
        capacity: 150,
        occupied: 0,
        resourcesAvailable: "Clean Water, Meals, First Aid",
        contactPhone: "",
        status: "Open",
        notes: "",
        lat: "",
        lng: ""
      });
      loadShelters();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create relief hub");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Remove this relief hub?")) return;
    try {
      await sheltersApi.remove(id);
      loadShelters();
    } catch (err) {
      setError(err.response?.data?.message || "Could not remove relief hub");
    }
  }

  function detectGps() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setForm((prev) => ({
        ...prev,
        lat: pos.coords.latitude.toFixed(6),
        lng: pos.coords.longitude.toFixed(6)
      }));
    });
  }

  const mapMarkers = shelters
    .filter((s) => s.coordinates?.lat != null && s.coordinates?.lng != null)
    .map((s) => ({
      id: s._id,
      lat: s.coordinates.lat,
      lng: s.coordinates.lng,
      title: s.name,
      subtitle: `${s.type} • ${s.location}`,
      badge: `${s.status} (${s.occupied}/${s.capacity})`,
      color: s.status === "Open" ? "#287c75" : s.status === "Near Capacity" ? "#d97706" : "#bd3434"
    }));

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">SHELTERS &amp; CRITICAL RESOURCES</p>
          <h1>Relief Camps, Medical Posts &amp; Supply Hubs</h1>
          <p>Locate open shelters, bed capacity, medical stations, and essential resource centers in real time.</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-navy" onClick={() => setShowForm((v) => !v)}>
            <PlusCircle size={16} /> {showForm ? "Cancel" : "Add Relief Hub"}
          </button>
        )}
      </div>

      {notice && <div className="alert alert-success">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {isAdmin && showForm && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 19, marginBottom: 14 }}>Register New Shelter / Resource Hub</h2>
          <form onSubmit={handleCreate} className="form-grid">
            <div className="form-group">
              <label className="form-label">Facility Name *</label>
              <input
                type="text"
                className="form-control"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Central High School Relief Camp"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Hub Type *</label>
              <select
                className="form-control"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                {SHELTER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Address / Location *</label>
              <input
                type="text"
                className="form-control"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Contact Phone *</label>
              <input
                type="text"
                className="form-control"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Total Capacity</label>
              <input
                type="number"
                className="form-control"
                min="0"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Currently Occupied</label>
              <input
                type="number"
                className="form-control"
                min="0"
                value={form.occupied}
                onChange={(e) => setForm({ ...form, occupied: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-control"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {SHELTER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Resources (comma separated)</label>
              <input
                type="text"
                className="form-control"
                value={form.resourcesAvailable}
                onChange={(e) => setForm({ ...form, resourcesAvailable: e.target.value })}
              />
            </div>
            <div className="form-group full">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label className="form-label">GPS Coordinates (click map below or detect)</label>
                <button type="button" className="btn btn-outline btn-sm" onClick={detectGps}>
                  <LocateFixed size={14} /> Use My GPS
                </button>
              </div>
              <div className="grid-2" style={{ marginBottom: 10 }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Latitude"
                  value={form.lat}
                  onChange={(e) => setForm({ ...form, lat: e.target.value })}
                />
                <input
                  type="text"
                  className="form-control"
                  placeholder="Longitude"
                  value={form.lng}
                  onChange={(e) => setForm({ ...form, lng: e.target.value })}
                />
              </div>
              <MapView
                height={240}
                pickerCoords={form.lat && form.lng ? { lat: Number(form.lat), lng: Number(form.lng) } : null}
                onPick={({ lat, lng }) => setForm((prev) => ({ ...prev, lat: String(lat), lng: String(lng) }))}
              />
            </div>
            <div className="form-group full">
              <button type="submit" className="btn btn-navy" disabled={submitting}>
                {submitting ? "Saving..." : "Save Relief Hub"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Map Overview */}
      {mapMarkers.length > 0 && (
        <div className="card" style={{ marginBottom: 24, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <strong style={{ fontSize: 13 }}>LIVE SHELTER &amp; RESOURCE MAP ({mapMarkers.length} MAPPED)</strong>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Click any marker for capacity &amp; status</span>
          </div>
          <MapView markers={mapMarkers} height={310} />
        </div>
      )}

      {/* Filters */}
      <div className="filter-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: "1.4", minWidth: 220 }}>
          <Search size={16} color="#6b7c8c" />
          <input
            type="text"
            className="form-control"
            placeholder="Search shelter name, area, or supplies..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>
        <select
          className="form-control"
          value={filters.type}
          onChange={(e) => setFilters({ ...filters, type: e.target.value })}
        >
          <option value="All">All Hub Types</option>
          {SHELTER_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          className="form-control"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="All">All Statuses</option>
          {SHELTER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="card">Loading relief hubs...</div>
      ) : shelters.length === 0 ? (
        <div className="empty-state">
          <Building2 size={32} color="#287c75" style={{ marginBottom: 8 }} />
          <h3>No active shelters or resource hubs listed yet</h3>
          <p>Administrators can publish verified relief camps, medical posts, and supply centers.</p>
        </div>
      ) : (
        <div className="grid-3">
          {shelters.map((s) => {
            const pct = s.capacity > 0 ? Math.min(100, Math.round((s.occupied / s.capacity) * 100)) : 0;
            const badgeClass =
              s.status === "Open"
                ? "badge-verified"
                : s.status === "Near Capacity"
                  ? "badge-medium"
                  : "badge-rejected";

            return (
              <article key={s._id} className="card" style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                  <span className="badge badge-navy">{s.type}</span>
                  <span className={`badge ${badgeClass}`}>{s.status}</span>
                </div>
                <h3 style={{ fontSize: 18, marginBottom: 6 }}>{s.name}</h3>
                <p style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 12px" }}>
                  <MapPin size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  {s.location}
                </p>

                <div style={{ marginBottom: 12 }}>
                  <div className="chart-row-head">
                    <span>Occupancy</span>
                    <span>
                      {s.occupied} / {s.capacity} ({pct}%)
                    </span>
                  </div>
                  <div className="chart-track">
                    <div
                      className="chart-fill"
                      style={{
                        width: `${pct}%`,
                        background: pct >= 90 ? "var(--red)" : pct >= 70 ? "#d97706" : "var(--teal)"
                      }}
                    />
                  </div>
                </div>

                {s.resourcesAvailable?.length > 0 && (
                  <div className="wing-pills" style={{ marginTop: 0, marginBottom: 14 }}>
                    {s.resourcesAvailable.map((res) => (
                      <span key={res} className="wing-pill" style={{ fontSize: 11 }}>
                        {res}
                      </span>
                    ))}
                  </div>
                )}

                {s.notes && (
                  <p style={{ fontSize: 12.5, color: "var(--text-muted)", margin: "0 0 14px", flex: 1 }}>
                    {s.notes}
                  </p>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingTop: 12,
                    borderTop: "1px solid var(--border-light)",
                    marginTop: "auto"
                  }}
                >
                  <a href={`tel:${s.contactPhone}`} className="btn btn-outline btn-sm">
                    <Phone size={13} /> {s.contactPhone}
                  </a>
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => handleDelete(s._id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

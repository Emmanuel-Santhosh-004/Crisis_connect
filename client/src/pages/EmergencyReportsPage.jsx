import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, LayoutGrid, List, Map as MapIcon, MapPin, PlusCircle, Search } from "lucide-react";
import { getAssetUrl, publicApi, reportsApi } from "../services/api";
import { SeverityBadge, StatusBadge } from "../components/StatusBadge";
import MapView from "../components/MapView";
import {
  EMERGENCY_CATEGORIES,
  EMERGENCY_SEVERITIES,
  EMERGENCY_STATUSES,
  formatDateTime
} from "../utils/constants";

export default function EmergencyReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("cards");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    q: "",
    category: "All",
    severity: "All",
    status: "All",
    location: ""
  });

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await reportsApi.list({ ...filters, page, limit: 12 });
      setReports(data.reports || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load emergency reports");
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  // Real-time incident feed refresh via SSE
  useEffect(() => {
    const es = new EventSource(publicApi.eventsUrl);
    const refresh = () => loadReports();
    es.addEventListener("report:created", refresh);
    es.addEventListener("report:updated", refresh);
    return () => es.close();
  }, [loadReports]);

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">EMERGENCY REPORTING MODULE</p>
          <h1>Emergency Incident Feed</h1>
          <p>Search and monitor reported emergencies by category, severity, location, and response status.</p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === "cards" ? "btn-navy" : "btn-outline"}`}
            onClick={() => setViewMode("cards")}
          >
            <LayoutGrid size={15} /> Cards
          </button>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === "table" ? "btn-navy" : "btn-outline"}`}
            onClick={() => setViewMode("table")}
          >
            <List size={15} /> Table
          </button>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === "map" ? "btn-navy" : "btn-outline"}`}
            onClick={() => setViewMode("map")}
          >
            <MapIcon size={15} /> Map
          </button>
          <Link className="btn btn-red" to="/report-emergency">
            <PlusCircle size={16} /> Report an Emergency
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: "1.4", minWidth: 220 }}>
          <Search size={16} color="#6b7c8c" />
          <input
            type="text"
            className="form-control"
            placeholder="Search title, description, or location..."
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

        <input
          type="text"
          className="form-control"
          placeholder="Filter by location..."
          value={filters.location}
          onChange={(e) => setFilters({ ...filters, location: e.target.value })}
        />
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">Loading emergency reports...</div>
      ) : reports.length === 0 ? (
        <div className="empty-state">
          <AlertTriangle size={32} color="#bd3434" style={{ marginBottom: 8 }} />
          <h3>No matching emergency reports found</h3>
          <p>Try clearing your filters or submit a new emergency report.</p>
          <Link className="btn btn-red" to="/report-emergency" style={{ marginTop: 10 }}>
            Report an Emergency
          </Link>
        </div>
      ) : viewMode === "map" ? (
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <strong style={{ fontSize: 13 }}>
              GEOLOCATED INCIDENTS ({reports.filter((r) => r.coordinates?.lat != null).length} MAPPED)
            </strong>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Crimson = Critical/High • Teal = Medium/Low
            </span>
          </div>
          <MapView
            height={440}
            markers={reports
              .filter((r) => r.coordinates?.lat != null && r.coordinates?.lng != null)
              .map((r) => ({
                id: r._id,
                lat: r.coordinates.lat,
                lng: r.coordinates.lng,
                title: r.title,
                subtitle: `${r.category} • ${r.location}`,
                badge: `${r.severity} • ${r.status}`,
                color: r.severity === "Critical" || r.severity === "High" ? "#bd3434" : "#287c75",
                link: `/emergencies/${r._id}`
              }))}
          />
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid-3">
          {reports.map((report) => (
            <article key={report._id} className="card" style={{ display: "flex", flexDirection: "column" }}>
              {report.image && (
                <img src={getAssetUrl(report.image)} alt={report.title} className="img-thumb" />
              )}
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                <SeverityBadge severity={report.severity} />
                <StatusBadge status={report.status} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--teal)", marginBottom: 4 }}>
                {report.category}
              </span>
              <h3 style={{ fontSize: "18px", marginBottom: 8 }}>{report.title}</h3>
              <p
                style={{
                  fontSize: "13px",
                  color: "var(--text-muted)",
                  lineHeight: 1.6,
                  flex: 1,
                  marginBottom: 14
                }}
              >
                {report.description.length > 130
                  ? `${report.description.slice(0, 130)}...`
                  : report.description}
              </p>
              <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: 12 }}>
                <div>
                  <MapPin size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  {report.location}
                </div>
                <div style={{ marginTop: 4, color: "var(--text-light)" }}>
                  {formatDateTime(report.incidentDate || report.createdAt)}
                </div>
              </div>
              <Link className="btn btn-outline btn-sm" to={`/emergencies/${report._id}`}>
                View Full Details
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Incident</th>
                <th>Category</th>
                <th>Location</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report._id}>
                  <td>
                    <div style={{ fontWeight: 700, color: "var(--navy)" }}>{report.title}</div>
                    <div style={{ fontSize: 12, color: "var(--text-light)" }}>
                      By {report.reportedBy?.name || "Citizen"}
                    </div>
                  </td>
                  <td>{report.category}</td>
                  <td>{report.location}</td>
                  <td>
                    <SeverityBadge severity={report.severity} />
                  </td>
                  <td>
                    <StatusBadge status={report.status} />
                  </td>
                  <td>{formatDateTime(report.incidentDate || report.createdAt)}</td>
                  <td>
                    <Link className="btn btn-outline btn-sm" to={`/emergencies/${report._id}`}>
                      Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && pagination.totalPages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginTop: 24 }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-muted)" }}>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} reports)
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

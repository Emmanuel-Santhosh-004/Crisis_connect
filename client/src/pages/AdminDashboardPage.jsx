import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  LayoutDashboard,
  PackageSearch,
  RefreshCw,
  UserCheck,
  Users
} from "lucide-react";
import { adminApi, publicApi } from "../services/api";
import AdminOverviewTab from "../components/admin/AdminOverviewTab";
import AdminUsersTab from "../components/admin/AdminUsersTab";
import AdminEmergenciesTab from "../components/admin/AdminEmergenciesTab";
import AdminVolunteersTab from "../components/admin/AdminVolunteersTab";
import AdminLostFoundTab from "../components/admin/AdminLostFoundTab";
import AdminActivityTab from "../components/admin/AdminActivityTab";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "User Management", icon: Users },
  { id: "emergencies", label: "Emergency Reports", icon: AlertTriangle },
  { id: "volunteers", label: "Volunteers", icon: UserCheck },
  { id: "lost-found", label: "Lost & Found", icon: PackageSearch },
  { id: "activity", label: "Activity Log", icon: Activity }
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async () => {
    try {
      const data = await adminApi.getOverview();
      setOverview(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load administrator overview");
    }
  }, []);

  useEffect(() => {
    loadOverview();
    const es = new EventSource(publicApi.eventsUrl);
    const refresh = () => loadOverview();
    es.addEventListener("report:created", refresh);
    es.addEventListener("report:updated", refresh);
    es.addEventListener("volunteer:updated", refresh);
    es.addEventListener("lostfound:updated", refresh);
    return () => es.close();
  }, [loadOverview]);

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">ADMINISTRATOR OPERATIONS CENTER</p>
          <h1>Crisis Connect Control Panel</h1>
          <p>Manage users, verify emergencies, approve volunteers, moderate Lost &amp; Found, and audit actions.</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadOverview}>
          <RefreshCw size={15} /> Refresh Metrics
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="workspace-shell">
        <aside className="workspace-sidebar">
          <div className="sidebar-title">Administration</div>
          <div className="sidebar-nav">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`sidebar-item ${activeTab === tab.id ? "active" : ""}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <div>
          {activeTab === "overview" && (
            <AdminOverviewTab overview={overview} onNavigateTab={setActiveTab} />
          )}
          {activeTab === "users" && <AdminUsersTab onChanged={loadOverview} />}
          {activeTab === "emergencies" && <AdminEmergenciesTab onChanged={loadOverview} />}
          {activeTab === "volunteers" && <AdminVolunteersTab onChanged={loadOverview} />}
          {activeTab === "lost-found" && <AdminLostFoundTab onChanged={loadOverview} />}
          {activeTab === "activity" && <AdminActivityTab />}
        </div>
      </div>
    </div>
  );
}

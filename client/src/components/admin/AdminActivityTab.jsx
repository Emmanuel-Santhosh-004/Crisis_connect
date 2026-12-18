import { useCallback, useEffect, useState } from "react";
import { adminApi } from "../../services/api";
import { formatDateTime } from "../../utils/constants";

export default function AdminActivityTab() {
  const [activities, setActivities] = useState([]);
  const [targetModel, setTargetModel] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadActivities = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getActivities({ targetModel, limit: 100 });
      setActivities(data.activities || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load activity log");
    } finally {
      setLoading(false);
    }
  }, [targetModel]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <h2 style={{ fontSize: "20px", margin: 0 }}>Administrator Audit Activity Log</h2>
        <select
          className="form-control"
          style={{ width: "auto", minWidth: 200 }}
          value={targetModel}
          onChange={(e) => setTargetModel(e.target.value)}
        >
          <option value="All">All Record Types</option>
          <option value="User">Users</option>
          <option value="EmergencyReport">Emergency Reports</option>
          <option value="Volunteer">Volunteers</option>
          <option value="LostFound">Lost &amp; Found</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">Loading activity log...</div>
      ) : activities.length === 0 ? (
        <div className="card">No administrative activities logged yet.</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Record Type</th>
                <th>Description</th>
                <th>Administrator</th>
                <th>Date &amp; Time</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((act) => (
                <tr key={act._id}>
                  <td>
                    <span className="badge badge-navy">{act.action}</span>
                  </td>
                  <td>{act.targetModel}</td>
                  <td>{act.description}</td>
                  <td>{act.admin?.name || act.admin?.email || "Administrator"}</td>
                  <td>{formatDateTime(act.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

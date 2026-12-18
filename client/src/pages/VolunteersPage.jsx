import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, MapPin, Save, Users } from "lucide-react";
import { volunteersApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { SeverityBadge, StatusBadge } from "../components/StatusBadge";
import {
  VOLUNTEER_CATEGORIES,
  formatDate,
  isValidGmail,
  isValidPhone10,
  sanitizePhoneInput
} from "../utils/constants";

export default function VolunteersPage() {
  const { isAuthenticated, user } = useAuth();

  const [opportunities, setOpportunities] = useState({
    units: [],
    activeEmergencies: [],
    approvedVolunteersCount: 0
  });
  const [myApp, setMyApp] = useState(null);
  const [assignedEmergencies, setAssignedEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    category: "NCC",
    organization: "",
    location: "",
    skills: "",
    availability: "",
    description: ""
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const oppData = await volunteersApi.getOpportunities();
      setOpportunities(oppData);

      if (isAuthenticated) {
        const myData = await volunteersApi.getMyApplication();
        setMyApp(myData.volunteer);
        setAssignedEmergencies(myData.assignedEmergencies || []);

        if (myData.volunteer) {
          const v = myData.volunteer;
          setForm({
            fullName: v.fullName || "",
            email: v.email || "",
            phone: v.phone || "",
            category: v.category || "NCC",
            organization: v.organization || "",
            location: v.location || "",
            skills: Array.isArray(v.skills) ? v.skills.join(", ") : "",
            availability: v.availability || "",
            description: v.description || ""
          });
        } else if (user) {
          setForm((prev) => ({
            ...prev,
            fullName: user.name || "",
            email: user.email || "",
            phone: user.phone || "",
            location: user.location || "",
            category:
              user.role === "ncc_volunteer"
                ? "NCC"
                : user.role === "nss_volunteer"
                ? "NSS"
                : "General Social Volunteers"
          }));
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load volunteer portal");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    if (!isValidGmail(form.email)) {
      setError("Please enter a valid Gmail address (e.g., yourname@gmail.com).");
      return;
    }
    if (!isValidPhone10(form.phone)) {
      setError("Phone number must contain only digits and be exactly 10 digits.");
      return;
    }
    setSaving(true);
    try {
      if (myApp) {
        const res = await volunteersApi.updateMyApplication({
          ...form,
          resubmit: myApp.applicationStatus === "Rejected"
        });
        setMyApp(res.volunteer);
        setMessage("Volunteer registration details updated successfully.");
      } else {
        const res = await volunteersApi.apply(form);
        setMyApp(res.volunteer);
        setMessage("Volunteer application submitted! An administrator will review it shortly.");
      }
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save volunteer application");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">VOLUNTEER COORDINATION</p>
          <h1>Community &amp; Student Volunteer Network</h1>
          <p>
            Join NCC, NSS, Scouts and Guides, Junior Red Cross (JRC), or General Social Volunteers to coordinate
            emergency relief.
          </p>
        </div>
        <div className="badge badge-approved" style={{ padding: "8px 14px", fontSize: 12 }}>
          <Users size={15} /> {opportunities.approvedVolunteersCount} Active Approved Volunteers
        </div>
      </div>

      {/* Volunteer Units Overview */}
      <div className="grid-3" style={{ marginBottom: 32 }}>
        {opportunities.units.map((unit) => (
          <div key={unit.category} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span className="badge badge-navy">{unit.category}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--teal)" }}>
                {unit.activeVolunteers} active
              </span>
            </div>
            <p style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: 1.6, margin: 0 }}>
              {unit.summary}
            </p>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        {/* Application / Status Form */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2 style={{ fontSize: "20px", margin: 0 }}>
              {myApp ? "Your Volunteer Registration" : "Apply to Become a Volunteer"}
            </h2>
            {myApp && <StatusBadge status={myApp.applicationStatus} />}
          </div>

          {!isAuthenticated ? (
            <div className="alert alert-info">
              Please{" "}
              <Link to="/login" style={{ fontWeight: 700, textDecoration: "underline" }}>
                sign in
              </Link>{" "}
              or{" "}
              <Link to="/register" style={{ fontWeight: 700, textDecoration: "underline" }}>
                register
              </Link>{" "}
              to submit a volunteer application and track your approval status.
            </div>
          ) : loading ? (
            <p>Loading your volunteer profile...</p>
          ) : (
            <>
              {myApp && (
                <div
                  className={`alert ${
                    myApp.applicationStatus === "Approved"
                      ? "alert-success"
                      : myApp.applicationStatus === "Rejected"
                      ? "alert-error"
                      : "alert-info"
                  }`}
                >
                  Application Status: <strong>{myApp.applicationStatus}</strong>
                  {myApp.applicationStatus === "Approved" &&
                    " — You are eligible for administrator emergency assignments."}
                  {myApp.applicationStatus === "Pending" &&
                    " — Your application is awaiting administrator review."}
                  {myApp.applicationStatus === "Rejected" &&
                    " — Update your information and save to resubmit for review."}
                </div>
              )}

              {message && <div className="alert alert-success">{message}</div>}
              {error && <div className="alert alert-error">{error}</div>}

              <form onSubmit={handleSubmit} className="form-grid">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Gmail Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="yourname@gmail.com"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number (10 digits) *</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    className="form-control"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: sanitizePhoneInput(e.target.value) })}
                    placeholder="9876543210"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Volunteer Category *</label>
                  <select
                    className="form-control"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {VOLUNTEER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group full">
                  <label className="form-label">College / Unit / Organization *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.organization}
                    onChange={(e) => setForm({ ...form, organization: e.target.value })}
                    placeholder="e.g., Govt. Engineering College / 21 Kerala Bn NCC"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="City / District"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Availability *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.availability}
                    onChange={(e) => setForm({ ...form, availability: e.target.value })}
                    placeholder="e.g., Weekends, Immediate, Evenings"
                    required
                  />
                </div>
                <div className="form-group full">
                  <label className="form-label">Skills (comma-separated)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.skills}
                    onChange={(e) => setForm({ ...form, skills: e.target.value })}
                    placeholder="First Aid, Swimming, Driving, Radio Comms, Relief Logistics"
                  />
                </div>
                <div className="form-group full">
                  <label className="form-label">Brief Description</label>
                  <textarea
                    className="form-control"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Share relevant training, certifications, or response experience..."
                  />
                </div>
                <div className="form-group full">
                  <button type="submit" className="btn btn-teal btn-lg" disabled={saving}>
                    <Save size={16} />{" "}
                    {saving ? "Saving..." : myApp ? "Update Volunteer Details" : "Submit Volunteer Application"}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Right Column: Assigned Tasks & Available Opportunities */}
        <div style={{ display: "grid", gap: 20 }}>
          {myApp && (
            <div className="card">
              <h2 style={{ fontSize: "19px", marginBottom: 12 }}>
                <CheckCircle2 size={18} style={{ verticalAlign: "middle", marginRight: 6, color: "#287c75" }} />
                My Assigned Response Activities ({assignedEmergencies.length})
              </h2>
              {assignedEmergencies.length === 0 ? (
                <p style={{ fontSize: "14px", color: "var(--text-muted)", margin: 0 }}>
                  You have not been assigned to any active emergency reports yet.
                </p>
              ) : (
                <div style={{ display: "grid", gap: 10 }}>
                  {assignedEmergencies.map((em) => (
                    <Link
                      key={em._id}
                      to={`/emergencies/${em._id}`}
                      style={{
                        padding: 12,
                        border: "1px solid var(--border-light)",
                        borderRadius: "var(--radius)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center"
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: "var(--navy)" }}>{em.title}</div>
                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {em.category} • {em.location}
                        </div>
                      </div>
                      <StatusBadge status={em.status} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="card">
            <h2 style={{ fontSize: "19px", marginBottom: 8 }}>Available Volunteer Opportunities</h2>
            <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: 16 }}>
              Verified and ongoing emergencies where administrators are coordinating community support.
            </p>

            {opportunities.activeEmergencies.length === 0 ? (
              <p style={{ fontSize: "14px", color: "var(--text-muted)", margin: 0 }}>
                No verified active emergencies currently awaiting volunteers.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {opportunities.activeEmergencies.map((item) => (
                  <div
                    key={item._id}
                    style={{
                      padding: 14,
                      border: "1px solid var(--border-light)",
                      borderRadius: "var(--radius)",
                      background: "var(--bg)"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
                      <SeverityBadge severity={item.severity} />
                      <StatusBadge status={item.status} />
                    </div>
                    <Link to={`/emergencies/${item._id}`} style={{ fontWeight: 700, fontSize: 15, color: "var(--navy)" }}>
                      {item.title}
                    </Link>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>
                      <MapPin size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                      {item.location} • {item.category}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-light)", marginTop: 4 }}>
                      {item.assignedVolunteers?.length || 0} volunteer(s) assigned • {formatDate(item.incidentDate)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

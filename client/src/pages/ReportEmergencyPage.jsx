import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, LocateFixed, Upload } from "lucide-react";
import { reportsApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import MapView from "../components/MapView";
import {
  EMERGENCY_CATEGORIES,
  EMERGENCY_SEVERITIES,
  isValidPhone10,
  sanitizePhoneInput
} from "../utils/constants";

export default function ReportEmergencyPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    category: "Flood",
    severity: "High",
    location: user?.location || "",
    incidentDate: new Date().toISOString().slice(0, 16),
    contactInfo: sanitizePhoneInput(user?.phone || ""),
    description: ""
  });
  const [imageFile, setImageFile] = useState(null);
  const [latInput, setLatInput] = useState("");
  const [lngInput, setLngInput] = useState("");
  const [gpsNotice, setGpsNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const parsedLat = latInput !== "" && Number.isFinite(Number(latInput)) ? Number(latInput) : null;
  const parsedLng = lngInput !== "" && Number.isFinite(Number(lngInput)) ? Number(lngInput) : null;
  const pickerCoords = parsedLat !== null && parsedLng !== null ? { lat: parsedLat, lng: parsedLng } : null;

  function handleChange(e) {
    const { name, value } = e.target;
    if (name === "contactInfo") {
      setForm((prev) => ({ ...prev, contactInfo: sanitizePhoneInput(value) }));
      return;
    }
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function detectMyLocation() {
    setGpsNotice("");
    if (!navigator.geolocation) {
      setGpsNotice("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatInput(String(lat));
        setLngInput(String(lng));
        setGpsNotice(`GPS locked: ${lat}, ${lng}`);
      },
      () => setGpsNotice("Unable to access GPS. Click directly on the map below or enter coordinates manually."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!isValidPhone10(form.contactInfo)) {
      setError("Contact phone number must contain only digits and be exactly 10 digits.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, val]) => payload.append(key, val));
      if (pickerCoords) payload.append("coordinates", JSON.stringify(pickerCoords));
      if (imageFile) payload.append("image", imageFile);

      const data = await reportsApi.create(payload);
      navigate(`/emergencies/${data.report._id}`, {
        state: { message: "Emergency report submitted and queued for verification." }
      });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit emergency report");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">SUBMIT INCIDENT</p>
          <h1>Report an Emergency</h1>
          <p>Provide accurate location, GPS coordinates, severity, and a 10-digit phone number so responders can track and act quickly.</p>
        </div>
        <Link className="btn btn-outline" to="/emergencies">
          View All Reports
        </Link>
      </div>

      <div className="card" style={{ maxWidth: 820, margin: "0 auto" }}>
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group full">
            <label className="form-label" htmlFor="rep-title">
              Emergency Title *
            </label>
            <input
              id="rep-title"
              name="title"
              type="text"
              className="form-control"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Waterlogging and power outage near Station Road"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="rep-category">
              Emergency Category *
            </label>
            <select
              id="rep-category"
              name="category"
              className="form-control"
              value={form.category}
              onChange={handleChange}
            >
              {EMERGENCY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="rep-severity">
              Severity Level *
            </label>
            <select
              id="rep-severity"
              name="severity"
              className="form-control"
              value={form.severity}
              onChange={handleChange}
            >
              {EMERGENCY_SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="rep-location">
              Location / Landmark *
            </label>
            <input
              id="rep-location"
              name="location"
              type="text"
              className="form-control"
              value={form.location}
              onChange={handleChange}
              placeholder="Street, Ward, City"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="rep-date">
              Date and Time *
            </label>
            <input
              id="rep-date"
              name="incidentDate"
              type="datetime-local"
              className="form-control"
              value={form.incidentDate}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group full">
            <label className="form-label" htmlFor="rep-contact">
              Contact Phone Number (10 digits only) *
            </label>
            <input
              id="rep-contact"
              name="contactInfo"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              pattern="[0-9]{10}"
              className="form-control"
              value={form.contactInfo}
              onChange={handleChange}
              placeholder="9876543210"
              required
            />
          </div>

          <div className="form-group full">
            <label className="form-label" htmlFor="rep-description">
              Detailed Description *
            </label>
            <textarea
              id="rep-description"
              name="description"
              className="form-control"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the situation, number of people affected, immediate needs (ambulance, rescue boat, food, shelter)..."
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="rep-lat">
              Latitude (optional)
            </label>
            <input
              id="rep-lat"
              type="number"
              step="any"
              min="-90"
              max="90"
              className="form-control"
              value={latInput}
              onChange={(e) => setLatInput(e.target.value)}
              placeholder="e.g., 10.0150"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="rep-lng">
              Longitude (optional)
            </label>
            <input
              id="rep-lng"
              type="number"
              step="any"
              min="-180"
              max="180"
              className="form-control"
              value={lngInput}
              onChange={(e) => setLngInput(e.target.value)}
              placeholder="e.g., 76.3100"
            />
          </div>

          <div className="form-group full">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <label className="form-label">Pin Exact Map Location (click map or detect GPS)</label>
              <button type="button" className="btn btn-outline btn-sm" onClick={detectMyLocation}>
                <LocateFixed size={14} /> Use My Current Location
              </button>
            </div>
            {gpsNotice && (
              <div style={{ fontSize: 12, color: "var(--teal)", fontWeight: 600 }}>{gpsNotice}</div>
            )}
            <MapView
              height={240}
              pickerCoords={pickerCoords}
              onPick={(picked) => {
                setLatInput(String(picked.lat));
                setLngInput(String(picked.lng));
                setGpsNotice(`Pinned on map: ${picked.lat}, ${picked.lng}`);
              }}
            />
          </div>

          <div className="form-group full">
            <label className="form-label" htmlFor="rep-image">
              Optional Incident Photograph (JPEG, PNG, WebP up to 5MB)
            </label>
            <label
              htmlFor="rep-image"
              style={{
                border: "1px dashed #b9c6d2",
                borderRadius: "var(--radius)",
                padding: 16,
                display: "flex",
                alignItems: "center",
                gap: 10,
                cursor: "pointer",
                background: "var(--bg)",
                fontSize: 13
              }}
            >
              <Upload size={18} color="#287c75" />
              <span>{imageFile ? imageFile.name : "Choose an image file (optional)"}</span>
            </label>
            <input
              id="rep-image"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              style={{ display: "none" }}
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="form-group full" style={{ display: "flex", flexDirection: "row", gap: 12 }}>
            <button type="submit" className="btn btn-red btn-lg" disabled={submitting}>
              <AlertTriangle size={17} /> {submitting ? "Submitting Report..." : "Submit Emergency Report"}
            </button>
            <Link className="btn btn-outline btn-lg" to="/emergencies">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

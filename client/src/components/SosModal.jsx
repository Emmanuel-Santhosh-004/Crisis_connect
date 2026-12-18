import { useState } from "react";
import { Copy, Check, LocateFixed, PhoneCall, ShieldAlert, X } from "lucide-react";

const HELPLINES = [
  { name: "National Emergency (All-in-One)", number: "112", tag: "24/7 SOS" },
  { name: "Ambulance & Medical Trauma", number: "108", tag: "MEDICAL" },
  { name: "Fire & Rescue Services", number: "101", tag: "FIRE" },
  { name: "Police Control Room", number: "100", tag: "POLICE" },
  { name: "Disaster Management Helpline", number: "1070", tag: "NDRF / SDMA" },
  { name: "District Emergency Operations", number: "1077", tag: "DISTRICT" }
];

export default function SosModal({ open, onClose }) {
  const [coords, setCoords] = useState(null);
  const [locError, setLocError] = useState("");
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  function detectGps() {
    setLocError("");
    setCopied(false);
    if (!navigator.geolocation) {
      setLocError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6))
        });
      },
      () => setLocError("Location permission denied. Enable GPS to share coordinates."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function copyCoords() {
    if (!coords) return;
    const text = `SOS Location: https://maps.google.com/?q=${coords.lat},${coords.lng} (${coords.lat}, ${coords.lng})`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Emergency SOS Helplines">
      <div className="modal-box" style={{ maxWidth: 560, borderTop: "4px solid var(--red)" }}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ShieldAlert size={22} color="#bd3434" />
            <h3>Emergency SOS &amp; Civic Helplines</h3>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose} aria-label="Close SOS modal">
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: "13.5px", color: "var(--text-muted)", marginTop: 0 }}>
          In life-threatening situations, call official emergency services immediately before submitting a community report.
        </p>

        <div style={{ display: "grid", gap: 10, marginBottom: 18 }}>
          {HELPLINES.map((item) => (
            <div
              key={item.number}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "11px 14px",
                border: "1px solid var(--border)",
                borderRadius: 8,
                background: "#faf9f6"
              }}
            >
              <div>
                <span style={{ fontSize: 10, fontWeight: 800, color: "var(--red)", letterSpacing: 1 }}>
                  {item.tag}
                </span>
                <div style={{ fontWeight: 700, fontSize: 14, color: "var(--navy)" }}>{item.name}</div>
              </div>
              <a href={`tel:${item.number}`} className="btn btn-red btn-sm">
                <PhoneCall size={14} /> {item.number}
              </a>
            </div>
          ))}
        </div>

        <div style={{ padding: 14, borderRadius: 8, background: "#14171a", color: "#f3f2ee" }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
            SHARE LIVE GPS COORDINATES WITH RESPONDERS
          </div>
          {locError && <div className="alert alert-error">{locError}</div>}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <button type="button" className="btn btn-teal btn-sm" onClick={detectGps}>
              <LocateFixed size={14} /> Detect My GPS
            </button>
            {coords && (
              <>
                <code style={{ fontSize: 12, color: "#9ee2dc" }}>
                  {coords.lat}, {coords.lng}
                </code>
                <button type="button" className="btn btn-dark-alabaster btn-sm" onClick={copyCoords}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Copied Map Link" : "Copy Map Link"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

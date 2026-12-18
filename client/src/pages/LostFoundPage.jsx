import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BellRing,
  CheckCircle2,
  ExternalLink,
  LayoutGrid,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  PackageSearch,
  Phone,
  PlusCircle,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X
} from "lucide-react";
import { getAssetUrl, lostFoundApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { StatusBadge } from "../components/StatusBadge";
import MapView from "../components/MapView";
import {
  LOST_FOUND_CATEGORIES,
  LOST_FOUND_STATUSES,
  LOST_FOUND_TYPES,
  formatDate,
  formatDateTime,
  isValidPhone10,
  sanitizePhoneInput
} from "../utils/constants";

export default function LostFoundPage() {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [viewMode, setViewMode] = useState("cards");
  const [filters, setFilters] = useState({ q: "", type: "All", category: "All", status: "All" });

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: "",
    type: "Found",
    category: "Documents",
    location: "",
    date: new Date().toISOString().slice(0, 10),
    contact: sanitizePhoneInput(user?.phone || ""),
    verificationHint: "",
    description: ""
  });
  const [latInput, setLatInput] = useState("");
  const [lngInput, setLngInput] = useState("");
  const [gpsNotice, setGpsNotice] = useState("");
  const [createImage, setCreateImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Detail & Claim & Receipt Modal
  const [selectedItem, setSelectedItem] = useState(null);
  const [reviewingClaimId, setReviewingClaimId] = useState("");
  const [claimForm, setClaimForm] = useState({
    proofDetails: "",
    verificationAnswer: "",
    claimantContact: sanitizePhoneInput(user?.phone || "")
  });
  const [receiptNote, setReceiptNote] = useState("");

  const parsedLat = latInput !== "" && Number.isFinite(Number(latInput)) ? Number(latInput) : null;
  const parsedLng = lngInput !== "" && Number.isFinite(Number(lngInput)) ? Number(lngInput) : null;
  const pickerCoords = parsedLat !== null && parsedLng !== null ? { lat: parsedLat, lng: parsedLng } : null;

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await lostFoundApi.list(filters);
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
      () => setGpsNotice("Unable to access GPS. Click directly on the map or enter latitude/longitude."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function openItemDetails(id) {
    setError("");
    try {
      const data = await lostFoundApi.getById(id);
      setSelectedItem(data.item);
      setClaimForm((prev) => ({
        ...prev,
        claimantContact: prev.claimantContact || sanitizePhoneInput(user?.phone || "")
      }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load notice details");
    }
  }

  async function handleCreateSubmit(e) {
    e.preventDefault();
    setError("");

    if (!isValidPhone10(createForm.contact)) {
      setError("Contact phone number must contain only digits and be exactly 10 digits.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(createForm).forEach(([k, v]) => fd.append(k, v));
      if (pickerCoords) fd.append("coordinates", JSON.stringify(pickerCoords));
      if (createImage) fd.append("image", createImage);

      const data = await lostFoundApi.create(fd);
      setNotice(data.message);
      setShowCreate(false);
      setCreateForm({
        title: "",
        type: "Found",
        category: "Documents",
        location: "",
        date: new Date().toISOString().slice(0, 10),
        contact: sanitizePhoneInput(user?.phone || ""),
        verificationHint: "",
        description: ""
      });
      setLatInput("");
      setLngInput("");
      setGpsNotice("");
      setCreateImage(null);
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to publish notice");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClaimSubmit(e) {
    e.preventDefault();
    if (!selectedItem) return;
    setError("");

    if (!isValidPhone10(claimForm.claimantContact)) {
      setError("Your contact phone number must contain only digits and be exactly 10 digits.");
      return;
    }

    try {
      const data = await lostFoundApi.claim(selectedItem._id, claimForm);
      setSelectedItem(data.item);
      setNotice(data.message);
      setClaimForm({
        proofDetails: "",
        verificationAnswer: "",
        claimantContact: sanitizePhoneInput(user?.phone || "")
      });
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit claim");
    }
  }

  async function handleVerifyClaim(claimId, decision) {
    if (!selectedItem) return;
    setError("");
    setNotice("");
    setReviewingClaimId(claimId);
    try {
      const data = await lostFoundApi.verifyClaim(selectedItem._id, claimId, decision);
      setSelectedItem(data.item);
      setNotice(data.message);
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to review claim");
    } finally {
      setReviewingClaimId("");
    }
  }

  async function handleConfirmReceipt(e) {
    e.preventDefault();
    if (!selectedItem) return;
    setError("");
    try {
      const data = await lostFoundApi.confirmReceipt(selectedItem._id, receiptNote);
      setSelectedItem(data.item);
      setReceiptNote("");
      setNotice(data.message);
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to confirm receipt");
    }
  }

  async function handleMarkRecovered(id) {
    try {
      const data = await lostFoundApi.markRecovered(id);
      setSelectedItem(data.item);
      setNotice("Item marked as recovered.");
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update status");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this Lost & Found notice?")) return;
    try {
      await lostFoundApi.remove(id);
      setSelectedItem(null);
      setNotice("Notice deleted successfully.");
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete notice");
    }
  }

  const verifiedForMeCount = items.filter((it) => it.myClaim?.status === "Verified" && !it.myClaim?.ownerConfirmedReceipt).length;

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">LOST &amp; FOUND MODULE</p>
          <h1>Belongings Recovery Board</h1>
          <p>
            Report lost or found belongings with map coordinates. The finder&apos;s contact number stays masked until the
            finder verifies the owner&apos;s authentic claim, after which the owner receives a verification alert and
            confirms item receipt.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === "cards" ? "btn-navy" : "btn-outline"}`}
            onClick={() => setViewMode("cards")}
          >
            <LayoutGrid size={15} /> Cards
          </button>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === "map" ? "btn-navy" : "btn-outline"}`}
            onClick={() => setViewMode("map")}
          >
            <MapIcon size={15} /> Map
          </button>
          {isAuthenticated ? (
            <button
              type="button"
              className="btn btn-navy"
              onClick={() => {
                setCreateForm((prev) => ({
                  ...prev,
                  contact: prev.contact || sanitizePhoneInput(user?.phone || "")
                }));
                setShowCreate(true);
              }}
            >
              <PlusCircle size={16} /> Publish Lost / Found Notice
            </button>
          ) : (
            <Link className="btn btn-navy" to="/login">
              Sign in to Publish Notice
            </Link>
          )}
        </div>
      </div>

      {verifiedForMeCount > 0 && (
        <div className="alert alert-success" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <BellRing size={18} />
          <span>
            <strong>You are verified!</strong> You have {verifiedForMeCount} verified item(s) ready for pickup — open
            the item below to view the finder&apos;s full phone number and confirm receipt after collecting your item.
          </span>
        </div>
      )}

      {notice && <div className="alert alert-success">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Filter bar */}
      <div className="filter-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: "1.4", minWidth: 220 }}>
          <Search size={16} color="#6b7c8c" />
          <input
            type="text"
            className="form-control"
            placeholder="Search items, locations, descriptions..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>

        <select
          className="form-control"
          value={filters.type}
          onChange={(e) => setFilters({ ...filters, type: e.target.value })}
        >
          <option value="All">All Types (Lost &amp; Found)</option>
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
        <div className="card">Loading notices...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <PackageSearch size={32} color="#142b45" style={{ marginBottom: 8 }} />
          <h3>No Lost &amp; Found notices match your filter</h3>
          <p>Check back later or publish a new lost or found notice.</p>
        </div>
      ) : viewMode === "map" ? (
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <strong style={{ fontSize: 13 }}>
              GEOLOCATED LOST &amp; FOUND ({items.filter((i) => i.coordinates?.lat != null).length} MAPPED)
            </strong>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Click any pin to track where the item was lost or found
            </span>
          </div>
          <MapView
            height={440}
            markers={items
              .filter((i) => i.coordinates?.lat != null && i.coordinates?.lng != null)
              .map((i) => ({
                id: i._id,
                lat: i.coordinates.lat,
                lng: i.coordinates.lng,
                title: `[${i.type}] ${i.title}`,
                subtitle: `${i.category} • ${i.location}`,
                badge: i.status,
                color: i.type === "Lost" ? "#bd3434" : "#287c75"
              }))}
          />
        </div>
      ) : (
        <div className="grid-3">
          {items.map((item) => (
            <article key={item._id} className="card" style={{ display: "flex", flexDirection: "column" }}>
              {item.image && <img src={getAssetUrl(item.image)} alt={item.title} className="img-thumb" />}
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                <span className={`badge ${item.type === "Lost" ? "badge-high" : "badge-verified"}`}>
                  {item.type} Item
                </span>
                <StatusBadge status={item.status} />
              </div>
              {item.myClaim?.status === "Verified" && !item.myClaim?.ownerConfirmedReceipt && (
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#1b6059",
                    background: "#e8f5f3",
                    padding: "6px 10px",
                    borderRadius: 6,
                    marginBottom: 8
                  }}
                >
                  ✓ Verified! Finder contact unlocked — open to confirm receipt
                </div>
              )}
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-light)", marginBottom: 4 }}>
                {item.category}
              </span>
              <h3 style={{ fontSize: "18px", marginBottom: 8 }}>{item.title}</h3>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: 1.6, flex: 1, marginBottom: 12 }}>
                {item.description.length > 130 ? `${item.description.slice(0, 130)}...` : item.description}
              </p>
              <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: 12 }}>
                <div>
                  <MapPin size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  {item.location}
                  {item.coordinates?.lat != null && (
                    <span style={{ color: "var(--teal)", fontWeight: 600 }}>
                      {" "}
                      ({item.coordinates.lat.toFixed(3)}, {item.coordinates.lng.toFixed(3)})
                    </span>
                  )}
                </div>
                <div style={{ marginTop: 4, color: "var(--text-light)" }}>
                  Date: {formatDate(item.date)} • Claims: {item.claimCount || 0}
                </div>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => openItemDetails(item._id)}>
                {item.myClaim?.status === "Verified" ? "View Finder Contact / Confirm Receipt" : "View Details / Claim"}
              </button>
            </article>
          ))}
        </div>
      )}

      {/* Create Notice Modal */}
      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Publish Lost or Found Notice</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowCreate(false)}>
                <X size={16} />
              </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleCreateSubmit} className="form-grid">
              <div className="form-group full">
                <label className="form-label">Item Name / Title *</label>
                <input
                  type="text"
                  className="form-control"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  placeholder="e.g., Black Leather Wallet / Medical Bag"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Notice Type *</label>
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
                <label className="form-label">Item Category *</label>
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
                  placeholder="Where it was lost or found"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Date *</label>
                <input
                  type="date"
                  className="form-control"
                  value={createForm.date}
                  onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                  required
                />
              </div>

              <div className="form-group full">
                <label className="form-label">
                  Contact Phone Number (10 digits — masked until you verify the owner) *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  className="form-control"
                  value={createForm.contact}
                  onChange={(e) => setCreateForm({ ...createForm, contact: sanitizePhoneInput(e.target.value) })}
                  placeholder="9876543210"
                  required
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Authentic Verification Question / Hint (recommended)</label>
                <input
                  type="text"
                  className="form-control"
                  value={createForm.verificationHint}
                  onChange={(e) => setCreateForm({ ...createForm, verificationHint: e.target.value })}
                  placeholder="e.g., What name is on the ID card or what unique sticker is inside?"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Latitude (optional)</label>
                <input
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
                <label className="form-label">Longitude (optional)</label>
                <input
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
                  <label className="form-label">Pin Location on Map (click map or use GPS)</label>
                  <button type="button" className="btn btn-outline btn-sm" onClick={detectMyLocation}>
                    <LocateFixed size={14} /> Use My Current Location
                  </button>
                </div>
                {gpsNotice && (
                  <div style={{ fontSize: 12, color: "var(--teal)", fontWeight: 600 }}>{gpsNotice}</div>
                )}
                <MapView
                  height={200}
                  pickerCoords={pickerCoords}
                  onPick={(picked) => {
                    setLatInput(String(picked.lat));
                    setLngInput(String(picked.lng));
                    setGpsNotice(`Pinned on map: ${picked.lat}, ${picked.lng}`);
                  }}
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Description (avoid revealing private identifying numbers) *</label>
                <textarea
                  className="form-control"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  required
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Optional Photograph</label>
                <label
                  style={{
                    border: "1px dashed #b9c6d2",
                    borderRadius: "var(--radius)",
                    padding: 12,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                    fontSize: 13
                  }}
                >
                  <Upload size={16} color="#287c75" />
                  <span>{createImage ? createImage.name : "Upload item photo (JPEG, PNG, WebP)"}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    style={{ display: "none" }}
                    onChange={(e) => setCreateImage(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <div className="form-group full">
                <button type="submit" className="btn btn-navy" disabled={submitting}>
                  {submitting ? "Publishing..." : "Publish Notice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail, Verification, Unmasked Contact & Receipt Confirmation Modal */}
      {selectedItem && (
        <div className="modal-backdrop" onClick={() => setSelectedItem(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
                  <span className={`badge ${selectedItem.type === "Lost" ? "badge-high" : "badge-verified"}`}>
                    {selectedItem.type}
                  </span>
                  <StatusBadge status={selectedItem.status} />
                </div>
                <h3>{selectedItem.title}</h3>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedItem(null)}>
                <X size={16} />
              </button>
            </div>

            {notice && <div className="alert alert-success">{notice}</div>}
            {error && <div className="alert alert-error">{error}</div>}

            {selectedItem.image && (
              <img
                src={getAssetUrl(selectedItem.image)}
                alt={selectedItem.title}
                style={{ width: "100%", maxHeight: 240, objectFit: "cover", borderRadius: "var(--radius)", marginBottom: 14 }}
              />
            )}

            <div style={{ fontSize: "14px", lineHeight: 1.65, marginBottom: 16 }}>
              <p style={{ marginTop: 0 }}>{selectedItem.description}</p>
              <div>
                <strong>Category:</strong> {selectedItem.category}
              </div>
              <div>
                <strong>Location:</strong> {selectedItem.location}
              </div>
              <div>
                <strong>Date:</strong> {formatDate(selectedItem.date)}
              </div>
              <div>
                <strong>Posted By:</strong> {selectedItem.postedBy?.name || "Community Member"}
              </div>
              <div style={{ marginTop: 6 }}>
                <strong>Finder / Poster Contact:</strong>{" "}
                {selectedItem.contactProtected ? (
                  <span style={{ color: "var(--text-muted)" }}>{selectedItem.contact}</span>
                ) : (
                  <a
                    href={`tel:${selectedItem.contact}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      color: "var(--teal-dark)",
                      fontWeight: 700,
                      textDecoration: "underline"
                    }}
                  >
                    <Phone size={14} /> {selectedItem.contact}
                  </a>
                )}
              </div>
              {selectedItem.verificationHint && (
                <div className="alert alert-info" style={{ marginTop: 12, marginBottom: 0 }}>
                  <strong>Verification Question / Hint:</strong> {selectedItem.verificationHint}
                </div>
              )}
            </div>

            {/* Interactive Map if Coordinates Exist */}
            {selectedItem.coordinates?.lat != null && selectedItem.coordinates?.lng != null && (
              <div style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <strong style={{ fontSize: 13 }}>
                    <MapPin size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                    Coordinates: {selectedItem.coordinates.lat}, {selectedItem.coordinates.lng}
                  </strong>
                  <a
                    href={`https://www.google.com/maps?q=${selectedItem.coordinates.lat},${selectedItem.coordinates.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline btn-sm"
                  >
                    <ExternalLink size={13} /> Track on Google Maps
                  </a>
                </div>
                <MapView
                  height={190}
                  markers={[
                    {
                      id: selectedItem._id,
                      lat: selectedItem.coordinates.lat,
                      lng: selectedItem.coordinates.lng,
                      title: selectedItem.title,
                      subtitle: selectedItem.location,
                      badge: selectedItem.status,
                      color: selectedItem.type === "Lost" ? "#bd3434" : "#287c75"
                    }
                  ]}
                />
              </div>
            )}

            {/* Verified Handover Receipt Summary (visible once confirmed) */}
            {selectedItem.verifiedSummary?.ownerConfirmedReceipt && (
              <div className="alert alert-success" style={{ marginBottom: 16 }}>
                <strong>✓ Handover &amp; Receipt Verified by {selectedItem.verifiedSummary.claimantName}:</strong>
                <div style={{ marginTop: 4 }}>&ldquo;{selectedItem.verifiedSummary.ownerReceiptNote}&rdquo;</div>
                {selectedItem.verifiedSummary.receivedAt && (
                  <div style={{ fontSize: 12, marginTop: 4 }}>
                    Confirmed on {formatDateTime(selectedItem.verifiedSummary.receivedAt)}
                  </div>
                )}
              </div>
            )}

            {/* Founder / Owner or Admin Controls */}
            {(selectedItem.isOwner || isAdmin) && (
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14, marginBottom: 16 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                  {selectedItem.status !== "Recovered" && (
                    <button
                      type="button"
                      className="btn btn-teal btn-sm"
                      onClick={() => handleMarkRecovered(selectedItem._id)}
                    >
                      <CheckCircle2 size={15} /> Mark as Recovered
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    onClick={() => handleDelete(selectedItem._id)}
                  >
                    <Trash2 size={15} /> Delete Notice
                  </button>
                </div>

                <h4 style={{ fontSize: 15, marginBottom: 10 }}>
                  <ShieldCheck size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
                  Ownership Verification Claims ({selectedItem.claims?.length || 0})
                </h4>
                {!selectedItem.claims || selectedItem.claims.length === 0 ? (
                  <p style={{ fontSize: 13, color: "var(--text-muted)" }}>No claims submitted yet.</p>
                ) : (
                  <div style={{ display: "grid", gap: 10 }}>
                    {selectedItem.claims.map((claim) => (
                      <div
                        key={claim._id}
                        style={{
                          padding: 12,
                          background: "var(--bg)",
                          borderRadius: "var(--radius)",
                          border: "1px solid var(--border-light)"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                          <strong>{claim.claimantName}</strong>
                          <StatusBadge status={claim.status} />
                        </div>
                        <div style={{ fontSize: 13, marginBottom: 4 }}>
                          <strong>Authentic Proof:</strong> {claim.proofDetails}
                        </div>
                        {claim.verificationAnswer && (
                          <div style={{ fontSize: 13, marginBottom: 4 }}>
                            <strong>Verification Answer:</strong> {claim.verificationAnswer}
                          </div>
                        )}
                        <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>
                          <strong>Claimant Phone:</strong> {claim.claimantContact}
                        </div>
                        {claim.ownerConfirmedReceipt && (
                          <div style={{ fontSize: 12, color: "#1b6059", fontWeight: 700, marginBottom: 6 }}>
                            ✓ Owner confirmed receipt: &ldquo;{claim.ownerReceiptNote}&rdquo;
                          </div>
                        )}
                        {claim.status === "Pending" && (
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="btn btn-teal btn-sm"
                              disabled={reviewingClaimId === claim._id}
                              onClick={() => handleVerifyClaim(claim._id, "Verified")}
                            >
                              {reviewingClaimId === claim._id ? "Verifying..." : "Verify Owner & Share Contact"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              disabled={reviewingClaimId === claim._id}
                              onClick={() => handleVerifyClaim(claim._id, "Rejected")}
                            >
                              {reviewingClaimId === claim._id ? "Processing..." : "Reject Claim"}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Non-owner Claim & Verified Receipt Confirmation Section */}
            {!selectedItem.isOwner && (
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                {selectedItem.myClaim?.status === "Verified" ? (
                  <div>
                    <div className="alert alert-success">
                      <strong>You are verified as the owner!</strong>
                      <div style={{ marginTop: 4 }}>
                        Finder&apos;s Contact Phone:{" "}
                        <a href={`tel:${selectedItem.contact}`} style={{ fontWeight: 800, textDecoration: "underline" }}>
                          {selectedItem.contact}
                        </a>
                      </div>
                    </div>

                    {selectedItem.myClaim.ownerConfirmedReceipt ? (
                      <div className="alert alert-info" style={{ marginBottom: 0 }}>
                        <strong>Your Receipt Response:</strong> &ldquo;{selectedItem.myClaim.ownerReceiptNote}&rdquo;
                      </div>
                    ) : (
                      <form onSubmit={handleConfirmReceipt} className="form-grid" style={{ gridTemplateColumns: "1fr" }}>
                        <div className="form-group">
                          <label className="form-label">
                            Confirm After Obtaining Item (sends verification response to founder) *
                          </label>
                          <textarea
                            className="form-control"
                            style={{ minHeight: 80 }}
                            value={receiptNote}
                            onChange={(e) => setReceiptNote(e.target.value)}
                            placeholder="e.g., I verify that I met the finder and received my item safely."
                            required
                            minLength={5}
                          />
                        </div>
                        <button type="submit" className="btn btn-teal">
                          <CheckCircle2 size={16} /> Confirm I Received the Product
                        </button>
                      </form>
                    )}
                  </div>
                ) : selectedItem.status === "Recovered" ? (
                  <p style={{ fontSize: 13, color: "var(--text-muted)", margin: 0 }}>
                    This item has already been recovered and confirmed by its owner.
                  </p>
                ) : (
                  <>
                    <h4 style={{ fontSize: 15, marginBottom: 8 }}>Claim / Verify Ownership</h4>
                    {!isAuthenticated ? (
                      <div className="alert alert-info">
                        Please <Link to="/login" style={{ fontWeight: 700, textDecoration: "underline" }}>sign in</Link> to
                        submit authentic ownership verification details.
                      </div>
                    ) : selectedItem.myClaim ? (
                      <div className="alert alert-info" style={{ marginBottom: 0 }}>
                        Your claim status: <strong>{selectedItem.myClaim.status}</strong>
                        {selectedItem.myClaim.status === "Pending" &&
                          " — Waiting for the finder to verify your proof. Once verified, you will be notified and see their full contact number."}
                      </div>
                    ) : selectedItem.status === "Verified" ? (
                      <div className="alert alert-info" style={{ marginBottom: 0 }}>
                        Another claimant has already been verified for this item and is completing pickup.
                      </div>
                    ) : (
                      <form onSubmit={handleClaimSubmit} className="form-grid" style={{ gridTemplateColumns: "1fr" }}>
                        <div className="form-group">
                          <label className="form-label">Authentic Ownership Proof Details (min 10 chars) *</label>
                          <textarea
                            className="form-control"
                            value={claimForm.proofDetails}
                            onChange={(e) => setClaimForm({ ...claimForm, proofDetails: e.target.value })}
                            placeholder="Describe unique marks, contents, serial number, purchase details, or exact place/time lost..."
                            minLength={10}
                            required
                          />
                        </div>
                        {selectedItem.verificationHint && (
                          <div className="form-group">
                            <label className="form-label">
                              Answer to Finder&apos;s Verification Question ({selectedItem.verificationHint}) *
                            </label>
                            <input
                              type="text"
                              className="form-control"
                              value={claimForm.verificationAnswer}
                              onChange={(e) => setClaimForm({ ...claimForm, verificationAnswer: e.target.value })}
                              placeholder="Enter the exact answer..."
                              required
                            />
                          </div>
                        )}
                        <div className="form-group">
                          <label className="form-label">Your Contact Phone Number (10 digits only) *</label>
                          <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            pattern="[0-9]{10}"
                            className="form-control"
                            value={claimForm.claimantContact}
                            onChange={(e) =>
                              setClaimForm({ ...claimForm, claimantContact: sanitizePhoneInput(e.target.value) })
                            }
                            placeholder="9876543210"
                            required
                          />
                        </div>
                        <button type="submit" className="btn btn-navy">
                          Submit Authentic Claim
                        </button>
                      </form>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

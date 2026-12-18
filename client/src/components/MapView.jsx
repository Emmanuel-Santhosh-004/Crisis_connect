import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER = [10.015, 76.31]; // Regional default center (Kochi / Kerala)

function makePinIcon(color = "#bd3434", label = "") {
  const safeColor = color || "#bd3434";
  const svg = `<svg width="28" height="36" viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 0C6.27 0 0 6.27 0 14c0 9.6 14 22 14 22s14-12.4 14-22C28 6.27 21.73 0 14 0z" fill="${safeColor}" stroke="#ffffff" stroke-width="2"/>
    <circle cx="14" cy="13.5" r="5" fill="#ffffff"/>
    ${label ? `<text x="14" y="16" text-anchor="middle" font-size="8" font-weight="700" fill="${safeColor}">${label}</text>` : ""}
  </svg>`;
  return L.divIcon({
    className: "cc-leaflet-pin",
    html: svg,
    iconSize: [28, 36],
    iconAnchor: [14, 36],
    popupAnchor: [0, -34]
  });
}

export default function MapView({
  markers = [],
  center = DEFAULT_CENTER,
  zoom = 12,
  height = 340,
  pickerCoords = null,
  onPick = null
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: false
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Click-to-pick listener
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !onPick) return undefined;

    function handleClick(e) {
      onPick({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6))
      });
    }

    map.on("click", handleClick);
    return () => map.off("click", handleClick);
  }, [onPick]);

  // Render markers & picker pin
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (pickerCoords && Number.isFinite(pickerCoords.lat) && Number.isFinite(pickerCoords.lng)) {
      const m = L.marker([pickerCoords.lat, pickerCoords.lng], {
        icon: makePinIcon("#bd3434")
      }).addTo(group);
      m.bindPopup(`Selected Location<br/>${pickerCoords.lat.toFixed(4)}, ${pickerCoords.lng.toFixed(4)}`);
      map.setView([pickerCoords.lat, pickerCoords.lng], Math.max(map.getZoom(), 13));
      return;
    }

    const validMarkers = markers.filter(
      (item) => item.lat !== null && item.lng !== null && Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lng))
    );

    validMarkers.forEach((item) => {
      const lat = Number(item.lat);
      const lng = Number(item.lng);
      const marker = L.marker([lat, lng], {
        icon: makePinIcon(item.color || "#287c75")
      }).addTo(group);

      const container = document.createElement("div");
      container.style.minWidth = "170px";

      const titleEl = document.createElement("strong");
      titleEl.textContent = item.title || "Location";
      titleEl.style.display = "block";
      titleEl.style.marginBottom = "4px";
      container.appendChild(titleEl);

      if (item.subtitle) {
        const subEl = document.createElement("div");
        subEl.textContent = item.subtitle;
        subEl.style.fontSize = "12px";
        subEl.style.color = "#53585f";
        subEl.style.marginBottom = "6px";
        container.appendChild(subEl);
      }

      if (item.badge) {
        const badgeEl = document.createElement("div");
        badgeEl.textContent = item.badge;
        badgeEl.style.fontSize = "11px";
        badgeEl.style.fontWeight = "700";
        badgeEl.style.color = item.color || "#14171a";
        badgeEl.style.marginBottom = "8px";
        container.appendChild(badgeEl);
      }

      if (item.link) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "View Details →";
        btn.style.cssText =
          "background:#14171a;color:#fff;border:none;border-radius:4px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;";
        btn.onclick = () => navigate(item.link);
        container.appendChild(btn);
      }

      marker.bindPopup(container);
    });

    if (validMarkers.length === 1) {
      map.setView([Number(validMarkers[0].lat), Number(validMarkers[0].lng)], 14);
    } else if (validMarkers.length > 1) {
      const bounds = L.latLngBounds(validMarkers.map((m) => [Number(m.lat), Number(m.lng)]));
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
  }, [markers, pickerCoords, navigate]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height,
        borderRadius: 10,
        border: "1px solid var(--border)",
        overflow: "hidden",
        zIndex: 1
      }}
    />
  );
}

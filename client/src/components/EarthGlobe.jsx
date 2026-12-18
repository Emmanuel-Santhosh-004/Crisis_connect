import { useEffect, useRef, useState } from "react";

// Refined world continent silhouettes ([longitude, latitude] in degrees)
// Rendered onto an offscreen equirectangular canvas and sampled via inverse spherical projection
// so coastlines are 100% glitch-free at all rotation angles.
const CONTINENT_SILHOUETTES = [
  // North & Central America
  [
    [-168, 65], [-161, 70], [-145, 71], [-130, 70], [-115, 73], [-98, 72], [-83, 68],
    [-77, 62], [-66, 59], [-56, 52], [-60, 46], [-67, 45], [-70, 42], [-75, 38],
    [-76, 35], [-81, 31], [-80, 25], [-82, 25], [-83, 29], [-89, 30], [-95, 29],
    [-97, 26], [-96, 20], [-90, 21], [-87, 21], [-88, 16], [-84, 15], [-83, 10],
    [-78, 8], [-80, 7], [-85, 10], [-92, 14], [-102, 18], [-106, 23], [-110, 24],
    [-114, 31], [-117, 32], [-121, 35], [-124, 41], [-124, 48], [-131, 55], [-141, 60],
    [-152, 60], [-162, 55], [-166, 60], [-168, 65]
  ],
  // Caribbean Islands
  [
    [-85, 22], [-79, 23], [-74, 20], [-77, 20], [-83, 21], [-85, 22]
  ],
  // Greenland
  [
    [-51, 60], [-43, 60], [-36, 65], [-22, 70], [-18, 77], [-25, 82], [-48, 82],
    [-64, 78], [-67, 74], [-56, 70], [-52, 64], [-51, 60]
  ],
  // South America
  [
    [-78, 9], [-72, 12], [-63, 10], [-52, 5], [-49, 0], [-41, -3], [-35, -6],
    [-38, -13], [-40, -21], [-46, -24], [-49, -29], [-53, -34], [-58, -38],
    [-65, -42], [-67, -50], [-69, -55], [-74, -52], [-75, -44], [-72, -36],
    [-71, -29], [-70, -18], [-77, -12], [-81, -5], [-79, 2], [-78, 9]
  ],
  // UK & Ireland
  [
    [-6, 50], [-5, 54], [-6, 58], [-2, 58], [1, 53], [1, 51], [-3, 50], [-6, 50]
  ],
  // Eurasia (Europe + Middle East + Asia + India + SE Asia)
  [
    [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [8, 57], [12, 56],
    [10, 59], [5, 61], [11, 65], [19, 70], [28, 71], [34, 69], [44, 67], [58, 69],
    [68, 70], [85, 73], [105, 76], [135, 72], [160, 70], [178, 67], [170, 64],
    [162, 59], [154, 53], [142, 52], [135, 44], [129, 40], [129, 35], [126, 38],
    [122, 39], [119, 36], [122, 31], [120, 25], [114, 22], [107, 21], [109, 13],
    [104, 10], [103, 2], [100, 12], [97, 16], [93, 20], [90, 22], [86, 20],
    [80, 13], [77, 8], [72, 20], [68, 23], [61, 25], [56, 26], [51, 29],
    [56, 25], [59, 22], [54, 17], [44, 13], [38, 22], [35, 31], [36, 37],
    [28, 41], [24, 38], [22, 37], [19, 40], [16, 40], [18, 38], [12, 42],
    [9, 44], [5, 43], [3, 41], [-5, 36], [-9, 37]
  ],
  // Africa
  [
    [-6, 36], [10, 37], [12, 33], [24, 32], [32, 31], [35, 27], [38, 21],
    [43, 12], [51, 12], [49, 4], [41, -2], [40, -11], [35, -18], [35, -24],
    [28, -33], [18, -34], [15, -26], [12, -16], [12, -6], [9, 4], [2, 6],
    [-8, 5], [-13, 8], [-17, 15], [-16, 21], [-12, 27], [-6, 35], [-6, 36]
  ],
  // Madagascar
  [
    [44, -25], [47, -25], [50, -15], [49, -12], [45, -16], [44, -22], [44, -25]
  ],
  // Japan
  [
    [130, 32], [135, 34], [140, 36], [142, 41], [145, 44], [140, 42], [136, 37], [130, 32]
  ],
  // Indonesia / Java & Sumatra
  [
    [96, 5], [104, -2], [106, -6], [114, -8], [110, -7], [101, -3], [96, 5]
  ],
  // Borneo
  [
    [109, 1], [115, 5], [118, 2], [117, -3], [111, -3], [109, 1]
  ],
  // Australia
  [
    [114, -22], [122, -17], [131, -12], [136, -12], [138, -16], [142, -11],
    [146, -18], [153, -26], [151, -33], [148, -38], [140, -38], [135, -34],
    [129, -32], [121, -34], [115, -34], [114, -27], [114, -22]
  ],
  // New Zealand
  [
    [167, -46], [172, -43], [177, -37], [174, -36], [171, -41], [167, -46]
  ],
  // Antarctica clean southern band
  [
    [-180, -74], [-150, -76], [-120, -73], [-90, -72], [-65, -67], [-45, -74],
    [-15, -71], [20, -70], [60, -68], [95, -68], [135, -68], [170, -73],
    [180, -74], [180, -90], [-180, -90], [-180, -74]
  ]
];

const LOCATION_HUBS = [
  { name: "New Delhi", lon: 77.2, lat: 28.6, kind: "alert" },
  { name: "Mumbai", lon: 72.8, lat: 19.1, kind: "volunteer" },
  { name: "Bengaluru", lon: 77.6, lat: 13.0, kind: "volunteer" },
  { name: "London", lon: -0.1, lat: 51.5, kind: "volunteer" },
  { name: "Nairobi", lon: 36.8, lat: -1.3, kind: "alert" },
  { name: "Tokyo", lon: 139.7, lat: 35.7, kind: "volunteer" },
  { name: "New York", lon: -74.0, lat: 40.7, kind: "alert" },
  { name: "Sydney", lon: 151.2, lat: -33.9, kind: "volunteer" },
  { name: "Sao Paulo", lon: -46.6, lat: -23.5, kind: "alert" }
];

const HUB_CONNECTIONS = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 5],
  [3, 4],
  [3, 6],
  [5, 7],
  [4, 2],
  [6, 8]
];

const DEG2RAD = Math.PI / 180;
const MAP_W = 1024;
const MAP_H = 512;

function parseHexColor(hex) {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [226, 232, 240];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function latLonToVec3(lonDeg, latDeg) {
  const lat = latDeg * DEG2RAD;
  const lon = lonDeg * DEG2RAD;
  const cosLat = Math.cos(lat);
  return {
    x: cosLat * Math.sin(lon),
    y: Math.sin(lat),
    z: cosLat * Math.cos(lon)
  };
}

function rotatePoint(p, yaw, pitch) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;

  const cosX = Math.cos(pitch);
  const sinX = Math.sin(pitch);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = p.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

function buildArcPoints(a, b, steps = 32) {
  const va = latLonToVec3(a.lon, a.lat);
  const vb = latLonToVec3(b.lon, b.lat);
  const dot = Math.max(-1, Math.min(1, va.x * vb.x + va.y * vb.y + va.z * vb.z));
  const omega = Math.acos(dot);
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    if (omega < 0.001) {
      pts.push(va);
    } else {
      const sinO = Math.sin(omega);
      const s0 = Math.sin((1 - t) * omega) / sinO;
      const s1 = Math.sin(t * omega) / sinO;
      const lift = 1 + Math.sin(t * Math.PI) * 0.1;
      pts.push({
        x: (s0 * va.x + s1 * vb.x) * lift,
        y: (s0 * va.y + s1 * vb.y) * lift,
        z: (s0 * va.z + s1 * vb.z) * lift
      });
    }
  }
  return pts;
}

function buildEquirectLandMask() {
  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = MAP_W;
  mapCanvas.height = MAP_H;
  const mctx = mapCanvas.getContext("2d");
  mctx.clearRect(0, 0, MAP_W, MAP_H);
  mctx.fillStyle = "#ffffff";

  for (const poly of CONTINENT_SILHOUETTES) {
    mctx.beginPath();
    for (let i = 0; i < poly.length; i += 1) {
      const [lon, lat] = poly[i];
      const x = ((lon + 180) / 360) * MAP_W;
      const y = ((90 - lat) / 180) * MAP_H;
      if (i === 0) mctx.moveTo(x, y);
      else mctx.lineTo(x, y);
    }
    mctx.closePath();
    mctx.fill();
  }

  const img = mctx.getImageData(0, 0, MAP_W, MAP_H).data;
  const alphaMask = new Uint8Array(MAP_W * MAP_H);
  for (let i = 0; i < MAP_W * MAP_H; i += 1) {
    alphaMask[i] = img[i * 4 + 3];
  }
  return alphaMask;
}

function drawLocationPin(ctx, x, y, color, coreColor, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;

  // Surface anchor ring
  ctx.beginPath();
  ctx.arc(x, y, 2.3, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  // Crisp minimalist teardrop map pin anchored at (x, y)
  const r = 4.2;
  const headY = y - 8.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - r * 1.05, y - 4.2, x - r, headY + 0.6, x - r, headY);
  ctx.arc(x, headY, r, Math.PI, 0, false);
  ctx.bezierCurveTo(x + r, headY + 0.6, x + r * 1.05, y - 4.2, x, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  // Pin center cutout
  ctx.beginPath();
  ctx.arc(x, headY, 1.55, 0, Math.PI * 2);
  ctx.fillStyle = coreColor;
  ctx.fill();

  ctx.restore();
}

export default function EarthGlobe({
  size = 296,
  strokeColor = "rgba(232, 236, 240, 0.52)",
  fillColor = "#dce3ea",
  gridColor = "rgba(220, 228, 236, 0.24)",
  sphereBg = "#1a1e23",
  pinCoreColor = "#14171a",
  className = ""
}) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    yaw: -0.95,
    pitch: 0.22,
    velYaw: 0.0022,
    dragging: false,
    lastX: 0,
    lastY: 0,
    pulsePhase: 0
  });
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const landMask = buildEquirectLandMask();
    const [fillR, fillG, fillB] = parseHexColor(fillColor);

    const hubVectors = LOCATION_HUBS.map((hub) => ({
      ...hub,
      vec: latLonToVec3(hub.lon, hub.lat)
    }));

    const arcPaths = HUB_CONNECTIONS.map(([i, j]) => ({
      points: buildArcPoints(LOCATION_HUBS[i], LOCATION_HUBS[j], 34),
      kind: LOCATION_HUBS[j].kind
    }));

    const BUF_SIZE = 320;
    const BUF_CENTER = BUF_SIZE / 2;
    const BUF_RADIUS = BUF_SIZE * 0.43;
    const sphereCanvas = document.createElement("canvas");
    sphereCanvas.width = BUF_SIZE;
    sphereCanvas.height = BUF_SIZE;
    const sctx = sphereCanvas.getContext("2d");
    const sphereImg = sctx.createImageData(BUF_SIZE, BUF_SIZE);
    const spherePixels = sphereImg.data;

    const insideIndices = [];
    const insideNx = [];
    const insideNy = [];
    const insideNz = [];
    const insideRimAlpha = [];

    for (let py = 0; py < BUF_SIZE; py += 1) {
      for (let px = 0; px < BUF_SIZE; px += 1) {
        const dx = px + 0.5 - BUF_CENTER;
        const dy = py + 0.5 - BUF_CENTER;
        const distSq = dx * dx + dy * dy;
        const maxR = BUF_RADIUS + 0.8;
        if (distSq <= maxR * maxR) {
          const dist = Math.sqrt(distSq);
          const rimAlpha = Math.max(0, Math.min(1, BUF_RADIUS + 0.5 - dist));
          const nx = dx / BUF_RADIUS;
          const ny = -dy / BUF_RADIUS;
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          insideIndices.push((py * BUF_SIZE + px) * 4);
          insideNx.push(nx);
          insideNy.push(ny);
          insideNz.push(nz);
          insideRimAlpha.push(rimAlpha);
        }
      }
    }

    let rafId = 0;

    function drawFrame() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const displayWidth = canvas.clientWidth || size;
      const displayHeight = canvas.clientHeight || size;

      if (
        canvas.width !== Math.round(displayWidth * dpr) ||
        canvas.height !== Math.round(displayHeight * dpr)
      ) {
        canvas.width = Math.round(displayWidth * dpr);
        canvas.height = Math.round(displayHeight * dpr);
      }

      const cx = displayWidth / 2;
      const cy = displayHeight / 2;
      const radius = Math.min(displayWidth, displayHeight) * 0.43;
      const { yaw, pitch, pulsePhase } = stateRef.current;

      // 1. Update offscreen continent silhouette buffer via inverse spherical projection
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const count = insideIndices.length;
      const invTwoPi = 1 / (Math.PI * 2);
      const invPi = 1 / Math.PI;

      for (let i = 0; i < count; i += 1) {
        const nx = insideNx[i];
        const ny = insideNy[i];
        const nz = insideNz[i];

        const y1 = ny * cosP + nz * sinP;
        const z1 = -ny * sinP + nz * cosP;
        const lon = Math.atan2(nx, z1) - yaw;

        let uNorm = (lon * invTwoPi + 0.5) % 1;
        if (uNorm < 0) uNorm += 1;
        const clampedY = y1 > 1 ? 1 : y1 < -1 ? -1 : y1;
        const vNorm = 0.5 - Math.asin(clampedY) * invPi;

        const fx = uNorm * (MAP_W - 1);
        const fy = vNorm * (MAP_H - 1);
        const x0 = fx | 0;
        const y0 = fy | 0;
        const x1 = x0 + 1 < MAP_W ? x0 + 1 : 0;
        const y1Idx = y0 + 1 < MAP_H ? y0 + 1 : MAP_H - 1;
        const tx = fx - x0;
        const ty = fy - y0;

        const a00 = landMask[y0 * MAP_W + x0];
        const a10 = landMask[y0 * MAP_W + x1];
        const a01 = landMask[y1Idx * MAP_W + x0];
        const a11 = landMask[y1Idx * MAP_W + x1];
        const top = a00 + (a10 - a00) * tx;
        const bot = a01 + (a11 - a01) * tx;
        const landAlpha = (top + (bot - top) * ty) * insideRimAlpha[i];

        const idx = insideIndices[i];
        spherePixels[idx] = fillR;
        spherePixels[idx + 1] = fillG;
        spherePixels[idx + 2] = fillB;
        spherePixels[idx + 3] = landAlpha | 0;
      }

      sctx.putImageData(sphereImg, 0, 0);

      // 2. Render clean layered composite onto display canvas
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, displayWidth, displayHeight);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = sphereBg;
      ctx.fill();
      ctx.clip();

      // Vector Latitude & Longitude Graticule
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = Math.max(1, radius * 0.0085);
      ctx.lineCap = "round";

      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let started = false;
        for (let lon = -180; lon <= 180; lon += 3) {
          const rp = rotatePoint(latLonToVec3(lon, lat), yaw, pitch);
          if (rp.z >= -0.01) {
            const sx = cx + rp.x * radius;
            const sy = cy - rp.y * radius;
            if (!started) {
              ctx.moveTo(sx, sy);
              started = true;
            } else {
              ctx.lineTo(sx, sy);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let started = false;
        for (let lat = -88; lat <= 88; lat += 3) {
          const rp = rotatePoint(latLonToVec3(lon, lat), yaw, pitch);
          if (rp.z >= -0.01) {
            const sx = cx + rp.x * radius;
            const sy = cy - rp.y * radius;
            if (!started) {
              ctx.moveTo(sx, sy);
              started = true;
            } else {
              ctx.lineTo(sx, sy);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // Composite crisp rasterized continents
      const scale = Math.min(displayWidth, displayHeight) / BUF_SIZE;
      const drawW = BUF_SIZE * scale;
      const drawH = BUF_SIZE * scale;
      ctx.drawImage(sphereCanvas, cx - drawW / 2, cy - drawH / 2, drawW, drawH);

      ctx.restore();

      // 3. Outer architectural ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(1.6, radius * 0.014);
      ctx.strokeStyle = strokeColor;
      ctx.stroke();

      // 4. Connecting Great-Circle Arcs & Traveling Pulses (drawn after rim so elevated arcs stay crisp)
      arcPaths.forEach((arc, idx) => {
        const projPts = arc.points.map((v) => rotatePoint(v, yaw, pitch));
        ctx.beginPath();
        let started = false;
        for (const rp of projPts) {
          if (rp.z >= 0.02) {
            const sx = cx + rp.x * radius;
            const sy = cy - rp.y * radius;
            if (!started) {
              ctx.moveTo(sx, sy);
              started = true;
            } else {
              ctx.lineTo(sx, sy);
            }
          } else {
            started = false;
          }
        }
        ctx.lineWidth = 1.35;
        ctx.strokeStyle =
          arc.kind === "alert" ? "rgba(239, 83, 80, 0.72)" : "rgba(82, 209, 196, 0.72)";
        ctx.stroke();

        // Traveling connection signal dot
        const tIdx = Math.floor(((pulsePhase * 0.45 + idx * 0.27) % 1) * (projPts.length - 1));
        const pkt = projPts[tIdx];
        if (pkt && pkt.z > 0.08) {
          ctx.beginPath();
          ctx.arc(cx + pkt.x * radius, cy - pkt.y * radius, 2.3, 0, Math.PI * 2);
          ctx.fillStyle = arc.kind === "alert" ? "#ff8a80" : "#9af3ea";
          ctx.fill();
        }
      });

      // 5. Location Pin Symbols on Front Hemisphere
      for (const hub of hubVectors) {
        const rp = rotatePoint(hub.vec, yaw, pitch);
        if (rp.z <= 0.04) continue;
        const alpha = Math.min(1, (rp.z - 0.04) / 0.22);
        const sx = cx + rp.x * radius;
        const sy = cy - rp.y * radius;
        const pinColor = hub.kind === "alert" ? "#ef5350" : "#52d1c4";
        drawLocationPin(ctx, sx, sy, pinColor, pinCoreColor, alpha);
      }
    }

    function tick() {
      const s = stateRef.current;
      if (!s.dragging && !prefersReducedMotion) {
        s.yaw += s.velYaw;
        s.velYaw += (0.0022 - s.velYaw) * 0.05;
        s.pulsePhase += 0.02;
      }
      drawFrame();
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [size, strokeColor, fillColor, gridColor, sphereBg, pinCoreColor]);

  function handlePointerDown(e) {
    const s = stateRef.current;
    s.dragging = true;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e) {
    const s = stateRef.current;
    if (!s.dragging) return;
    const dx = e.clientX - s.lastX;
    const dy = e.clientY - s.lastY;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.yaw += dx * 0.008;
    s.pitch = Math.max(-0.85, Math.min(0.85, s.pitch + dy * 0.008));
    s.velYaw = dx * 0.0025;
  }

  function handlePointerUp(e) {
    stateRef.current.dragging = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  return (
    <div className={`earth-globe-wrap ${className}`}>
      <canvas
        ref={canvasRef}
        className={`earth-globe-canvas ${isDragging ? "is-dragging" : ""}`}
        style={{ width: "100%", height: "100%", maxWidth: size, maxHeight: size }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label="Minimalist rotating Earth globe showing connected emergency and volunteer location pins"
        role="img"
      />
    </div>
  );
}

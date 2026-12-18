// Concentric rotating monospaced typography rings for the split-screen Enter gateway
const RING_SPECS = [
  { r: 340, speed: "68s", dir: "normal", opacity: 0.72, text: "CRISIS CONNECT • EMERGENCY COORDINATION • VOLUNTEER DISPATCH • RECOVERY • " },
  { r: 295, speed: "58s", dir: "reverse", opacity: 0.68, text: "VERIFIED INCIDENT ALERTS • STUDENT CORPS • CIVIC RESILIENCE • " },
  { r: 252, speed: "50s", dir: "normal", opacity: 0.64, text: "NCC • NSS • SCOUTS & GUIDES • JUNIOR RED CROSS • CIVIC DESK • " },
  { r: 210, speed: "44s", dir: "reverse", opacity: 0.60, text: "REPORT • VERIFY • DISPATCH • RESPOND • RECOVER • CRISIS CONNECT • " },
  { r: 170, speed: "38s", dir: "normal", opacity: 0.56, text: "PRIVACY-SAFE BELONGINGS RECOVERY • REAL-TIME COORDINATION • " },
  { r: 132, speed: "32s", dir: "reverse", opacity: 0.52, text: "COMMUNITY EMERGENCY NETWORK • RAPID RESPONSE • " },
  { r: 96, speed: "26s", dir: "normal", opacity: 0.48, text: "CRISIS CONNECT • CIVIC HUB • 24/7 • " },
  { r: 62, speed: "20s", dir: "reverse", opacity: 0.44, text: "CRISIS CONNECT • READY • " }
];

export default function OrbitalRingsArt() {
  return (
    <div className="orbital-art-wrap" aria-hidden="true">
      <svg viewBox="-380 -380 760 760" className="orbital-art-svg">
        <defs>
          {RING_SPECS.map((ring, idx) => (
            <path
              key={ring.r}
              id={`orbit-ring-path-${idx}`}
              d={`M 0, -${ring.r} A ${ring.r},${ring.r} 0 1,1 -0.01,-${ring.r} Z`}
            />
          ))}
          <radialGradient id="orbitalMaskGrad" cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="72%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.35" />
          </radialGradient>
        </defs>

        {RING_SPECS.map((ring, idx) => (
          <g
            key={ring.r}
            className="orbital-text-ring"
            style={{
              animationDuration: ring.speed,
              animationDirection: ring.dir
            }}
          >
            <text
              fill="#e4e7eb"
              fillOpacity={ring.opacity}
              fontSize={idx < 3 ? "11.5" : idx < 6 ? "10.5" : "9.5"}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
              fontWeight="500"
              letterSpacing="3.4px"
            >
              <textPath href={`#orbit-ring-path-${idx}`} startOffset="0%">
                {ring.text.repeat(3)}
              </textPath>
            </text>
          </g>
        ))}

        {/* Subtle center cross-hair & core dot */}
        <circle cx="0" cy="0" r="24" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
        <circle cx="0" cy="0" r="4" fill="#52d1c4" />
      </svg>
    </div>
  );
}

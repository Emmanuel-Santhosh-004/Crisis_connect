import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  MapPin,
  PackageSearch,
  Shield,
  ShieldCheck,
  Users
} from "lucide-react";
import { publicApi } from "../services/api";
import { SeverityBadge, StatusBadge } from "../components/StatusBadge";
import SlideshowPanel from "../components/SlideshowPanel";
import EarthGlobe from "../components/EarthGlobe";
import AnimatedNumber from "../components/AnimatedNumber";
import { formatDate } from "../utils/constants";

export default function LandingPage() {
  const [stats, setStats] = useState(null);
  const [recentReports, setRecentReports] = useState([]);

  useEffect(() => {
    publicApi
      .getStats()
      .then((data) => {
        setStats(data.stats);
        setRecentReports(data.recentReports || []);
      })
      .catch(() => {
        // Keep page clean even if API is temporarily offline
      });
  }, []);

  return (
    <div>
      {/* Hero Section — Minimalist Architectural Grid + Rotating Silhouette Earth */}
      <section className="elite-hero">
        <div className="elite-hero-grid-lines" aria-hidden="true" />
        <div className="container elite-hero-layout">
          <div className="elite-hero-copy">
            <div className="elite-kicker">
              <span className="elite-kicker-dot" aria-hidden="true" />
              CIVIC EMERGENCY COORDINATION NETWORK
            </div>

            <h1 className="elite-hero-title">
              When Crisis Strikes, <span>We Connect People.</span>
            </h1>

            <p className="elite-hero-subtitle">
              A disciplined civic platform uniting citizens, organized volunteer wings, and emergency administrators with
              verified dispatch, real-time tracking, and belongings recovery.
            </p>

            <div className="hero-actions">
              <Link className="btn btn-red btn-lg" to="/report-emergency">
                <AlertTriangle size={17} /> Report an Emergency
              </Link>
              <Link className="btn btn-outline btn-lg" to="/volunteers">
                <Users size={17} /> Become a Volunteer
              </Link>
            </div>

            <div className="elite-trust-strip">
              <div className="elite-trust-cell">
                <ShieldCheck size={15} color="#1f6f68" />
                <span>Verified Incident Dispatch</span>
              </div>
              <div className="elite-trust-cell">
                <Users size={15} color="#132536" />
                <span>NCC, NSS, JRC &amp; Scouts</span>
              </div>
              <div className="elite-trust-cell">
                <PackageSearch size={15} color="#bd3434" />
                <span>Privacy-Safe Recovery</span>
              </div>
            </div>
          </div>

          <div className="elite-globe-card">
            <div className="elite-globe-card-head">
              <span className="elite-globe-title">GLOBAL &amp; CIVIC COORDINATION</span>
              <span className="elite-status-chip">
                <span className="elite-status-dot" aria-hidden="true" /> LIVE NETWORK
              </span>
            </div>

            <div className="elite-globe-stage">
              <EarthGlobe
                size={296}
                strokeColor="rgba(232, 236, 240, 0.45)"
                fillColor="#dce3ea"
                gridColor="rgba(220, 228, 236, 0.22)"
                sphereBg="#1a1e23"
                pinCoreColor="#14171a"
              />
            </div>

            <div className="elite-globe-legend">
              <span>
                <i className="elite-legend-dot elite-legend-red" /> Alert Locations
              </span>
              <span>
                <i className="elite-legend-dot elite-legend-teal" /> Connected Hubs
              </span>
              <span className="elite-legend-hint">Drag to inspect</span>
            </div>

            <div className="elite-globe-metrics">
              <div className="elite-metric-cell">
                <strong>
                  <AnimatedNumber value={stats ? stats.activeEmergencies : 0} />
                </strong>
                <span>Active Alerts</span>
              </div>
              <div className="elite-metric-cell">
                <strong>
                  <AnimatedNumber value={stats ? stats.approvedVolunteers : 0} />
                </strong>
                <span>Volunteers</span>
              </div>
              <div className="elite-metric-cell">
                <strong>
                  <AnimatedNumber value={stats ? stats.resolvedReports : 0} />
                </strong>
                <span>Resolved</span>
              </div>
              <div className="elite-metric-cell">
                <strong>
                  <AnimatedNumber value={stats ? stats.recoveredItems : 0} />
                </strong>
                <span>Recovered</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Field Operations Slideshow */}
      <section className="landing-section" style={{ paddingBottom: 0 }}>
        <div className="container">
          <div className="section-head" style={{ marginBottom: 24 }}>
            <div>
              <p className="eyebrow">DISASTER RECOVERY &amp; COMMUNITY SUPPORT</p>
              <h2>Field relief and recovery in action.</h2>
            </div>
            <p>
              Documented field response, shelter coordination, supply logistics, and citizen assistance across
              emergencies.
            </p>
          </div>
          <SlideshowPanel intervalMs={4500} />
        </div>
      </section>

      {/* 1. Platform Overview — Fine Architectural Bento Grid */}
      <section className="landing-section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">PLATFORM ARCHITECTURE</p>
              <h2>In a crisis, no one should face it alone.</h2>
            </div>
            <p>
              Three integrated civic modules designed for speed, verification, and accountability when every minute
              matters.
            </p>
          </div>

          <div className="elite-bento-3">
            <article className="elite-bento-cell">
              <div className="elite-bento-head">
                <div className="elite-icon-square elite-icon-red">
                  <AlertTriangle size={19} />
                </div>
                <span className="elite-index">01 / REPORTING</span>
              </div>
              <h3>Structured Incident Alerts</h3>
              <p>
                Report floods, fires, road accidents, medical emergencies, or missing persons with severity levels,
                exact location, and photo evidence.
              </p>
              <Link to="/emergencies" className="elite-link">
                Browse reports <ArrowUpRight size={15} />
              </Link>
            </article>

            <article className="elite-bento-cell">
              <div className="elite-bento-head">
                <div className="elite-icon-square elite-icon-teal">
                  <Users size={19} />
                </div>
                <span className="elite-index">02 / VOLUNTEERS</span>
              </div>
              <h3>Organized Response Teams</h3>
              <p>
                Unite NCC cadets, NSS units, Scouts &amp; Guides, Junior Red Cross, and local volunteers under
                verified emergency assignments.
              </p>
              <Link to="/volunteers" className="elite-link">
                Join volunteer network <ArrowUpRight size={15} />
              </Link>
            </article>

            <article className="elite-bento-cell">
              <div className="elite-bento-head">
                <div className="elite-icon-square elite-icon-navy">
                  <PackageSearch size={19} />
                </div>
                <span className="elite-index">03 / RECOVERY</span>
              </div>
              <h3>Verified Belongings Recovery</h3>
              <p>
                Publish lost or found documents, wallets, and essential items during evacuations with privacy-safe
                ownership verification.
              </p>
              <Link to="/lost-found" className="elite-link">
                Open Lost &amp; Found <ArrowUpRight size={15} />
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* 2. How Crisis Connect Works — Precision Protocol Grid */}
      <section className="landing-section alt-bg">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">COORDINATION PROTOCOL</p>
              <h2>Clear response in three structured steps.</h2>
            </div>
            <p>Designed for rapid field communication without clutter or confusion.</p>
          </div>

          <div className="elite-bento-3 elite-protocol-grid">
            <div className="elite-bento-cell">
              <div className="elite-bento-head">
                <div className="elite-icon-square elite-icon-red">
                  <ClipboardList size={19} />
                </div>
                <span className="elite-index">STEP 01</span>
              </div>
              <h3>1. Report &amp; Document</h3>
              <p>
                Citizens submit emergency reports or lost-and-found notices with exact location, severity, and
                optional photos.
              </p>
            </div>

            <div className="elite-bento-cell">
              <div className="elite-bento-head">
                <div className="elite-icon-square elite-icon-navy">
                  <Shield size={19} />
                </div>
                <span className="elite-index">STEP 02</span>
              </div>
              <h3>2. Verify &amp; Dispatch</h3>
              <p>
                Administrators verify incoming reports, update priority levels, and assign approved volunteers to the
                affected zone.
              </p>
            </div>

            <div className="elite-bento-cell">
              <div className="elite-bento-head">
                <div className="elite-icon-square elite-icon-teal">
                  <CheckCircle2 size={19} />
                </div>
                <span className="elite-index">STEP 03</span>
              </div>
              <h3>3. Respond &amp; Recover</h3>
              <p>
                Field volunteers coordinate relief while the community tracks real-time status from Pending to
                Resolved.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Recent Emergency Reports */}
      <section className="landing-section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">EMERGENCY REPORTING</p>
              <h2>Recent community incident reports.</h2>
            </div>
            <Link className="btn btn-outline" to="/emergencies">
              View All Reports
            </Link>
          </div>

          {recentReports.length > 0 ? (
            <div className="grid-3">
              {recentReports.map((item) => (
                <Link
                  key={item._id}
                  to={`/emergencies/${item._id}`}
                  className="card card-interactive elite-report-card"
                  style={{ display: "block" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 14 }}>
                    <SeverityBadge severity={item.severity} />
                    <StatusBadge status={item.status} />
                  </div>
                  <h3 style={{ fontSize: "17px", marginBottom: 8 }}>{item.title}</h3>
                  <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: "0 0 14px" }}>
                    <MapPin size={13} style={{ verticalAlign: "middle", marginRight: 5 }} />
                    {item.location}
                  </p>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "var(--text-light)",
                      display: "flex",
                      justifyContent: "space-between",
                      paddingTop: 12,
                      borderTop: "1px solid var(--border-light)"
                    }}
                  >
                    <span>{item.category}</span>
                    <span>{formatDate(item.createdAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div
              className="card"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 16
              }}
            >
              <div>
                <h3 style={{ marginBottom: 6 }}>No active incidents reported yet</h3>
                <p style={{ margin: 0, fontSize: "14px", color: "var(--text-muted)" }}>
                  Sign in to report an emergency or explore all active community modules.
                </p>
              </div>
              <Link className="btn btn-red" to="/report-emergency">
                Submit First Report
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 4 & 5. Volunteer Coordination & Lost and Found */}
      <section className="landing-section alt-bg">
        <div className="container grid-2">
          <div className="card elite-split-card">
            <img
              src="/images/slide-2.jpg"
              alt="Red Cross and community shelter volunteers"
              className="card-media"
            />
            <p className="eyebrow">VOLUNTEER COORDINATION</p>
            <h2 style={{ fontSize: "24px", marginBottom: 10 }}>Student Corps &amp; Civic Volunteers</h2>
            <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: 1.7 }}>
              Register your skills and availability to assist verified local emergencies alongside organized youth
              service wings.
            </p>
            <div className="wing-pills">
              <span className="wing-pill">NCC</span>
              <span className="wing-pill">NSS</span>
              <span className="wing-pill">Scouts &amp; Guides</span>
              <span className="wing-pill">Junior Red Cross (JRC)</span>
              <span className="wing-pill">General Volunteers</span>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 22 }}>
              <Link className="btn btn-teal" to="/volunteers">
                Apply as Volunteer
              </Link>
              <Link className="btn btn-outline" to="/about">
                Learn About Wings
              </Link>
            </div>
          </div>

          <div className="card elite-split-card">
            <img
              src="/images/slide-5.jpg"
              alt="Disaster recovery help desk assisting citizen"
              className="card-media"
            />
            <p className="eyebrow">LOST &amp; FOUND RECOVERY</p>
            <h2 style={{ fontSize: "24px", marginBottom: 10 }}>Reunite People With Essential Belongings</h2>
            <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: 1.7 }}>
              Post lost or found IDs, wallets, electronics, medical kits, and personal items. Claimants submit proof of
              ownership for verification before contact details are revealed.
            </p>
            <div className="wing-pills">
              <span className="wing-pill">Documents</span>
              <span className="wing-pill">Medical Items</span>
              <span className="wing-pill">Electronics</span>
              <span className="wing-pill">Bags &amp; Wallets</span>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 22 }}>
              <Link className="btn btn-navy" to="/lost-found">
                <PackageSearch size={16} /> Browse Lost &amp; Found
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Community Statistics — Unified Executive Strip */}
      <section className="landing-section navy-band elite-navy-band">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">COMMUNITY STATISTICS</p>
              <h2>Live platform coordination metrics.</h2>
            </div>
            <p>Real-time figures calculated directly from our MongoDB community database.</p>
          </div>

          <div className="elite-stats-strip">
            <div className="elite-stat-cell">
              <div className="stat-card-top">Registered Citizens</div>
              <div className="stat-value">
                <AnimatedNumber value={stats ? stats.totalUsers : 0} />
              </div>
              <div className="stat-sub">Active community members</div>
            </div>
            <div className="elite-stat-cell">
              <div className="stat-card-top">Emergency Reports</div>
              <div className="stat-value">
                <AnimatedNumber value={stats ? stats.totalReports : 0} />
              </div>
              <div className="stat-sub">{stats ? `${stats.resolvedReports} resolved` : "Live database count"}</div>
            </div>
            <div className="elite-stat-cell">
              <div className="stat-card-top">Approved Volunteers</div>
              <div className="stat-value">
                <AnimatedNumber value={stats ? stats.approvedVolunteers : 0} />
              </div>
              <div className="stat-sub">Ready across 5 volunteer wings</div>
            </div>
            <div className="elite-stat-cell">
              <div className="stat-card-top">Recovered Belongings</div>
              <div className="stat-value">
                <AnimatedNumber value={stats ? stats.recoveredItems : 0} />
              </div>
              <div className="stat-sub">Verified Lost &amp; Found returns</div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Minimalist Executive CTA */}
      <section className="landing-section">
        <div className="container">
          <div className="cta-banner elite-cta-banner">
            <div>
              <p className="eyebrow" style={{ color: "#9ee2dc" }}>
                YOUR TIME CAN HELP
              </p>
              <h2>Be part of a prepared, resilient community.</h2>
              <p>
                Create an account to report urgent situations, coordinate with student volunteer units, or help
                return lost belongings.
              </p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link className="btn btn-light btn-lg" to="/register">
                Create Free Account
              </Link>
              <Link className="btn btn-outline-light btn-lg" to="/volunteers">
                Volunteer Portal
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

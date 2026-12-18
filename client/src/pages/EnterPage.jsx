import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Disc, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import OrbitalRingsArt from "../components/OrbitalRingsArt";

export default function EnterPage() {
  const { isAuthenticated, isAdmin, login } = useAuth();
  const navigate = useNavigate();

  const [showSignIn, setShowSignIn] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedUser = await login(email, password);
      if (loggedUser.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/home", { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="enter-shell">
      {/* Floating Dark-Glass Top Pill Navigation */}
      <nav className="enter-floating-nav" aria-label="Gateway navigation">
        <div className="enter-floating-top">
          <Link to="/home" className="enter-floating-brand" aria-label="Crisis Connect Home">
            <span className="enter-brand-glyph" aria-hidden="true">
              ✳
            </span>
          </Link>
          <div className="enter-floating-links">
            <Link to="/home">OVERVIEW</Link>
            <Link to="/emergencies">REPORTS</Link>
            <Link to="/shelters">SHELTERS</Link>
            <Link to="/volunteers">VOLUNTEERS</Link>
            <Link to="/lost-found">LOST &amp; FOUND</Link>
            <Link to="/about">ABOUT</Link>
          </div>
        </div>
        <div className="enter-floating-sub">
          <span className="enter-sub-tag">LIVE</span>
          <span className="enter-sub-text">
            CRISIS CONNECT CIVIC NETWORK • VERIFIED DISPATCH &amp; VOLUNTEER MOBILIZATION
          </span>
        </div>
      </nav>

      {/* Left Pane — Warm Alabaster Editorial Gateway / Inline Sign-In */}
      <section className="enter-pane-left">
        <div className="enter-left-inner">
          {!showSignIn ? (
            <>
              <p className="enter-kicker">CIVIC EMERGENCY &amp; RESOURCE COORDINATION.</p>

              <h1 className="enter-title">
                The network built for rapid crisis response.
              </h1>

              <p className="enter-copy">
                Verified incident alerts, organized student volunteer wings, and privacy-safe belongings
                recovery—engineered as one coordinated civic hub when every minute counts.
              </p>

              <div className="enter-actions">
                <Link to="/home" className="enter-split-btn">
                  <span className="enter-split-part">ENTER</span>
                  <span className="enter-split-divider" aria-hidden="true" />
                  <span className="enter-split-part">
                    PLATFORM <span className="enter-split-dot" aria-hidden="true" />
                  </span>
                </Link>

                {isAuthenticated ? (
                  <Link
                    to={isAdmin ? "/admin" : "/dashboard"}
                    className="enter-ghost-btn"
                  >
                    {isAdmin ? "ADMIN PANEL" : "DASHBOARD"}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="enter-ghost-btn"
                    onClick={() => setShowSignIn(true)}
                  >
                    SIGN IN
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="enter-signin-box">
              <button
                type="button"
                className="enter-back-btn"
                onClick={() => {
                  setShowSignIn(false);
                  setError("");
                }}
              >
                <ArrowLeft size={14} /> BACK TO GATEWAY
              </button>

              <p className="enter-kicker" style={{ marginBottom: 10 }}>
                MEMBER &amp; COORDINATOR ACCESS.
              </p>
              <h1 className="enter-title" style={{ fontSize: "clamp(30px, 3.2vw, 42px)", marginBottom: 10 }}>
                Sign in to proceed.
              </h1>
              <p className="enter-copy" style={{ marginBottom: 22 }}>
                Access your dashboard, file verified emergency reports, or coordinate volunteer units.
              </p>

              {error && <div className="alert alert-error">{error}</div>}

              <form onSubmit={handleLoginSubmit} className="enter-form">
                <div className="form-group">
                  <label className="enter-label" htmlFor="enter-email">
                    EMAIL ADDRESS
                  </label>
                  <input
                    id="enter-email"
                    type="email"
                    className="enter-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="enter-label" htmlFor="enter-password">
                    PASSWORD
                  </label>
                  <input
                    id="enter-password"
                    type="password"
                    className="enter-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                </div>

                <div className="enter-actions" style={{ marginTop: 6 }}>
                  <button type="submit" className="enter-split-btn" disabled={submitting}>
                    <span className="enter-split-part">
                      {submitting ? "SIGNING IN" : "SIGN IN"}
                    </span>
                    <span className="enter-split-divider" aria-hidden="true" />
                    <span className="enter-split-part">
                      PROCEED <ArrowRight size={13} />
                    </span>
                  </button>

                  <Link to="/register" className="enter-ghost-btn">
                    REGISTER
                  </Link>
                </div>
              </form>
            </div>
          )}
        </div>

        <Link to="/home" className="enter-bottom-cue">
          <Disc size={14} />
          <span>ENTER TO EXPLORE PLATFORM</span>
        </Link>
      </section>

      {/* Right Pane — Matte Charcoal Concentric Orbital Typography */}
      <section className="enter-pane-right">
        <OrbitalRingsArt />

        <Link to="/home" className="enter-corner-pill">
          <span>ENTER SITE</span>
          <span className="enter-corner-plus">
            <Plus size={12} />
          </span>
        </Link>
      </section>
    </div>
  );
}

import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link className="brand brand-dark" to="/" style={{ fontSize: "18px", color: "#ffffff" }}>
              <span className="brand-mark brand-mark-dark" style={{ width: 30, height: 30, fontSize: 15 }}>
                ✳
              </span>
              <span>
                Crisis<span className="brand-light-dark">Connect</span>
              </span>
            </Link>
            <p style={{ margin: "12px 0 0", fontSize: "13.5px", color: "#b4c3d1", maxWidth: 360, lineHeight: 1.65 }}>
              A community-driven emergency communication, volunteer coordination, and belongings recovery platform.
            </p>
          </div>

          <div>
            <h4 className="footer-heading">Platform Modules</h4>
            <div className="footer-list">
              <Link to="/emergencies">Emergency Reports</Link>
              <Link to="/shelters">Relief Shelters &amp; Hubs</Link>
              <Link to="/report-emergency">Report an Emergency</Link>
              <Link to="/volunteers">Volunteer Network</Link>
              <Link to="/lost-found">Lost &amp; Found</Link>
            </div>
          </div>

          <div>
            <h4 className="footer-heading">Community &amp; Access</h4>
            <div className="footer-list">
              <Link to="/about">About Crisis Connect</Link>
              <Link to="/login">Sign In</Link>
              <Link to="/register">Create Account</Link>
              <Link to="/dashboard">User Dashboard</Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Crisis Connect. Community Emergency Coordination Platform.</span>
          <span>Built with MERN Stack • Role-Based Civic Operations</span>
        </div>
      </div>
    </footer>
  );
}

import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <div className="container page-section">
      <div className="card" style={{ maxWidth: 520, margin: "40px auto", textAlign: "center", padding: 36 }}>
        <ShieldAlert size={40} color="#bd3434" style={{ marginBottom: 12 }} />
        <h1>Access Denied</h1>
        <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: 24 }}>
          You do not have administrator permissions to view this page. All administrator operations are protected by
          server-side role verification.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
          <Link className="btn btn-navy" to="/dashboard">
            Go to User Dashboard
          </Link>
          <Link className="btn btn-outline" to="/">
            Back Home
          </Link>
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const registeredMessage = location.state?.message || "";
  const fromPath = location.state?.from?.pathname;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedUser = await login(email, password);
      if (fromPath && fromPath !== "/login") {
        navigate(fromPath, { replace: true });
      } else if (loggedUser.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (err.request
            ? "Cannot connect to backend server (http://localhost:5000). Make sure the server terminal is running."
            : "Invalid email or password")
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <div className="auth-shell card">
        <p className="eyebrow">SECURE SIGN IN</p>
        <h1 style={{ fontSize: "26px", marginBottom: 6 }}>Sign in to Crisis Connect</h1>
        <p style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: 22 }}>
          Access your dashboard, submit emergency reports, or manage volunteer duties.
        </p>

        {registeredMessage && <div className="alert alert-success">{registeredMessage}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid" style={{ gridTemplateColumns: "1fr" }}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <button type="submit" className="btn btn-navy btn-lg" disabled={submitting}>
            <LogIn size={17} /> {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p style={{ marginTop: 18, fontSize: "13px", color: "var(--text-muted)", textAlign: "center" }}>
          New to Crisis Connect?{" "}
          <Link to="/register" style={{ color: "var(--teal)", fontWeight: 700 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { isValidGmail, isValidPhone10, sanitizePhoneInput } from "../utils/constants";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    role: "user",
    password: "",
    confirmPassword: ""
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    if (name === "phone") {
      setForm((prev) => ({ ...prev, phone: sanitizePhoneInput(value) }));
      return;
    }
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!isValidGmail(form.email)) {
      setError("Please enter a valid Gmail address (e.g., yourname@gmail.com).");
      return;
    }
    if (form.phone && !isValidPhone10(form.phone)) {
      setError("Phone number must contain exactly 10 digits (numbers 0-9 only).");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      navigate("/login", {
        state: { message: "Registration successful! Please log in with your credentials." }
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (err.request
            ? "Cannot connect to backend server (http://localhost:5000). Make sure the server terminal is running."
            : "Registration failed. Please check your details.")
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container" style={{ padding: "36px 24px 64px" }}>
      <div className="card" style={{ maxWidth: 620, margin: "0 auto" }}>
        <p className="eyebrow">COMMUNITY REGISTRATION</p>
        <h1 style={{ fontSize: "26px", marginBottom: 6 }}>Create a Crisis Connect Account</h1>
        <p style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: 22 }}>
          Join as a community member or student volunteer to report incidents and coordinate assistance.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group full">
            <label className="form-label" htmlFor="reg-name">
              Full Name *
            </label>
            <input
              id="reg-name"
              name="name"
              type="text"
              className="form-control"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g., Ananya Sharma"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">
              Gmail Address *
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              className="form-control"
              value={form.email}
              onChange={handleChange}
              placeholder="yourname@gmail.com"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-phone">
              Phone Number (10 digits only)
            </label>
            <input
              id="reg-phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              pattern="[0-9]{10}"
              className="form-control"
              value={form.phone}
              onChange={handleChange}
              placeholder="9876543210"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-location">
              City / Locality
            </label>
            <input
              id="reg-location"
              name="location"
              type="text"
              className="form-control"
              value={form.location}
              onChange={handleChange}
              placeholder="e.g., Kochi, Ernakulam"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-role">
              Account Role
            </label>
            <select
              id="reg-role"
              name="role"
              className="form-control"
              value={form.role}
              onChange={handleChange}
            >
              <option value="user">Citizen / Standard User</option>
              <option value="ncc_volunteer">NCC Volunteer</option>
              <option value="nss_volunteer">NSS Volunteer</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">
              Password * (min 6 chars)
            </label>
            <input
              id="reg-password"
              name="password"
              type="password"
              className="form-control"
              value={form.password}
              onChange={handleChange}
              minLength={6}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirm">
              Confirm Password *
            </label>
            <input
              id="reg-confirm"
              name="confirmPassword"
              type="password"
              className="form-control"
              value={form.confirmPassword}
              onChange={handleChange}
              minLength={6}
              required
            />
          </div>

          <div className="form-group full">
            <button type="submit" className="btn btn-navy btn-lg" disabled={submitting}>
              <UserPlus size={17} /> {submitting ? "Creating Account..." : "Register Account"}
            </button>
          </div>
        </form>

        <p style={{ marginTop: 16, fontSize: "13px", color: "var(--text-muted)", textAlign: "center" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--teal)", fontWeight: 700 }}>
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}

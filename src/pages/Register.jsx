import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import OrbitalGlobe from "../components/OrbitalGlobe";

export default function Register() {
  const navigate = useNavigate();
  const { apiBaseUrl } = useAuth();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setSuccess("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${apiBaseUrl}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          password: form.password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.detail)
          ? data.detail.map((d) => d.msg).join(", ")
          : data.detail || data.message || "Unable to register account.";
        throw new Error(msg);
      }

      setSuccess("Account registered in database. Redirecting to sign in...");
      setTimeout(() => navigate("/login", { replace: true }), 900);
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="orbit-shell">
      <OrbitalGlobe mode="daylight" />
      <div className="orbit-content">
        <header className="orbit-nav">
          <div className="orbit-nav-inner">
            <Link to="/" className="orbit-brand">
              <span className="orbit-brand-dot" />
              <span>RESUME ANALYSER</span>
            </Link>
            <div className="orbit-nav-actions">
              <Link to="/" className="btn-orbit-ghost">Home</Link>
              <Link to="/login" className="btn-orbit-primary">Sign in</Link>
            </div>
          </div>
        </header>

        <main
          className="orbit-container"
          style={{ minHeight: "calc(100vh - 68px)", display: "grid", placeItems: "center", padding: "40px 20px" }}
        >
          <div className="orbit-glass" style={{ width: "100%", maxWidth: "450px", padding: "32px" }}>
            <p className="orbit-eyebrow" style={{ marginBottom: "8px" }}>— NEW CANDIDATE ACCOUNT</p>
            <h1 style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.025em" }}>Create account</h1>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "6px" }}>
              Register your profile to run role-targeted resume scans and track matching openings.
            </p>

            {error && (
              <div
                role="alert"
                style={{
                  marginTop: "16px",
                  padding: "11px 14px",
                  borderRadius: "10px",
                  border: "1px solid rgba(248, 113, 113, 0.4)",
                  background: "rgba(239, 68, 68, 0.12)",
                  color: "#fecaca",
                  fontSize: "12px",
                }}
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                style={{
                  marginTop: "16px",
                  padding: "11px 14px",
                  borderRadius: "10px",
                  border: "1px solid rgba(52, 211, 153, 0.4)",
                  background: "rgba(16, 185, 129, 0.12)",
                  color: "#a7f3d0",
                  fontSize: "12px",
                }}
              >
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "15px", marginTop: "20px" }}>
              <div>
                <label htmlFor="full_name" className="orbit-label">Full name</label>
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  required
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder="Your full name"
                  className="orbit-input"
                />
              </div>

              <div>
                <label htmlFor="email" className="orbit-label">Email address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="orbit-input"
                />
              </div>

              <div>
                <label htmlFor="password" className="orbit-label">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  className="orbit-input"
                />
              </div>

              <div>
                <label htmlFor="confirmPassword" className="orbit-label">Confirm password</label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  required
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat your password"
                  className="orbit-input"
                />
              </div>

              <button type="submit" disabled={loading} className="btn-orbit-primary" style={{ width: "100%", marginTop: "4px" }}>
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>

            <p style={{ marginTop: "20px", fontSize: "12px", color: "var(--text-secondary)", textAlign: "center" }}>
              Already registered?{" "}
              <Link to="/login" style={{ color: "var(--accent-cyan-bright)", fontWeight: 600 }}>
                Sign in
              </Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

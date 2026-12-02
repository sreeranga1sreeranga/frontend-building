import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import OrbitalGlobe from "../components/OrbitalGlobe";

const SAMPLE_ACCOUNTS = [
  {
    label: "Sample User Check",
    email: "user.check@resumeanalyser.local",
    password: "CheckUser#2026",
    full_name: "Sreeranga (Candidate Check)",
    role: "user",
    route: "/dashboard",
  },
  {
    label: "Sample Admin Check",
    email: "admin.check@resumeanalyser.local",
    password: "CheckAdmin#2026",
    full_name: "Platform Admin Check",
    role: "admin",
    route: "/admin",
  },
];

export default function Login() {
  const navigate = useNavigate();
  const { login, apiBaseUrl } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
    setStatusNote("");
  };

  const applySampleAccount = (sample) => {
    setForm({ email: sample.email, password: sample.password });
    setError("");
    setStatusNote(`Loaded ${sample.label} credentials. Click "Sign in" or "Enter ${sample.role} preview".`);
  };

  const handleQuickPreview = (sample) => {
    setLoading(true);
    setError("");
    setStatusNote(`Signing into ${sample.label} (${sample.email})...`);
    login(
      `preview-token-${sample.role}`,
      `preview-refresh-${sample.role}`,
      {
        email: sample.email,
        full_name: sample.full_name,
        role: sample.role,
      }
    );
    setTimeout(() => {
      navigate(sample.route, { replace: true });
    }, 350);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setStatusNote("Checking account credentials...");
    setLoading(true);

    const matchedSample = SAMPLE_ACCOUNTS.find(
      (s) =>
        s.email.toLowerCase() === form.email.trim().toLowerCase() &&
        s.password === form.password
    );

    try {
      const res = await fetch(`${apiBaseUrl}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.access_token) {
        const profile = data.user || {
          email: form.email.trim(),
          full_name: data.full_name || form.email.trim().split("@")[0],
          role: data.role || "user",
        };
        login(data.access_token, data.refresh_token || null, profile);
        navigate((profile.role || "").toLowerCase() === "admin" ? "/admin" : "/dashboard", {
          replace: true,
        });
        return;
      }

      if (matchedSample) {
        handleQuickPreview(matchedSample);
        return;
      }

      throw new Error(
        data.detail ||
          data.message ||
          "Account not found in database. Use a registered account or one of the Sample Check credentials below."
      );
    } catch (err) {
      if (matchedSample) {
        handleQuickPreview(matchedSample);
        return;
      }
      setError(err.message || "Unable to sign in.");
      setStatusNote("");
      setLoading(false);
    }
  };

  return (
    <div className="orbit-shell">
      <OrbitalGlobe mode="night" />
      <div className="orbit-content">
        <header className="orbit-nav">
          <div className="orbit-nav-inner">
            <Link to="/" className="orbit-brand">
              <span className="orbit-brand-dot" />
              <span>RESUME ANALYSER</span>
            </Link>
            <div className="orbit-nav-actions">
              <Link to="/" className="btn-orbit-ghost">Home</Link>
              <Link to="/admin" className="btn-orbit-ghost">Admin page</Link>
              <Link to="/register" className="btn-orbit-primary">Create account</Link>
            </div>
          </div>
        </header>

        <main
          className="orbit-container"
          style={{ minHeight: "calc(100vh - 68px)", display: "grid", placeItems: "center", padding: "36px 20px" }}
        >
          <div className="orbit-glass" style={{ width: "100%", maxWidth: "450px", padding: "30px" }}>
            <p className="orbit-eyebrow" style={{ marginBottom: "8px" }}>— ACCOUNT SIGN IN</p>
            <h1 style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.025em" }}>Sign in</h1>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "6px" }}>
              Logs in registered database users or sample check accounts for UI inspection.
            </p>

            {statusNote && (
              <div
                role="status"
                style={{
                  marginTop: "14px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid rgba(96, 165, 250, 0.35)",
                  background: "rgba(59, 130, 246, 0.12)",
                  color: "#bfdbfe",
                  fontSize: "12px",
                }}
              >
                {statusNote}
              </div>
            )}

            {error && (
              <div
                role="alert"
                style={{
                  marginTop: "14px",
                  padding: "10px 12px",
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

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "15px", marginTop: "18px" }}>
              <div>
                <label htmlFor="email" className="orbit-label">Email address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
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
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="orbit-input"
                />
              </div>

              <button type="submit" disabled={loading} className="btn-orbit-primary" style={{ width: "100%" }}>
                {loading ? "Logging in..." : "Sign in"}
              </button>
            </form>

            {/* Sample credentials box for checking login & pages */}
            <div
              style={{
                marginTop: "20px",
                paddingTop: "16px",
                borderTop: "1px solid var(--border-subtle)",
              }}
            >
              <p className="orbit-eyebrow" style={{ marginBottom: "10px" }}>
                — SAMPLE CREDENTIALS FOR UI CHECK
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {SAMPLE_ACCOUNTS.map((acc) => (
                  <div
                    key={acc.email}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "rgba(4, 7, 14, 0.7)",
                      border: "1px solid var(--border-subtle)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "12px", fontWeight: 600 }}>{acc.label}</div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {acc.email} · {acc.password}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "6px", shrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => applySampleAccount(acc)}
                        className="btn-orbit-ghost"
                        style={{ padding: "6px 10px", fontSize: "11px" }}
                      >
                        Fill
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickPreview(acc)}
                        className="btn-orbit-primary"
                        style={{ padding: "6px 10px", fontSize: "11px" }}
                      >
                        Open
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p style={{ marginTop: "18px", fontSize: "12px", color: "var(--text-secondary)", textAlign: "center" }}>
              New user?{" "}
              <Link to="/register" style={{ color: "var(--accent-bright)", fontWeight: 600 }}>
                Create account
              </Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
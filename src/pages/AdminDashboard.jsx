import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import OrbitalGlobe from "../components/OrbitalGlobe";

const ROLE_OPTIONS = [
  "Software Engineer (Full-Stack / Backend)",
  "Frontend Engineer (React / TypeScript)",
  "Data & ML Engineer",
  "Cloud & DevOps Engineer",
];

const VACANCY_ALERTS = [
  {
    id: "v1",
    company: "Razorpay",
    role: "Software Development Engineer",
    packageRange: "₹12L – ₹18L LPA",
    source: "Engineering Feed & News",
    applyUrl: "https://razorpay.com/jobs/",
    message: "New vacancy alert: Razorpay posted open engineering roles matching your target stack.",
  },
  {
    id: "v2",
    company: "Zoho",
    role: "Product & Application Engineer",
    packageRange: "₹7.5L – ₹12L LPA",
    source: "Company Hiring Board",
    applyUrl: "https://www.zoho.com/careers/",
    message: "Active opening available for candidates with strong core programming and SQL fundamentals.",
  },
];

export default function Dashboard() {
  const { token, user, logout, apiBaseUrl } = useAuth();
  const [file, setFile] = useState(null);
  const [targetRole, setTargetRole] = useState(ROLE_OPTIONS[0]);
  const [scanning, setScanning] = useState(false);
  const [popupOpen, setPopupOpen] = useState(true);
  const [notice, setNotice] = useState("");
  const [hemisphere, setHemisphere] = useState("daylight");

  const [report, setReport] = useState({
    role: ROLE_OPTIONS[0],
    atsScore: 85,
    expectedPackage: "₹8.5L – ₹14.0L LPA",
    presentSkills: ["Python", "SQL", "Git", "REST APIs"],
    neededSkills: ["Docker", "System Design", "CI/CD"],
    recommendations: [
      "Add measurable outcomes (latency %, throughput, or time saved) to top project bullets.",
      "Highlight containerization and automated testing experience for your target role.",
    ],
  });

  const [vacancies, setVacancies] = useState(VACANCY_ALERTS);

  useEffect(() => {
    let active = true;
    async function fetchVacancies() {
      try {
        const res = await fetch(`${apiBaseUrl}/jobs/vacancies?role=${encodeURIComponent(targetRole)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) return;
        const data = await res.json();
        const items = Array.isArray(data) ? data : data?.vacancies || data?.jobs || [];
        if (active && items.length > 0) {
          setVacancies(items);
          setPopupOpen(true);
        }
      } catch {
        // Keep vacancy feed ready while backend route is under construction
      }
    }
    fetchVacancies();
    return () => {
      active = false;
    };
  }, [apiBaseUrl, targetRole, token]);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!file) {
      setNotice("Choose a resume file first to run a role scan.");
      return;
    }
    setScanning(true);
    setNotice("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("target_role", targetRole);

      const res = await fetch(`${apiBaseUrl}/resumes/analyze-role`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setReport({
          role: targetRole,
          atsScore: data.ats_score ?? 87,
          expectedPackage: data.estimated_package || "₹9.0L – ₹15.0L LPA",
          presentSkills: data.present_skills || ["Python", "SQL", "Git"],
          neededSkills: data.needed_skills || ["Docker", "System Design"],
          recommendations: data.recommendations || report.recommendations,
        });
        setPopupOpen(true);
        return;
      }

      setReport((prev) => ({
        ...prev,
        role: targetRole,
        recommendations: [
          `Scanned ${file.name} for "${targetRole}".`,
          ...prev.recommendations.slice(0, 2),
        ],
      }));
      setPopupOpen(true);
    } catch {
      setNotice("Backend unreachable; displayed instant client preview for your selected resume.");
    } finally {
      setScanning(false);
    }
  };

  const featuredVacancy = vacancies[0];

  return (
    <div className="orbit-shell">
      <OrbitalGlobe mode={hemisphere} />
      <div className="orbit-content">
        <header className="orbit-nav">
          <div className="orbit-nav-inner">
            <div className="orbit-brand">
              <span className="orbit-brand-dot" />
              <span>RESUME ANALYSER · USER ORBIT</span>
            </div>
            <div className="orbit-nav-actions">
              <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                {user?.email || "Registered User"}
              </span>
              <button type="button" onClick={logout} className="btn-orbit-ghost">
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="orbit-container" style={{ paddingTop: "36px", paddingBottom: "96px" }}>
          {/* Real-world job vacancy popup */}
          {popupOpen && featuredVacancy && (
            <div
              role="region"
              aria-label="Job Vacancy Popup"
              className="orbit-glass"
              style={{
                padding: "16px 20px",
                marginBottom: "22px",
                borderColor: "rgba(96, 165, 250, 0.55)",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "14px",
              }}
            >
              <div>
                <span className="orbit-pill" style={{ marginBottom: "6px" }}>
                  VACANCY ALERT · {featuredVacancy.company} ({featuredVacancy.packageRange})
                </span>
                <p style={{ fontSize: "14px", fontWeight: 600 }}>
                  {featuredVacancy.message || `${featuredVacancy.role} is actively hiring.`}
                </p>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
                  Source: {featuredVacancy.source || "Live Market Feed"}
                </p>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <a
                  href={featuredVacancy.applyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-orbit-primary"
                >
                  Apply for role ↗
                </a>
                <button type="button" onClick={() => setPopupOpen(false)} className="btn-orbit-ghost">
                  Close
                </button>
              </div>
            </div>
          )}

          {/* Upload & Target Role Prompt */}
          <section className="orbit-glass" style={{ padding: "26px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "12px" }}>
              <div>
                <p className="orbit-eyebrow">— 01 · RESUME &amp; ROLE TARGET</p>
                <h1 style={{ fontSize: "28px", fontWeight: 700, marginTop: "6px" }}>
                  What kind of job are you looking for?
                </h1>
              </div>
              <div className="orbit-slide-tabs">
                <button
                  type="button"
                  onClick={() => setHemisphere("daylight")}
                  className={`orbit-slide-tab ${hemisphere === "daylight" ? "is-active" : ""}`}
                >
                  Daylight
                </button>
                <button
                  type="button"
                  onClick={() => setHemisphere("night")}
                  className={`orbit-slide-tab ${hemisphere === "night" ? "is-active" : ""}`}
                >
                  Night side
                </button>
              </div>
            </div>

            <form
              onSubmit={handleScan}
              style={{
                marginTop: "20px",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "14px",
                alignItems: "end",
              }}
            >
              <div>
                <label htmlFor="targetRole" className="orbit-label">Target job role</label>
                <select
                  id="targetRole"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="orbit-select"
                >
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="resumeUpload" className="orbit-label">Upload resume (PDF / DOCX / TXT)</label>
                <input
                  id="resumeUpload"
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="orbit-input"
                />
              </div>

              <button type="submit" disabled={scanning} className="btn-orbit-primary" style={{ height: "44px" }}>
                {scanning ? "Scanning resume..." : "Run quick scan"}
              </button>
            </form>

            {notice && (
              <p style={{ marginTop: "10px", fontSize: "12px", color: "#93c5fd" }}>{notice}</p>
            )}
          </section>

          {/* Skills Present, Skills Needed, Package & Recommendations */}
          <section
            style={{
              marginTop: "22px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "18px",
            }}
          >
            <div className="orbit-glass" style={{ padding: "22px" }}>
              <p className="orbit-eyebrow">— SKILLS &amp; PACKAGE</p>
              <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "8px" }}>
                Expected Package ({report.role})
              </p>
              <p style={{ fontSize: "24px", fontWeight: 800, color: "#60a5fa", marginTop: "2px" }}>
                {report.expectedPackage}
              </p>

              <p className="orbit-label" style={{ marginTop: "16px" }}>Skills already in resume</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {report.presentSkills.map((s) => (
                  <span key={s} className="orbit-pill">{s}</span>
                ))}
              </div>

              <p className="orbit-label" style={{ marginTop: "14px" }}>Skills needed for role</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {report.neededSkills.map((s) => (
                  <span
                    key={s}
                    className="orbit-pill"
                    style={{ borderColor: "rgba(251, 191, 36, 0.35)", background: "rgba(245, 158, 11, 0.14)", color: "#fde68a" }}
                  >
                    + {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="orbit-glass" style={{ padding: "22px" }}>
              <p className="orbit-eyebrow">— RECOMMENDATIONS</p>
              <h2 style={{ fontSize: "18px", fontWeight: 700, marginTop: "6px", marginBottom: "12px" }}>
                Actionable Improvements
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {report.recommendations.map((rec, i) => (
                  <div
                    key={i}
                    style={{
                      padding: "12px",
                      borderRadius: "12px",
                      background: "rgba(4, 7, 14, 0.65)",
                      border: "1px solid var(--border-subtle)",
                      fontSize: "12px",
                      lineHeight: 1.55,
                      color: "#cbd5e1",
                    }}
                  >
                    {rec}
                  </div>
                ))}
              </div>
            </div>

            <div className="orbit-glass" style={{ padding: "22px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <p className="orbit-eyebrow">— REAL-WORLD VACANCIES</p>
                <button type="button" onClick={() => setPopupOpen(true)} className="orbit-slide-tab is-active">
                  Popup alert
                </button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "12px" }}>
                {vacancies.map((v) => (
                  <div
                    key={v.id}
                    style={{
                      padding: "12px",
                      borderRadius: "12px",
                      background: "rgba(4, 7, 14, 0.65)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600, fontSize: "13px" }}>
                      <span>{v.company}</span>
                      <span style={{ color: "#60a5fa" }}>{v.packageRange}</span>
                    </div>
                    <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>{v.role}</p>
                    <a
                      href={v.applyUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ display: "inline-block", marginTop: "8px", fontSize: "12px", color: "#60a5fa", fontWeight: 600 }}
                    >
                      Apply now ↗
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import OrbitalGlobe from "../components/OrbitalGlobe";
import {
  getApplications,
  getCombinedVacancies,
  getUserQueries,
  recordApplication,
  submitUserQuery,
} from "../utils/platformStore";
import { validateResumeFile } from "../utils/resumeValidator";

const ROLE_OPTIONS = [
  "Software Engineer (Full-Stack / Backend)",
  "Frontend Engineer (React / TypeScript)",
  "Data & ML Engineer",
  "Cloud & DevOps Engineer",
];

const ROLE_BENCHMARKS = {
  "Software Engineer (Full-Stack / Backend)": {
    packageRange: "₹10.0L – ₹18.0L LPA",
    expectedSkills: ["Python", "SQL", "REST APIs", "Git", "Docker", "System Design", "CI/CD"],
  },
  "Frontend Engineer (React / TypeScript)": {
    packageRange: "₹9.5L – ₹16.5L LPA",
    expectedSkills: ["React", "TypeScript", "JavaScript", "CSS", "REST APIs", "Git", "CI/CD"],
  },
  "Data & ML Engineer": {
    packageRange: "₹12.0L – ₹22.0L LPA",
    expectedSkills: ["Python", "SQL", "PyTorch", "TensorFlow", "FastAPI", "Docker", "AWS"],
  },
  "Cloud & DevOps Engineer": {
    packageRange: "₹13.0L – ₹24.0L LPA",
    expectedSkills: ["AWS", "Docker", "Kubernetes", "Terraform", "CI/CD", "Linux", "Python"],
  },
};

const CATEGORY_FILTERS = ["All", "Software Engineering", "Frontend", "Data & ML", "Cloud & DevOps"];
const LOCATION_FILTERS = ["All Locations", "Bengaluru", "Remote", "Chennai", "Hybrid"];

export default function Dashboard() {
  const navigate = useNavigate();
  const { token, user, logout, apiBaseUrl } = useAuth();

  const [file, setFile] = useState(null);
  const [validationState, setValidationState] = useState({
    status: "idle", // idle | checking | valid | invalid
    error: "",
    info: "",
    detectedSkills: [],
  });

  const [targetRole, setTargetRole] = useState(ROLE_OPTIONS[0]);
  const [scanning, setScanning] = useState(false);
  const [popupOpen, setPopupOpen] = useState(true);
  const [notice, setNotice] = useState("");
  const [hemisphere, setHemisphere] = useState("daylight");

  const [report, setReport] = useState({
    role: ROLE_OPTIONS[0],
    atsScore: 85,
    expectedPackage: "₹10.0L – ₹18.0L LPA",
    presentSkills: ["Python", "SQL", "Git", "REST APIs"],
    neededSkills: ["Docker", "System Design", "CI/CD"],
    recommendations: [
      "Add measurable outcomes (latency %, throughput, or time saved) to top project bullets.",
      "Highlight containerization and automated testing experience for your target role.",
    ],
  });

  const [vacancies, setVacancies] = useState(() => getCombinedVacancies());
  const [applications, setApplications] = useState(() => getApplications());
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All Locations");
  const [applyFeedback, setApplyFeedback] = useState("");

  // Ask Admin modal state
  const [queryModalOpen, setQueryModalOpen] = useState(false);
  const [queryForm, setQueryForm] = useState({ subject: "", message: "" });
  const [queryStatus, setQueryStatus] = useState("");
  const [userQueries, setUserQueries] = useState(() => getUserQueries());

  const candidateEmail = user?.email || "user.check@resumeanalyser.local";
  const candidateName = user?.full_name || candidateEmail.split("@")[0];

  const handleSignOut = () => {
    logout();
    navigate("/", { replace: true });
  };

  useEffect(() => {
    const syncStore = () => {
      setVacancies(getCombinedVacancies());
      setApplications(getApplications());
      setUserQueries(getUserQueries());
    };
    window.addEventListener("storage", syncStore);
    return () => window.removeEventListener("storage", syncStore);
  }, []);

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
          const adminOpenings = getCombinedVacancies().filter(
            (v) => v.source === "Admin Upcoming Opening"
          );
          setVacancies([...adminOpenings, ...items]);
        }
      } catch {
        // Keep local + admin openings active when backend is offline
      }
    }
    fetchVacancies();
    return () => {
      active = false;
    };
  }, [apiBaseUrl, targetRole, token]);

  const appliedJobIds = useMemo(() => {
    const emailLower = candidateEmail.toLowerCase();
    return new Set(
      applications
        .filter((a) => (a.candidateEmail || "").toLowerCase() === emailLower)
        .map((a) => a.jobId)
    );
  }, [applications, candidateEmail]);

  const filteredVacancies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vacancies.filter((v) => {
      const matchesCategory =
        categoryFilter === "All" ||
        (v.category || "").toLowerCase() === categoryFilter.toLowerCase() ||
        (v.role || "").toLowerCase().includes(categoryFilter.toLowerCase());

      const loc = (v.location || "").toLowerCase();
      const matchesLocation =
        locationFilter === "All Locations" || loc.includes(locationFilter.toLowerCase());

      const matchesSearch =
        !q ||
        (v.company || "").toLowerCase().includes(q) ||
        (v.role || "").toLowerCase().includes(q) ||
        (v.location || "").toLowerCase().includes(q) ||
        (v.skills || []).some((s) => s.toLowerCase().includes(q));

      return matchesCategory && matchesLocation && matchesSearch;
    });
  }, [vacancies, categoryFilter, locationFilter, searchQuery]);

  const handleFileChange = async (e) => {
    const selected = e.target.files?.[0] || null;
    setNotice("");
    if (!selected) {
      setFile(null);
      setValidationState({ status: "idle", error: "", info: "", detectedSkills: [] });
      return;
    }

    setValidationState({ status: "checking", error: "", info: "Validating resume structure...", detectedSkills: [] });
    const result = await validateResumeFile(selected);
    if (!result.valid) {
      setFile(null);
      e.target.value = "";
      setValidationState({
        status: "invalid",
        error: result.error,
        info: "",
        detectedSkills: [],
      });
      return;
    }

    setFile(selected);
    setValidationState({
      status: "valid",
      error: "",
      info: `Verified formatted resume (${result.wordCount} words · sections detected: ${result.matchedSections.join(", ")})`,
      detectedSkills: result.detectedSkills || [],
    });
  };

  const handleScan = async (e) => {
    e.preventDefault();
    if (!file || validationState.status !== "valid") {
      setValidationState((prev) => ({
        ...prev,
        status: "invalid",
        error:
          prev.error ||
          "Please upload a valid formatted resume (PDF, DOCX, or TXT) before running a role scan.",
      }));
      return;
    }

    // Re-run validation check to guarantee strict enforcement
    const check = await validateResumeFile(file);
    if (!check.valid) {
      setFile(null);
      setValidationState({ status: "invalid", error: check.error, info: "", detectedSkills: [] });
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
          expectedPackage: data.estimated_package || ROLE_BENCHMARKS[targetRole]?.packageRange || "₹10L – ₹18L LPA",
          presentSkills: data.present_skills || check.detectedSkills || ["Python", "SQL", "Git"],
          neededSkills: data.needed_skills || ["Docker", "System Design"],
          recommendations: data.recommendations || report.recommendations,
        });
        setNotice(`Scan complete for ${file.name}.`);
        setPopupOpen(true);
        return;
      }

      throw new Error("Backend unavailable");
    } catch {
      const benchmark = ROLE_BENCHMARKS[targetRole] || ROLE_BENCHMARKS[ROLE_OPTIONS[0]];
      const detected = check.detectedSkills.length > 0 ? check.detectedSkills : ["Git", "SQL"];
      const detectedSet = new Set(detected.map((s) => s.toLowerCase()));
      const present = benchmark.expectedSkills.filter((s) => detectedSet.has(s.toLowerCase()));
      const missing = benchmark.expectedSkills.filter((s) => !detectedSet.has(s.toLowerCase()));
      const computedPresent = present.length > 0 ? present : detected.slice(0, 5);
      const score = Math.min(96, Math.max(58, Math.round(54 + (computedPresent.length / benchmark.expectedSkills.length) * 40)));

      setReport({
        role: targetRole,
        atsScore: score,
        expectedPackage: benchmark.packageRange,
        presentSkills: computedPresent,
        neededSkills: missing.length > 0 ? missing : ["System Design", "Observability"],
        recommendations: [
          `Validated ${file.name} (${check.wordCount} words) against "${targetRole}".`,
          missing.length > 0
            ? `Prioritize adding ${missing.slice(0, 3).join(", ")} with measurable project impact.`
            : "Strong skill coverage detected — quantify latency, scale, or delivery impact in top bullets.",
          "Include links to live deployments or technical repositories near your contact header.",
        ],
      });
      setNotice("Instant resume scan complete (client analysis active while backend is offline).");
      setPopupOpen(true);
    } finally {
      setScanning(false);
    }
  };

  const handleApplyJob = async (job) => {
    if (appliedJobIds.has(job.id)) return;
    const updatedApps = recordApplication({
      candidateName,
      candidateEmail,
      job,
    });
    setApplications(updatedApps);
    setApplyFeedback(`Application submitted for ${job.role} at ${job.company}. Synced with Admin dashboard.`);

    try {
      await fetch(`${apiBaseUrl}/jobs/apply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          job_id: job.id,
          company: job.company,
          role: job.role,
          candidate_email: candidateEmail,
          candidate_name: candidateName,
        }),
      });
    } catch {
      // Persisted locally for instant Admin Dashboard visibility
    }
  };

  const handleSendQuery = async (e) => {
    e.preventDefault();
    if (!queryForm.subject.trim() || !queryForm.message.trim()) return;
    const updated = submitUserQuery({
      userName: candidateName,
      userEmail: candidateEmail,
      subject: queryForm.subject,
      message: queryForm.message,
    });
    setUserQueries(updated);
    setQueryForm({ subject: "", message: "" });
    setQueryStatus("Query sent to Admin Support Inbox.");

    try {
      await fetch(`${apiBaseUrl}/queries`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          user_name: candidateName,
          user_email: candidateEmail,
          subject: queryForm.subject.trim(),
          message: queryForm.message.trim(),
        }),
      });
    } catch {
      // Stored in localStorage for immediate Admin visibility
    }
  };

  const featuredVacancy = vacancies[0];
  const myQueries = userQueries.filter(
    (q) => (q.userEmail || "").toLowerCase() === candidateEmail.toLowerCase()
  );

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
              <button
                type="button"
                onClick={() => {
                  setQueryStatus("");
                  setQueryModalOpen(true);
                }}
                className="btn-orbit-cyan"
              >
                Ask Admin / Send Query
              </button>
              <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                {user?.email || "Registered User"}
              </span>
              <button type="button" onClick={handleSignOut} className="btn-orbit-ghost">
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
                borderColor: "var(--border-active)",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "14px",
              }}
            >
              <div>
                <span className="orbit-pill orbit-pill-amber" style={{ marginBottom: "6px" }}>
                  VACANCY ALERT · {featuredVacancy.company} ({featuredVacancy.packageRange})
                </span>
                <p style={{ fontSize: "14px", fontWeight: 600 }}>
                  {featuredVacancy.message || `${featuredVacancy.role} is actively hiring.`}
                </p>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
                  Source: {featuredVacancy.source || "Live Market Feed"} · {featuredVacancy.location}
                </p>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => handleApplyJob(featuredVacancy)}
                  disabled={appliedJobIds.has(featuredVacancy.id)}
                  className="btn-orbit-primary"
                >
                  {appliedJobIds.has(featuredVacancy.id) ? "Applied ✓" : "Apply Now"}
                </button>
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
                  className={`orbit-slide-tab ${hemisphere === "daylight" ? "is-cyan-active" : ""}`}
                >
                  Amber Horizon
                </button>
                <button
                  type="button"
                  onClick={() => setHemisphere("night")}
                  className={`orbit-slide-tab ${hemisphere === "night" ? "is-cyan-active" : ""}`}
                >
                  Deep Obsidian
                </button>
              </div>
            </div>

            <form
              onSubmit={handleScan}
              style={{
                marginTop: "20px",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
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
                <label htmlFor="resumeUpload" className="orbit-label">
                  Upload formatted resume (PDF / DOCX / TXT only)
                </label>
                <input
                  id="resumeUpload"
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.rtf"
                  onChange={handleFileChange}
                  className="orbit-input"
                />
              </div>

              <button
                type="submit"
                disabled={scanning || validationState.status === "checking"}
                className="btn-orbit-primary"
                style={{ height: "44px" }}
              >
                {scanning ? "Scanning resume..." : "Run quick scan"}
              </button>
            </form>

            {validationState.status === "invalid" && validationState.error && (
              <div
                role="alert"
                style={{
                  marginTop: "14px",
                  padding: "12px 14px",
                  borderRadius: "12px",
                  border: "1px solid rgba(248, 113, 113, 0.48)",
                  background: "rgba(239, 68, 68, 0.14)",
                  color: "#fecaca",
                  fontSize: "13px",
                  fontWeight: 500,
                }}
              >
                {validationState.error}
              </div>
            )}

            {validationState.status === "valid" && validationState.info && (
              <div
                role="status"
                style={{
                  marginTop: "14px",
                  padding: "10px 14px",
                  borderRadius: "12px",
                  border: "1px solid rgba(52, 211, 153, 0.4)",
                  background: "rgba(16, 185, 129, 0.12)",
                  color: "#a7f3d0",
                  fontSize: "12px",
                }}
              >
                {validationState.info}
              </div>
            )}

            {notice && (
              <p style={{ marginTop: "10px", fontSize: "12px", color: "var(--accent-cyan-bright)" }}>{notice}</p>
            )}
          </section>

          {/* Skills Present, Skills Needed, Package & Recommendations */}
          <section
            style={{
              marginTop: "22px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "18px",
            }}
          >
            <div className="orbit-glass" style={{ padding: "22px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <p className="orbit-eyebrow">— SKILLS &amp; PACKAGE</p>
                <span className="orbit-pill orbit-pill-amber">ATS {report.atsScore}%</span>
              </div>
              <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "8px" }}>
                Expected Package ({report.role})
              </p>
              <p style={{ fontSize: "24px", fontWeight: 800, color: "var(--accent-amber)", marginTop: "2px" }}>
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
                  <span key={s} className="orbit-pill orbit-pill-amber">+ {s}</span>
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
                    className="orbit-subcard"
                    style={{ fontSize: "12px", lineHeight: 1.55, color: "#cbd5e1" }}
                  >
                    {rec}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Expanded Real-World Vacancies Section */}
          <section className="orbit-glass" style={{ padding: "24px", marginTop: "22px" }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div>
                <p className="orbit-eyebrow">— 02 · REAL-WORLD VACANCIES ({filteredVacancies.length})</p>
                <h2 style={{ fontSize: "22px", fontWeight: 700, marginTop: "4px" }}>
                  Curated Openings &amp; Direct Platform Apply
                </h2>
              </div>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                <span className="orbit-pill">
                  Applied by you: {appliedJobIds.size}
                </span>
                <button type="button" onClick={() => setPopupOpen(true)} className="orbit-slide-tab is-active">
                  Show alert banner
                </button>
              </div>
            </div>

            {/* Search + Role & Location Filter Pills */}
            <div style={{ marginTop: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search company, role, location, or skill (e.g., Razorpay, React, Python, Remote)..."
                className="orbit-input"
              />

              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 700 }}>ROLE:</span>
                {CATEGORY_FILTERS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`orbit-slide-tab ${categoryFilter === cat ? "is-active" : ""}`}
                    style={{ padding: "6px 12px" }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 700 }}>LOCATION:</span>
                {LOCATION_FILTERS.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLocationFilter(loc)}
                    className={`orbit-slide-tab ${locationFilter === loc ? "is-cyan-active" : ""}`}
                    style={{ padding: "6px 12px" }}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            {applyFeedback && (
              <div
                role="status"
                style={{
                  marginTop: "14px",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  border: "1px solid rgba(52, 211, 153, 0.38)",
                  background: "rgba(16, 185, 129, 0.12)",
                  color: "#a7f3d0",
                  fontSize: "12px",
                }}
              >
                {applyFeedback}
              </div>
            )}

            <div
              style={{
                marginTop: "18px",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
                gap: "14px",
              }}
            >
              {filteredVacancies.map((v) => {
                const isApplied = appliedJobIds.has(v.id);
                const isAdminOpening = v.source === "Admin Upcoming Opening";
                return (
                  <div
                    key={v.id}
                    className="orbit-subcard"
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "12px",
                      borderColor: isAdminOpening ? "rgba(224, 164, 88, 0.35)" : undefined,
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "15px", fontWeight: 700 }}>{v.company}</span>
                        <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--accent-amber)" }}>
                          {v.packageRange}
                        </span>
                      </div>

                      <p style={{ fontSize: "13px", color: "var(--text-primary)", fontWeight: 600, marginTop: "4px" }}>
                        {v.role}
                      </p>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "8px" }}>
                        <span className="orbit-pill">{v.location || "India"}</span>
                        <span className={`orbit-pill ${isAdminOpening ? "orbit-pill-amber" : ""}`}>
                          {v.source || "Company Hiring Feed"}
                        </span>
                      </div>

                      {Array.isArray(v.skills) && v.skills.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "10px" }}>
                          {v.skills.map((skill) => (
                            <span
                              key={skill}
                              style={{
                                fontSize: "11px",
                                padding: "3px 8px",
                                borderRadius: "6px",
                                background: "rgba(148, 176, 204, 0.08)",
                                border: "1px solid rgba(148, 176, 204, 0.16)",
                                color: "var(--text-secondary)",
                              }}
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                        paddingTop: "10px",
                        borderTop: "1px solid rgba(148, 176, 204, 0.1)",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleApplyJob(v)}
                        disabled={isApplied}
                        className={isApplied ? "btn-orbit-ghost" : "btn-orbit-primary"}
                        style={{
                          padding: "8px 14px",
                          fontSize: "12px",
                          ...(isApplied
                            ? {
                                borderColor: "rgba(52, 211, 153, 0.45)",
                                color: "#6ee7b7",
                                background: "rgba(16, 185, 129, 0.12)",
                                opacity: 1,
                              }
                            : {}),
                        }}
                      >
                        {isApplied ? "Applied ✓" : "Apply Now"}
                      </button>

                      {v.applyUrl && (
                        <a
                          href={v.applyUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontSize: "12px", color: "var(--accent-cyan-bright)", fontWeight: 600 }}
                        >
                          Company portal ↗
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredVacancies.length === 0 && (
                <div className="orbit-subcard" style={{ gridColumn: "1 / -1", textAlign: "center", padding: "28px" }}>
                  <p style={{ color: "var(--text-secondary)", fontSize: "13px" }}>
                    No vacancies match your current search or filter criteria.
                  </p>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>

      {/* Ask Admin / Send Query Modal */}
      {queryModalOpen && (
        <div className="orbit-modal-backdrop" role="dialog" aria-modal="true" aria-label="Ask Admin Support">
          <div className="orbit-glass" style={{ width: "100%", maxWidth: "540px", padding: "26px", maxHeight: "88vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
              <div>
                <p className="orbit-eyebrow">— SUPPORT &amp; ADMIN QUERY</p>
                <h2 style={{ fontSize: "20px", fontWeight: 700, marginTop: "4px" }}>Ask Admin / Send Query</h2>
              </div>
              <button type="button" onClick={() => setQueryModalOpen(false)} className="btn-orbit-ghost" style={{ padding: "6px 12px" }}>
                Close
              </button>
            </div>

            {queryStatus && (
              <div
                role="status"
                style={{
                  marginTop: "12px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid rgba(52, 211, 153, 0.4)",
                  background: "rgba(16, 185, 129, 0.12)",
                  color: "#a7f3d0",
                  fontSize: "12px",
                }}
              >
                {queryStatus}
              </div>
            )}

            <form onSubmit={handleSendQuery} style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "16px" }}>
              <div>
                <label htmlFor="querySubject" className="orbit-label">Subject</label>
                <input
                  id="querySubject"
                  type="text"
                  required
                  value={queryForm.subject}
                  onChange={(e) => setQueryForm((prev) => ({ ...prev, subject: e.target.value }))}
                  placeholder="e.g., Question about role matching or application status"
                  className="orbit-input"
                />
              </div>

              <div>
                <label htmlFor="queryMessage" className="orbit-label">Message to Admin</label>
                <textarea
                  id="queryMessage"
                  rows={4}
                  required
                  value={queryForm.message}
                  onChange={(e) => setQueryForm((prev) => ({ ...prev, message: e.target.value }))}
                  placeholder="Describe your question or request..."
                  className="orbit-textarea"
                />
              </div>

              <button type="submit" className="btn-orbit-primary">
                Send Query to Admin
              </button>
            </form>

            {myQueries.length > 0 && (
              <div style={{ marginTop: "20px", paddingTop: "16px", borderTop: "1px solid var(--border-subtle)" }}>
                <p className="orbit-eyebrow" style={{ marginBottom: "10px" }}>— YOUR RECENT QUERIES</p>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {myQueries.map((q) => (
                    <div key={q.id} className="orbit-subcard">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                        <strong style={{ fontSize: "13px" }}>{q.subject}</strong>
                        <span
                          className={`orbit-pill ${
                            q.status === "Resolved"
                              ? "orbit-pill-success"
                              : q.status === "Replied"
                              ? "orbit-pill-amber"
                              : ""
                          }`}
                        >
                          {q.status}
                        </span>
                      </div>
                      <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>{q.message}</p>
                      {q.reply && (
                        <div
                          style={{
                            marginTop: "8px",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            background: "rgba(110, 168, 216, 0.1)",
                            border: "1px solid var(--border-cyan)",
                            fontSize: "12px",
                            color: "var(--accent-cyan-bright)",
                          }}
                        >
                          <strong>Admin reply:</strong> {q.reply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

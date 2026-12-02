import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import OrbitalGlobe from "../components/OrbitalGlobe";

const ORBIT_STAGES = [
  {
    id: "scan",
    code: "— 01 · ROLE SCAN",
    title: "Ask what role you want. Scan in seconds.",
    copy: "Upload your resume, pick your target role, and immediately inspect present skills, missing skills, and concrete resume upgrades.",
    metricLabel: "SKILL ALIGNMENT",
    metricValue: "88%",
    rows: [
      { left: "Present in Resume", sub: "Python · SQL · REST APIs · Git", right: "4 matched" },
      { left: "Needed for Target Role", sub: "Docker · System Design · CI/CD", right: "3 priority" },
      { left: "Estimated Package", sub: "Market range for current profile", right: "₹8.5L – ₹14L" },
    ],
  },
  {
    id: "market",
    code: "— 02 · LIVE VACANCIES",
    title: "Real-world openings pop up when matched.",
    copy: "When companies publish hiring drives across news, social feeds, or job boards matching your target role, alerts surface right in your workspace.",
    metricLabel: "OPENINGS DETECTED",
    metricValue: "14 LIVE",
    rows: [
      { left: "Razorpay · SDE / Platform", sub: "Engineering Hiring Feed · 2h ago", right: "₹12L – ₹18L" },
      { left: "Zoho · Full-Stack Developer", sub: "Talent Announcement · 5h ago", right: "₹7.5L – ₹12L" },
      { left: "Freshworks · Product Engineer", sub: "Social Vacancy Alert · 9h ago", right: "₹9L – ₹15L" },
    ],
  },
  {
    id: "admin",
    code: "— 03 · ADMIN TELEMETRY",
    title: "Dedicated admin view for app & user scale.",
    copy: "Separates platform operations from candidate tools: track registered users, active sessions, scan runs, engineering user counts, and merged companies.",
    metricLabel: "REGISTERED USERS",
    metricValue: "148",
    rows: [
      { left: "Software Engineering Users", sub: "Segmented from resume & role data", right: "82 (55%)" },
      { left: "Active Users & Scans", sub: "Live sessions and completed runs", right: "64 / 312" },
      { left: "Connected & Merged Orgs", sub: "Partnered hiring & taxonomy feeds", right: "3 active" },
    ],
  },
];

export default function Landing() {
  const pageRef = useRef(null);
  const stageCardRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hemisphere, setHemisphere] = useState("daylight");

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".hero-stagger", {
        y: 24,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform",
      });
    }, pageRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!stageCardRef.current) return;
    gsap.fromTo(
      stageCardRef.current,
      { x: 26, opacity: 0.25 },
      { x: 0, opacity: 1, duration: 0.42, ease: "power2.out", clearProps: "transform" }
    );
  }, [activeIndex]);

  const currentStage = ORBIT_STAGES[activeIndex];

  return (
    <div ref={pageRef} className="orbit-shell">
      <OrbitalGlobe mode={hemisphere} />

      <div className="orbit-content">
        <header className="orbit-nav">
          <div className="orbit-nav-inner">
            <Link to="/" className="orbit-brand">
              <span className="orbit-brand-dot" />
              <span>RESUME ANALYSER</span>
            </Link>

            <div className="orbit-nav-actions">
              <Link to="/login" className="btn-orbit-ghost">
                Sign in
              </Link>
              <Link to="/register" className="btn-orbit-primary">
                Create account
              </Link>
            </div>
          </div>
        </header>

        <main className="orbit-container" style={{ paddingTop: "68px", paddingBottom: "110px" }}>
          <section style={{ maxWidth: "780px" }}>
            <p className="orbit-eyebrow hero-stagger" style={{ marginBottom: "14px" }}>
              — ROLE INTELLIGENCE &amp; LIVE VACANCY RADAR
            </p>
            <h1 className="orbit-hero-title hero-stagger">
              scan your resume.
              <br />
              land from a <span className="orbit-highlight">clearer orbit.</span>
            </h1>
            <p className="orbit-lead hero-stagger" style={{ marginTop: "20px" }}>
              Pick the job role you want, see the exact skills you have and need, check realistic market
              packages, and catch real-world openings as soon as companies post them.
            </p>

            <div
              className="hero-stagger"
              style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "28px" }}
            >
              <Link to="/login" className="btn-orbit-primary">
                Sign in to workspace
              </Link>
              <Link to="/register" className="btn-orbit-ghost">
                Create account
              </Link>
            </div>
          </section>

          {/* Sliding Stage Switcher + Glass Telemetry Card */}
          <section
            style={{
              marginTop: "56px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "24px",
              alignItems: "start",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <p className="orbit-eyebrow">{currentStage.code}</p>
              <h2 style={{ fontSize: "30px", fontWeight: 700, letterSpacing: "-0.025em", lineHeight: 1.15 }}>
                {currentStage.title}
              </h2>
              <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: 1.65 }}>
                {currentStage.copy}
              </p>

              <div className="orbit-slide-tabs" role="tablist" aria-label="Feature slides">
                {ORBIT_STAGES.map((stage, idx) => (
                  <button
                    key={stage.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    onClick={() => setActiveIndex(idx)}
                    className={`orbit-slide-tab ${idx === activeIndex ? "is-active" : ""}`}
                  >
                    0{idx + 1} · {stage.id.toUpperCase()}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px", paddingTop: "4px" }}>
                <span style={{ fontSize: "11px", color: "var(--text-muted)", marginRight: "4px" }}>
                  GLOBE VIEW:
                </span>
                <button
                  type="button"
                  onClick={() => setHemisphere("daylight")}
                  className={`orbit-slide-tab ${hemisphere === "daylight" ? "is-active" : ""}`}
                >
                  01 — Daylight
                </button>
                <button
                  type="button"
                  onClick={() => setHemisphere("night")}
                  className={`orbit-slide-tab ${hemisphere === "night" ? "is-active" : ""}`}
                >
                  02 — Night side
                </button>
              </div>
            </div>

            <div ref={stageCardRef} className="orbit-glass" style={{ padding: "24px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingBottom: "16px",
                  borderBottom: "1px solid var(--border-subtle)",
                }}
              >
                <span style={{ fontSize: "11px", letterSpacing: "0.14em", color: "var(--text-secondary)", fontWeight: 700 }}>
                  {currentStage.metricLabel}
                </span>
                <span style={{ fontSize: "22px", fontWeight: 800, color: "var(--accent-bright)" }}>
                  {currentStage.metricValue}
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "16px" }}>
                {currentStage.rows.map((row) => (
                  <div
                    key={row.left}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      padding: "12px 14px",
                      borderRadius: "12px",
                      background: "rgba(4, 7, 14, 0.65)",
                      border: "1px solid rgba(148, 163, 184, 0.1)",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 600, color: "#f8fafc" }}>{row.left}</div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>{row.sub}</div>
                    </div>
                    <span className="orbit-pill">{row.right}</span>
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
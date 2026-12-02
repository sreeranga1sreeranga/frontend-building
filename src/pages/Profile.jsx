import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAnalysisHistory } from "../services/historyService";

export default function Profile() {
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const [stats, setStats] = useState({ analyses: 0, latestScore: "—" });
  const [form, setForm] = useState(() => {
    try {
      const raw = localStorage.getItem("ra_user_profile");
      if (raw) return JSON.parse(raw);
    } catch {}
    return {
      fullName: "Suhaas R Naik",
      email: "candidate@resumeanalyser.ai",
      targetRole: "Software & Machine Learning Engineer",
      location: "Bengaluru, India",
      experience: "0-2 Years (Entry Level)",
      linkedin: "https://linkedin.com",
      github: "https://github.com/suhaas552",
      summary: "Passionate engineer focused on full-stack web development, database systems, and intelligent career tools."
    };
  });

  useEffect(() => {
    let cancelled = false;
    getAnalysisHistory()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.analyses) ? res.analyses : [];
        const latest = list[0]?.overall_score ?? list[0]?.ats_score;
        setStats({
          analyses: list.length,
          latestScore: latest != null ? `${latest}/100` : "—"
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const initials = (form.fullName || "RA")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join("") || "RA";

  const handleChange = (k, v) => {
    setSaved(false);
    setForm((prev) => ({ ...prev, [k]: v }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    localStorage.setItem("ra_user_profile", JSON.stringify(form));
    window.dispatchEvent(new Event("ra_profile_updated"));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    navigate("/login", { replace: true });
  };

  return (
    <div className="ra-profile-page">
      <style>{`
        .ra-profile-page {
          padding: 36px clamp(20px, 4vw, 48px) 64px;
          min-height: 100%;
          background: #f5f7fc;
          color: #172554;
          font-family: Inter, system-ui, sans-serif;
        }
        .ra-profile-wrap { max-width: 1180px; margin: 0 auto; }
        .ra-profile-top {
          display: flex; justify-content: space-between; align-items: flex-end;
          flex-wrap: wrap; gap: 16px; margin-bottom: 28px;
        }
        .ra-profile-eyebrow {
          color: #4f46e5; font-size: 12px; font-weight: 800; letter-spacing: 2px; margin: 0;
        }
        .ra-profile-title {
          font-size: 36px; font-weight: 800; margin: 6px 0; letter-spacing: -1px; color: #172554;
        }
        .ra-profile-sub { color: #64748b; margin: 0; font-size: 15px; }
        .ra-profile-actions { display: flex; gap: 10px; flex-wrap: wrap; }
        .ra-btn-secondary {
          padding: 10px 16px; background: #ffffff; color: #4338ca;
          border: 1px solid #c7d2fe; border-radius: 10px; font-weight: 600; cursor: pointer;
        }
        .ra-btn-danger {
          padding: 10px 16px; background: #fff1f2; color: #be123c;
          border: 1px solid #fecdd3; border-radius: 10px; font-weight: 600; cursor: pointer;
        }
        .ra-profile-grid {
          display: grid; grid-template-columns: minmax(290px, 360px) minmax(0, 1fr);
          gap: 24px; align-items: start;
        }
        @media (max-width: 900px) { .ra-profile-grid { grid-template-columns: 1fr; } }
        .ra-card {
          background: #ffffff; border: 1px solid #e2e8f0; border-radius: 18px;
          padding: 26px; box-shadow: 0 4px 18px rgba(15, 23, 42, 0.04);
        }
        .ra-avatar-row { display: flex; align-items: center; gap: 14px; margin-bottom: 20px; }
        .ra-avatar-box {
          width: 62px; height: 62px; border-radius: 15px;
          background: linear-gradient(135deg, #4f46e5, #6366f1); color: #ffffff;
          display: grid; place-items: center; font-weight: 800; font-size: 22px; flex-shrink: 0;
        }
        .ra-user-name { margin: 0; font-size: 19px; font-weight: 800; color: #172554; }
        .ra-user-role { margin: 3px 0 0; color: #64748b; font-size: 13px; }
        .ra-badge-active {
          display: inline-block; margin-top: 7px; padding: 3px 10px; border-radius: 999px;
          background: #dcfce7; color: #15803d; font-size: 11px; font-weight: 700;
        }
        .ra-stats-row {
          border-top: 1px solid #e2e8f0; padding-top: 16px;
          display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 18px;
        }
        .ra-stat-box {
          background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px;
        }
        .ra-stat-box.accent { background: #eef2ff; border-color: #c7d2fe; }
        .ra-stat-label { font-size: 11px; font-weight: 700; color: #64748b; }
        .ra-stat-box.accent .ra-stat-label { color: #4338ca; }
        .ra-stat-val { font-size: 24px; font-weight: 800; margin-top: 4px; color: #172554; }
        .ra-stat-box.accent .ra-stat-val { color: #4f46e5; }
        .ra-meta-list { display: flex; flex-direction: column; gap: 8px; font-size: 13px; color: #475569; }
        .ra-meta-list strong { color: #172554; }
        .ra-side-btns { margin-top: 20px; display: flex; flex-direction: column; gap: 10px; }
        .ra-btn-primary {
          width: 100%; padding: 12px 22px; background: #4f46e5; color: #ffffff;
          border: none; border-radius: 10px; font-weight: 700; font-size: 14px; cursor: pointer;
        }
        .ra-btn-ghost {
          width: 100%; padding: 12px 18px; background: #f8fafc; color: #172554;
          border: 1px solid #e2e8f0; border-radius: 10px; font-weight: 600; cursor: pointer;
        }
        .ra-form-head {
          display: flex; justify-content: space-between; align-items: center;
          margin-bottom: 20px; gap: 10px; flex-wrap: wrap;
        }
        .ra-form-title { margin: 0; font-size: 20px; font-weight: 800; color: #172554; }
        .ra-saved-pill {
          padding: 5px 12px; border-radius: 8px; background: #dcfce7;
          color: #15803d; font-size: 12px; font-weight: 700;
        }
        .ra-fields-grid {
          display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px;
        }
        .ra-field-full { grid-column: 1 / -1; }
        .ra-label {
          display: block; font-size: 11px; font-weight: 700;
          color: #475569; margin-bottom: 6px; letter-spacing: 0.6px;
        }
        .ra-input {
          width: 100%; padding: 11px 14px; border-radius: 10px;
          border: 1px solid #cbd5e1; background: #f8fafc; color: #172554;
          font-size: 14px; box-sizing: border-box;
        }
        .ra-textarea { resize: vertical; font-family: inherit; }
        .ra-form-footer { margin-top: 22px; display: flex; justify-content: flex-end; }
        .ra-save-btn { width: auto; }

        html[data-theme='dark'] .ra-profile-page { background: #0b1020; color: #f1f5f9; }
        html[data-theme='dark'] .ra-profile-eyebrow { color: #818cf8; }
        html[data-theme='dark'] .ra-profile-title,
        html[data-theme='dark'] .ra-user-name,
        html[data-theme='dark'] .ra-form-title,
        html[data-theme='dark'] .ra-stat-val,
        html[data-theme='dark'] .ra-meta-list strong { color: #f8fafc; }
        html[data-theme='dark'] .ra-profile-sub,
        html[data-theme='dark'] .ra-user-role,
        html[data-theme='dark'] .ra-meta-list,
        html[data-theme='dark'] .ra-label,
        html[data-theme='dark'] .ra-stat-label { color: #94a3b8; }
        html[data-theme='dark'] .ra-card {
          background: #131c31; border-color: #26324d;
          box-shadow: 0 10px 28px rgba(2, 6, 23, 0.45);
        }
        html[data-theme='dark'] .ra-stats-row { border-color: #26324d; }
        html[data-theme='dark'] .ra-stat-box { background: #19243d; border-color: #2b3957; }
        html[data-theme='dark'] .ra-stat-box.accent {
          background: rgba(79, 70, 229, 0.22); border-color: rgba(129, 140, 248, 0.45);
        }
        html[data-theme='dark'] .ra-stat-box.accent .ra-stat-label { color: #c7d2fe; }
        html[data-theme='dark'] .ra-stat-box.accent .ra-stat-val { color: #a5b4fc; }
        html[data-theme='dark'] .ra-btn-secondary {
          background: #19243d; color: #c7d2fe; border-color: #374151;
        }
        html[data-theme='dark'] .ra-btn-ghost {
          background: #19243d; color: #e2e8f0; border-color: #2b3957;
        }
        html[data-theme='dark'] .ra-btn-danger {
          background: rgba(190, 18, 60, 0.22); color: #fda4af; border-color: rgba(251, 113, 133, 0.4);
        }
        html[data-theme='dark'] .ra-badge-active,
        html[data-theme='dark'] .ra-saved-pill {
          background: rgba(21, 128, 61, 0.24); color: #86efac;
        }
        html[data-theme='dark'] .ra-input {
          background: #0d1424; border-color: #334155; color: #f8fafc;
        }
      `}</style>

      <div className="ra-profile-wrap">
        <div className="ra-profile-top">
          <div>
            <p className="ra-profile-eyebrow">MY WORKSPACE</p>
            <h1 className="ra-profile-title">My Profile</h1>
            <p className="ra-profile-sub">Manage your candidate identity, target roles, and workspace preferences.</p>
          </div>
          <div className="ra-profile-actions">
            <button type="button" className="ra-btn-secondary" onClick={() => navigate("/dashboard")}>
              Back to Dashboard
            </button>
            <button type="button" className="ra-btn-danger" onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        </div>

        <div className="ra-profile-grid">
          <div className="ra-card">
            <div className="ra-avatar-row">
              <div className="ra-avatar-box">{initials}</div>
              <div>
                <h2 className="ra-user-name">{form.fullName || "Candidate"}</h2>
                <p className="ra-user-role">{form.targetRole}</p>
                <span className="ra-badge-active">Active Candidate</span>
              </div>
            </div>

            <div className="ra-stats-row">
              <div className="ra-stat-box">
                <div className="ra-stat-label">ANALYSES RUN</div>
                <div className="ra-stat-val">{stats.analyses}</div>
              </div>
              <div className="ra-stat-box accent">
                <div className="ra-stat-label">LATEST SCORE</div>
                <div className="ra-stat-val">{stats.latestScore}</div>
              </div>
            </div>

            <div className="ra-meta-list">
              <div><strong>Location:</strong> {form.location}</div>
              <div><strong>Experience:</strong> {form.experience}</div>
              <div><strong>Email:</strong> {form.email}</div>
            </div>

            <div className="ra-side-btns">
              <button type="button" className="ra-btn-primary" onClick={() => navigate("/upload")}>
                Upload New Resume
              </button>
              <button type="button" className="ra-btn-ghost" onClick={() => navigate("/history")}>
                View Analysis History
              </button>
            </div>
          </div>

          <form onSubmit={handleSave} className="ra-card">
            <div className="ra-form-head">
              <h2 className="ra-form-title">Personal & Career Details</h2>
              {saved && <span className="ra-saved-pill">Profile saved</span>}
            </div>

            <div className="ra-fields-grid">
              <div>
                <label className="ra-label">FULL NAME</label>
                <input className="ra-input" value={form.fullName} onChange={(e) => handleChange("fullName", e.target.value)} />
              </div>
              <div>
                <label className="ra-label">EMAIL ADDRESS</label>
                <input className="ra-input" type="email" value={form.email} onChange={(e) => handleChange("email", e.target.value)} />
              </div>
              <div>
                <label className="ra-label">TARGET ROLE / HEADLINE</label>
                <input className="ra-input" value={form.targetRole} onChange={(e) => handleChange("targetRole", e.target.value)} />
              </div>
              <div>
                <label className="ra-label">PREFERRED LOCATION</label>
                <input className="ra-input" value={form.location} onChange={(e) => handleChange("location", e.target.value)} />
              </div>
              <div>
                <label className="ra-label">EXPERIENCE LEVEL</label>
                <select className="ra-input" value={form.experience} onChange={(e) => handleChange("experience", e.target.value)}>
                  <option>Student / Intern</option>
                  <option>0-2 Years (Entry Level)</option>
                  <option>2-5 Years (Mid Level)</option>
                  <option>5+ Years (Senior)</option>
                </select>
              </div>
              <div>
                <label className="ra-label">GITHUB PROFILE URL</label>
                <input className="ra-input" value={form.github} onChange={(e) => handleChange("github", e.target.value)} />
              </div>
              <div className="ra-field-full">
                <label className="ra-label">LINKEDIN PROFILE URL</label>
                <input className="ra-input" value={form.linkedin} onChange={(e) => handleChange("linkedin", e.target.value)} />
              </div>
              <div className="ra-field-full">
                <label className="ra-label">CAREER SUMMARY</label>
                <textarea rows={3} className="ra-input ra-textarea" value={form.summary} onChange={(e) => handleChange("summary", e.target.value)} />
              </div>
            </div>

            <div className="ra-form-footer">
              <button type="submit" className="ra-btn-primary ra-save-btn">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

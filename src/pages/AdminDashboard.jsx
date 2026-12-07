import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import OrbitalGlobe from "../components/OrbitalGlobe";
import {
  getAdminUsers,
  getAlertLogs,
  getApplications,
  getCompanyOutreach,
  getUpcomingOpenings,
  getUserQueries,
  saveAdminUsers,
  saveAlertLogs,
  saveApplications,
  saveCompanyOutreach,
  saveUpcomingOpenings,
  saveUserQueries,
} from "../utils/platformStore";

const ADMIN_TABS = [
  { id: "users", label: "01 · Users & Domains" },
  { id: "jobs", label: "02 · Applications & Openings" },
  { id: "companies", label: "03 · Company Outreach & Alerts" },
  { id: "queries", label: "04 · User Queries Inbox" },
];

const DOMAIN_FILTERS = ["All", "Software Engineering", "Data/ML", "Frontend", "Cloud/DevOps", "Product"];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { token, user, logout, apiBaseUrl } = useAuth();

  const [activeTab, setActiveTab] = useState("users");
  const [hemisphere, setHemisphere] = useState("night");
  const [actionToast, setActionToast] = useState("");

  // Core Admin Operational State
  const [users, setUsers] = useState(() => getAdminUsers());
  const [applications, setApplications] = useState(() => getApplications());
  const [openings, setOpenings] = useState(() => getUpcomingOpenings());
  const [outreachList, setOutreachList] = useState(() => getCompanyOutreach());
  const [alertLogs, setAlertLogs] = useState(() => getAlertLogs());
  const [queries, setQueries] = useState(() => getUserQueries());

  // Users Tab Filters
  const [userSearch, setUserSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Upcoming Openings Form (Create / Edit)
  const [editingOpeningId, setEditingOpeningId] = useState(null);
  const [openingForm, setOpeningForm] = useState({
    company: "",
    role: "",
    category: "Software Engineering",
    packageRange: "",
    location: "",
    skills: "",
    applyUrl: "",
  });

  // Company Alert / Email Modal
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [alertForm, setAlertForm] = useState({
    companyId: "",
    company: "",
    recipientEmail: "",
    alertType: "Vacancy Verification",
    subject: "",
    message: "",
  });

  // Inline Query Replies map: { [queryId]: string }
  const [replyDrafts, setReplyDrafts] = useState({});

  const showToast = (msg) => {
    setActionToast(msg);
    setTimeout(() => {
      setActionToast((cur) => (cur === msg ? "" : cur));
    }, 3600);
  };

  const handleSignOut = () => {
    logout();
    navigate("/", { replace: true });
  };

  // Sync with storage across tabs
  useEffect(() => {
    const onStorage = () => {
      setUsers(getAdminUsers());
      setApplications(getApplications());
      setOpenings(getUpcomingOpenings());
      setOutreachList(getCompanyOutreach());
      setAlertLogs(getAlertLogs());
      setQueries(getUserQueries());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Attempt optional backend admin telemetry hydrate without blocking local operations
  useEffect(() => {
    let active = true;
    async function hydrateFromBackend() {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      try {
        const res = await fetch(`${apiBaseUrl}/admin/overview`, { headers });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (Array.isArray(data?.users) && data.users.length > 0) {
          setUsers(data.users);
          saveAdminUsers(data.users);
        }
        if (Array.isArray(data?.applications) && data.applications.length > 0) {
          setApplications(data.applications);
          saveApplications(data.applications);
        }
        if (Array.isArray(data?.queries) && data.queries.length > 0) {
          setQueries(data.queries);
          saveUserQueries(data.queries);
        }
      } catch {
        // Fallback operational store already active
      }
    }
    hydrateFromBackend();
    return () => {
      active = false;
    };
  }, [apiBaseUrl, token]);

  // Live KPIs
  const kpis = useMemo(() => {
    const totalRegistered = users.length;
    const onlineActive = users.filter((u) => u.status === "Active" && u.online).length;
    const appliedCount = applications.length;
    const openUpcomingCount = openings.filter((o) => o.status !== "Closed").length;
    const unreadInquiries =
      outreachList.filter((c) => c.unread || c.status === "Pending Verification").length +
      queries.filter((q) => q.status === "Open").length;

    return [
      { label: "Total Registered Users", value: totalRegistered, tone: "cyan", sub: "Segmented by role & domain" },
      { label: "Active Users Online", value: onlineActive, tone: "success", sub: "Live active sessions" },
      { label: "Jobs Applied Through Platform", value: appliedCount, tone: "amber", sub: "Tracked candidate applications" },
      { label: "Upcoming Job Openings", value: openUpcomingCount, tone: "cyan", sub: "Synced to user vacancy feed" },
      { label: "Unread Company / User Inquiries", value: unreadInquiries, tone: "amber", sub: "Pending admin action" },
    ];
  }, [users, applications, openings, outreachList, queries]);

  // Tab 1: Users filtering & status toggle
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const matchSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.domain.toLowerCase().includes(q);
      const matchDomain = domainFilter === "All" || u.domain === domainFilter;
      const matchStatus = statusFilter === "All" || u.status === statusFilter;
      return matchSearch && matchDomain && matchStatus;
    });
  }, [users, userSearch, domainFilter, statusFilter]);

  const toggleUserStatus = async (targetUser) => {
    const nextStatus = targetUser.status === "Active" ? "Suspended" : "Active";
    const next = users.map((u) =>
      u.id === targetUser.id
        ? { ...u, status: nextStatus, online: nextStatus === "Active" ? u.online : false }
        : u
    );
    setUsers(next);
    saveAdminUsers(next);
    showToast(`${targetUser.name} marked as ${nextStatus}.`);

    try {
      await fetch(`${apiBaseUrl}/admin/users/${targetUser.id}/status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch {
      // Updated locally
    }
  };

  // Tab 2: Applications status & Upcoming Openings CRUD
  const updateApplicationStatus = async (appId, status) => {
    const next = applications.map((a) => (a.id === appId ? { ...a, status } : a));
    setApplications(next);
    saveApplications(next);
    showToast(`Application updated to "${status}".`);

    try {
      await fetch(`${apiBaseUrl}/admin/applications/${appId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status }),
      });
    } catch {
      // Updated locally
    }
  };

  const resetOpeningForm = () => {
    setEditingOpeningId(null);
    setOpeningForm({
      company: "",
      role: "",
      category: "Software Engineering",
      packageRange: "",
      location: "",
      skills: "",
      applyUrl: "",
    });
  };

  const handleSaveOpening = async (e) => {
    e.preventDefault();
    if (!openingForm.company.trim() || !openingForm.role.trim()) return;

    const skillsArr = openingForm.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    let next;
    if (editingOpeningId) {
      next = openings.map((o) =>
        o.id === editingOpeningId
          ? {
              ...o,
              company: openingForm.company.trim(),
              role: openingForm.role.trim(),
              category: openingForm.category,
              packageRange: openingForm.packageRange.trim() || "₹12L – ₹18L LPA",
              location: openingForm.location.trim() || "India · Hybrid",
              skills: skillsArr.length > 0 ? skillsArr : o.skills,
              applyUrl: openingForm.applyUrl.trim() || o.applyUrl,
            }
          : o
      );
      showToast(`Updated upcoming opening: ${openingForm.company} — ${openingForm.role}.`);
    } else {
      const created = {
        id: `adm-open-${Date.now()}`,
        company: openingForm.company.trim(),
        role: openingForm.role.trim(),
        category: openingForm.category,
        packageRange: openingForm.packageRange.trim() || "₹12L – ₹18L LPA",
        location: openingForm.location.trim() || "Bengaluru · Hybrid",
        source: "Admin Upcoming Opening",
        skills: skillsArr.length > 0 ? skillsArr : ["Python", "SQL", "System Design"],
        applyUrl: openingForm.applyUrl.trim() || "https://linkedin.com/jobs/",
        status: "Open",
        publishedAt: new Date().toISOString().slice(0, 10),
      };
      next = [created, ...openings];
      showToast(`Published "${created.role}" at ${created.company} to User Dashboard feed.`);
    }

    setOpenings(next);
    saveUpcomingOpenings(next);
    resetOpeningForm();

    try {
      await fetch(`${apiBaseUrl}/admin/openings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(next[0]),
      });
    } catch {
      // Saved locally and synced to Dashboard
    }
  };

  const startEditOpening = (opening) => {
    setEditingOpeningId(opening.id);
    setOpeningForm({
      company: opening.company || "",
      role: opening.role || "",
      category: opening.category || "Software Engineering",
      packageRange: opening.packageRange || "",
      location: opening.location || "",
      skills: (opening.skills || []).join(", "),
      applyUrl: opening.applyUrl || "",
    });
  };

  const toggleOpeningStatus = (openingId) => {
    const next = openings.map((o) =>
      o.id === openingId ? { ...o, status: o.status === "Closed" ? "Open" : "Closed" } : o
    );
    setOpenings(next);
    saveUpcomingOpenings(next);
    showToast("Updated opening availability on User Dashboard.");
  };

  // Tab 3: Company Outreach & Alert Modal
  const updateCompanyStatus = async (companyId, newStatus) => {
    const next = outreachList.map((c) =>
      c.id === companyId ? { ...c, status: newStatus, unread: false } : c
    );
    setOutreachList(next);
    saveCompanyOutreach(next);
    showToast(`Company status updated to "${newStatus}".`);

    try {
      await fetch(`${apiBaseUrl}/admin/companies/${companyId}/status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch {
      // Updated locally
    }
  };

  const openCompanyAlertModal = (companyRow = null) => {
    if (companyRow) {
      setAlertForm({
        companyId: companyRow.id,
        company: companyRow.company,
        recipientEmail: companyRow.contactEmail,
        alertType: companyRow.inquiryType || "Vacancy Verification",
        subject: `Re: ${companyRow.inquiryType} — ${companyRow.company}`,
        message: `Hello ${companyRow.company} team,\n\nWe have reviewed your hiring request on Resume Analyser and would like to confirm your active openings and candidate match feed.`,
      });
    } else {
      setAlertForm({
        companyId: "",
        company: "",
        recipientEmail: "",
        alertType: "Vacancy Verification",
        subject: "",
        message: "",
      });
    }
    setAlertModalOpen(true);
  };

  const handleSendCompanyAlert = async (e) => {
    e.preventDefault();
    if (!alertForm.company.trim() || !alertForm.subject.trim() || !alertForm.message.trim()) return;

    const newLog = {
      id: `log-${Date.now()}`,
      company: alertForm.company.trim(),
      recipientEmail: alertForm.recipientEmail.trim() || "hiring@company.com",
      alertType: alertForm.alertType,
      subject: alertForm.subject.trim(),
      sentAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    };
    const nextLogs = [newLog, ...alertLogs];
    setAlertLogs(nextLogs);
    saveAlertLogs(nextLogs);

    if (alertForm.companyId) {
      const nextOutreach = outreachList.map((c) =>
        c.id === alertForm.companyId ? { ...c, status: "Reply Sent", unread: false } : c
      );
      setOutreachList(nextOutreach);
      saveCompanyOutreach(nextOutreach);
    }

    setAlertModalOpen(false);
    showToast(`Alert dispatched to ${newLog.company} (${newLog.alertType}).`);

    try {
      await fetch(`${apiBaseUrl}/admin/company-alerts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(newLog),
      });
    } catch {
      // Saved locally
    }
  };

  // Tab 4: User Queries Reply & Resolve
  const handleReplyQuery = async (queryId) => {
    const draft = (replyDrafts[queryId] || "").trim();
    if (!draft) return;

    const next = queries.map((q) =>
      q.id === queryId ? { ...q, reply: draft, status: "Replied" } : q
    );
    setQueries(next);
    saveUserQueries(next);
    setReplyDrafts((prev) => ({ ...prev, [queryId]: "" }));
    showToast("Reply sent to user.");

    try {
      await fetch(`${apiBaseUrl}/admin/queries/${queryId}/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ reply: draft, status: "Replied" }),
      });
    } catch {
      // Saved locally
    }
  };

  const handleResolveQuery = async (queryId) => {
    const next = queries.map((q) => (q.id === queryId ? { ...q, status: "Resolved" } : q));
    setQueries(next);
    saveUserQueries(next);
    showToast("Query marked as Resolved.");

    try {
      await fetch(`${apiBaseUrl}/admin/queries/${queryId}/resolve`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      // Saved locally
    }
  };

  return (
    <div className="orbit-shell">
      <OrbitalGlobe mode={hemisphere} />
      <div className="orbit-content">
        <header className="orbit-nav">
          <div className="orbit-nav-inner">
            <div className="orbit-brand">
              <span className="orbit-brand-dot" />
              <span>RESUME ANALYSER · ADMIN OPERATIONS CONSOLE</span>
            </div>
            <div className="orbit-nav-actions">
              <div className="orbit-slide-tabs" style={{ padding: "4px" }}>
                <button
                  type="button"
                  onClick={() => setHemisphere("daylight")}
                  className={`orbit-slide-tab ${hemisphere === "daylight" ? "is-cyan-active" : ""}`}
                  style={{ padding: "5px 10px", fontSize: "11px" }}
                >
                  Amber Horizon
                </button>
                <button
                  type="button"
                  onClick={() => setHemisphere("night")}
                  className={`orbit-slide-tab ${hemisphere === "night" ? "is-cyan-active" : ""}`}
                  style={{ padding: "5px 10px", fontSize: "11px" }}
                >
                  Deep Obsidian
                </button>
              </div>
              <span className="orbit-pill orbit-pill-amber">ADMIN · {user?.email || "admin@platform"}</span>
              <button type="button" onClick={handleSignOut} className="btn-orbit-ghost">
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="orbit-container" style={{ paddingTop: "32px", paddingBottom: "96px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "12px" }}>
            <div>
              <p className="orbit-eyebrow">— PLATFORM CONTROL CENTER</p>
              <h1 style={{ fontSize: "30px", fontWeight: 800, letterSpacing: "-0.025em", marginTop: "6px" }}>
                Operations, Vacancies &amp; Outreach
              </h1>
            </div>
            <button type="button" onClick={() => openCompanyAlertModal(null)} className="btn-orbit-primary">
              + Send Email / Vacancy Alert to Company
            </button>
          </div>

          {actionToast && (
            <div
              role="status"
              style={{
                marginTop: "14px",
                padding: "11px 14px",
                borderRadius: "12px",
                border: "1px solid var(--border-active)",
                background: "rgba(224, 164, 88, 0.14)",
                color: "#fde6ba",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              {actionToast}
            </div>
          )}

          {/* Live Platform KPIs */}
          <section
            style={{
              marginTop: "22px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "14px",
            }}
          >
            {kpis.map((kpi) => (
              <div key={kpi.label} className="orbit-glass" style={{ padding: "18px 20px" }}>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  {kpi.label}
                </p>
                <p
                  style={{
                    fontSize: "30px",
                    fontWeight: 800,
                    marginTop: "8px",
                    color:
                      kpi.tone === "amber"
                        ? "var(--accent-amber)"
                        : kpi.tone === "success"
                        ? "var(--status-success)"
                        : "var(--accent-cyan-bright)",
                  }}
                >
                  {kpi.value}
                </p>
                <p style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "4px" }}>{kpi.sub}</p>
              </div>
            ))}
          </section>

          {/* Admin Console Navigation Tabs */}
          <div style={{ marginTop: "24px" }}>
            <div className="orbit-slide-tabs" role="tablist" aria-label="Admin sections">
              {ADMIN_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`orbit-slide-tab ${activeTab === tab.id ? "is-active" : ""}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* TAB 1: Registered & Active Users Table */}
          {activeTab === "users" && (
            <section className="orbit-glass" style={{ padding: "24px", marginTop: "18px" }}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "12px", alignItems: "center" }}>
                <div>
                  <p className="orbit-eyebrow">— USER DIRECTORY &amp; ROLE SEGMENTATION</p>
                  <h2 style={{ fontSize: "20px", fontWeight: 700, marginTop: "4px" }}>
                    Registered &amp; Active Users ({filteredUsers.length})
                  </h2>
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="orbit-select"
                    style={{ width: "auto", padding: "8px 12px", fontSize: "12px" }}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div style={{ marginTop: "14px", display: "flex", flexDirection: "column", gap: "10px" }}>
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search user name, email, or domain..."
                  className="orbit-input"
                />
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {DOMAIN_FILTERS.map((dom) => (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => setDomainFilter(dom)}
                      className={`orbit-slide-tab ${domainFilter === dom ? "is-cyan-active" : ""}`}
                      style={{ padding: "6px 12px" }}
                    >
                      {dom}
                    </button>
                  ))}
                </div>
              </div>

              <div className="orbit-table-wrap" style={{ marginTop: "16px" }}>
                <table className="orbit-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Domain</th>
                      <th>Status</th>
                      <th>Session</th>
                      <th>Resume Scans</th>
                      <th>Last Active</th>
                      <th>Account Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{u.name}</div>
                          <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{u.email}</div>
                        </td>
                        <td>
                          <span className="orbit-pill">{u.domain}</span>
                        </td>
                        <td>
                          <span
                            className={`orbit-pill ${
                              u.status === "Active" ? "orbit-pill-success" : "orbit-pill-danger"
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td style={{ fontSize: "12px", color: u.online ? "var(--status-success)" : "var(--text-muted)" }}>
                          {u.online ? "● Online" : "○ Offline"}
                        </td>
                        <td style={{ fontWeight: 700, color: "var(--accent-amber)" }}>{u.scans}</td>
                        <td style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{u.lastActive}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u)}
                            className="btn-orbit-ghost"
                            style={{ padding: "6px 12px", fontSize: "11px" }}
                          >
                            {u.status === "Active" ? "Suspend" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB 2: Job Applications & Upcoming Openings Manager */}
          {activeTab === "jobs" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px", marginTop: "18px" }}>
              {/* Jobs Applied Through Platform */}
              <section className="orbit-glass" style={{ padding: "24px" }}>
                <p className="orbit-eyebrow">— LIVE CANDIDATE APPLICATIONS</p>
                <h2 style={{ fontSize: "20px", fontWeight: 700, marginTop: "4px" }}>
                  Jobs Applied Through Platform ({applications.length})
                </h2>

                <div className="orbit-table-wrap" style={{ marginTop: "14px" }}>
                  <table className="orbit-table">
                    <thead>
                      <tr>
                        <th>Candidate</th>
                        <th>Target Role</th>
                        <th>Company</th>
                        <th>Package</th>
                        <th>Applied At</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {applications.map((app) => (
                        <tr key={app.id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{app.candidateName}</div>
                            <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{app.candidateEmail}</div>
                          </td>
                          <td style={{ fontWeight: 600 }}>{app.role}</td>
                          <td>{app.company}</td>
                          <td style={{ color: "var(--accent-amber)", fontWeight: 600 }}>{app.packageRange}</td>
                          <td style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{app.appliedAt}</td>
                          <td>
                            <select
                              value={app.status}
                              onChange={(e) => updateApplicationStatus(app.id, e.target.value)}
                              className="orbit-select"
                              style={{ width: "auto", padding: "6px 10px", fontSize: "12px" }}
                            >
                              <option value="Submitted">Submitted</option>
                              <option value="Shortlisted">Shortlisted</option>
                              <option value="Forwarded">Forwarded</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Upcoming Job Openings Publisher & Manager */}
              <section className="orbit-glass" style={{ padding: "24px" }}>
                <p className="orbit-eyebrow">— UPCOMING OPENINGS FEED MANAGER</p>
                <h2 style={{ fontSize: "20px", fontWeight: 700, marginTop: "4px" }}>
                  {editingOpeningId ? "Edit Upcoming Job Opening" : "Publish Upcoming Job Opening"}
                </h2>
                <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                  Openings published with status &quot;Open&quot; automatically appear on the User Dashboard&apos;s Real-World Vacancies feed.
                </p>

                <form
                  onSubmit={handleSaveOpening}
                  style={{
                    marginTop: "16px",
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                    gap: "12px",
                  }}
                >
                  <div>
                    <label className="orbit-label">Company Name</label>
                    <input
                      type="text"
                      required
                      value={openingForm.company}
                      onChange={(e) => setOpeningForm((p) => ({ ...p, company: e.target.value }))}
                      placeholder="e.g., Zerodha"
                      className="orbit-input"
                    />
                  </div>
                  <div>
                    <label className="orbit-label">Role Title</label>
                    <input
                      type="text"
                      required
                      value={openingForm.role}
                      onChange={(e) => setOpeningForm((p) => ({ ...p, role: e.target.value }))}
                      placeholder="e.g., Backend Engineer"
                      className="orbit-input"
                    />
                  </div>
                  <div>
                    <label className="orbit-label">Role Category</label>
                    <select
                      value={openingForm.category}
                      onChange={(e) => setOpeningForm((p) => ({ ...p, category: e.target.value }))}
                      className="orbit-select"
                    >
                      <option value="Software Engineering">Software Engineering</option>
                      <option value="Frontend">Frontend</option>
                      <option value="Data & ML">Data &amp; ML</option>
                      <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
                    </select>
                  </div>
                  <div>
                    <label className="orbit-label">Package Range (LPA)</label>
                    <input
                      type="text"
                      value={openingForm.packageRange}
                      onChange={(e) => setOpeningForm((p) => ({ ...p, packageRange: e.target.value }))}
                      placeholder="₹14L – ₹22L LPA"
                      className="orbit-input"
                    />
                  </div>
                  <div>
                    <label className="orbit-label">Location / Mode</label>
                    <input
                      type="text"
                      value={openingForm.location}
                      onChange={(e) => setOpeningForm((p) => ({ ...p, location: e.target.value }))}
                      placeholder="Bengaluru · Hybrid"
                      className="orbit-input"
                    />
                  </div>
                  <div>
                    <label className="orbit-label">Matched Skills (comma-separated)</label>
                    <input
                      type="text"
                      value={openingForm.skills}
                      onChange={(e) => setOpeningForm((p) => ({ ...p, skills: e.target.value }))}
                      placeholder="Python, Go, PostgreSQL"
                      className="orbit-input"
                    />
                  </div>
                  <div style={{ gridColumn: "1 / -1", display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                    <button type="submit" className="btn-orbit-primary">
                      {editingOpeningId ? "Save Opening Changes" : "Publish Upcoming Opening"}
                    </button>
                    {editingOpeningId && (
                      <button type="button" onClick={resetOpeningForm} className="btn-orbit-ghost">
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>

                <div className="orbit-table-wrap" style={{ marginTop: "18px" }}>
                  <table className="orbit-table">
                    <thead>
                      <tr>
                        <th>Company</th>
                        <th>Role</th>
                        <th>Package</th>
                        <th>Location</th>
                        <th>Status</th>
                        <th>Manage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {openings.map((op) => (
                        <tr key={op.id}>
                          <td style={{ fontWeight: 600 }}>{op.company}</td>
                          <td>{op.role}</td>
                          <td style={{ color: "var(--accent-amber)", fontWeight: 600 }}>{op.packageRange}</td>
                          <td style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{op.location}</td>
                          <td>
                            <span
                              className={`orbit-pill ${
                                op.status === "Closed" ? "orbit-pill-danger" : "orbit-pill-success"
                              }`}
                            >
                              {op.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: "6px" }}>
                              <button
                                type="button"
                                onClick={() => startEditOpening(op)}
                                className="btn-orbit-ghost"
                                style={{ padding: "5px 10px", fontSize: "11px" }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleOpeningStatus(op.id)}
                                className="btn-orbit-cyan"
                                style={{ padding: "5px 10px", fontSize: "11px" }}
                              >
                                {op.status === "Closed" ? "Reopen" : "Close"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: Company Outreach, Alerts & Vacancy Verification */}
          {activeTab === "companies" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px", marginTop: "18px" }}>
              <section className="orbit-glass" style={{ padding: "24px" }}>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "12px", alignItems: "center" }}>
                  <div>
                    <p className="orbit-eyebrow">— PARTNER &amp; HIRING COMPANY OUTREACH</p>
                    <h2 style={{ fontSize: "20px", fontWeight: 700, marginTop: "4px" }}>
                      Company Inquiries &amp; Vacancy Verification ({outreachList.length})
                    </h2>
                  </div>
                  <button type="button" onClick={() => openCompanyAlertModal(null)} className="btn-orbit-primary">
                    Send New Company Alert
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "16px" }}>
                  {outreachList.map((co) => (
                    <div key={co.id} className="orbit-subcard">
                      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "10px", alignItems: "center" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <strong style={{ fontSize: "15px" }}>{co.company}</strong>
                            <span className="orbit-pill">{co.inquiryType}</span>
                            <span
                              className={`orbit-pill ${
                                co.status === "Verified Vacancy" || co.status === "Partner Approved"
                                  ? "orbit-pill-success"
                                  : co.status === "Reply Sent"
                                  ? "orbit-pill-amber"
                                  : ""
                              }`}
                            >
                              {co.status}
                            </span>
                          </div>
                          <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
                            {co.contactEmail} · Received {co.receivedAt}
                          </p>
                        </div>

                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            onClick={() => updateCompanyStatus(co.id, "Verified Vacancy")}
                            className="btn-orbit-ghost"
                            style={{ padding: "6px 10px", fontSize: "11px" }}
                          >
                            Verify Vacancy
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCompanyStatus(co.id, "Partner Approved")}
                            className="btn-orbit-ghost"
                            style={{ padding: "6px 10px", fontSize: "11px" }}
                          >
                            Approve Partner
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCompanyStatus(co.id, "Reply Sent")}
                            className="btn-orbit-ghost"
                            style={{ padding: "6px 10px", fontSize: "11px" }}
                          >
                            Reply Sent
                          </button>
                          <button
                            type="button"
                            onClick={() => openCompanyAlertModal(co)}
                            className="btn-orbit-cyan"
                            style={{ padding: "6px 10px", fontSize: "11px" }}
                          >
                            Send Email / Alert
                          </button>
                        </div>
                      </div>

                      <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "10px", lineHeight: 1.55 }}>
                        {co.message}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="orbit-glass" style={{ padding: "24px" }}>
                <p className="orbit-eyebrow">— DISPATCHED COMPANY ALERTS LOG</p>
                <h3 style={{ fontSize: "17px", fontWeight: 700, marginTop: "4px" }}>
                  Sent Vacancy Alerts &amp; Emails ({alertLogs.length})
                </h3>
                <div className="orbit-table-wrap" style={{ marginTop: "12px" }}>
                  <table className="orbit-table">
                    <thead>
                      <tr>
                        <th>Company</th>
                        <th>Recipient</th>
                        <th>Alert Type</th>
                        <th>Subject</th>
                        <th>Sent At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {alertLogs.map((log) => (
                        <tr key={log.id}>
                          <td style={{ fontWeight: 600 }}>{log.company}</td>
                          <td style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{log.recipientEmail}</td>
                          <td>
                            <span className="orbit-pill orbit-pill-amber">{log.alertType}</span>
                          </td>
                          <td>{log.subject}</td>
                          <td style={{ fontSize: "12px", color: "var(--text-muted)" }}>{log.sentAt}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: User Queries & Support Inbox */}
          {activeTab === "queries" && (
            <section className="orbit-glass" style={{ padding: "24px", marginTop: "18px" }}>
              <p className="orbit-eyebrow">— CANDIDATE SUPPORT INBOX</p>
              <h2 style={{ fontSize: "20px", fontWeight: 700, marginTop: "4px" }}>
                User Queries &amp; Direct Replies ({queries.length})
              </h2>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginTop: "16px" }}>
                {queries.map((q) => (
                  <div key={q.id} className="orbit-subcard">
                    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "8px", alignItems: "center" }}>
                      <div>
                        <strong style={{ fontSize: "14px" }}>{q.subject}</strong>
                        <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
                          From {q.userName} ({q.userEmail}) · {q.createdAt}
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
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
                        {q.status !== "Resolved" && (
                          <button
                            type="button"
                            onClick={() => handleResolveQuery(q.id)}
                            className="btn-orbit-ghost"
                            style={{ padding: "5px 10px", fontSize: "11px" }}
                          >
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    </div>

                    <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "10px", lineHeight: 1.55 }}>
                      {q.message}
                    </p>

                    {q.reply && (
                      <div
                        style={{
                          marginTop: "10px",
                          padding: "10px 12px",
                          borderRadius: "10px",
                          background: "rgba(110, 168, 216, 0.1)",
                          border: "1px solid var(--border-cyan)",
                          fontSize: "12px",
                          color: "var(--accent-cyan-bright)",
                        }}
                      >
                        <strong>Admin Reply:</strong> {q.reply}
                      </div>
                    )}

                    <div style={{ display: "flex", gap: "8px", marginTop: "12px", flexWrap: "wrap" }}>
                      <input
                        type="text"
                        value={replyDrafts[q.id] || ""}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Type direct reply to user..."
                        className="orbit-input"
                        style={{ flex: "1 1 260px", padding: "9px 12px", fontSize: "13px" }}
                      />
                      <button
                        type="button"
                        onClick={() => handleReplyQuery(q.id)}
                        className="btn-orbit-primary"
                        style={{ padding: "9px 14px", fontSize: "12px" }}
                      >
                        Send Reply
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Send Email / Vacancy Alert to Company Modal */}
      {alertModalOpen && (
        <div className="orbit-modal-backdrop" role="dialog" aria-modal="true" aria-label="Send Company Alert">
          <div className="orbit-glass" style={{ width: "100%", maxWidth: "540px", padding: "26px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <p className="orbit-eyebrow">— COMPANY OUTREACH DISPATCH</p>
                <h2 style={{ fontSize: "20px", fontWeight: 700, marginTop: "4px" }}>
                  Send Email / Vacancy Alert
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAlertModalOpen(false)}
                className="btn-orbit-ghost"
                style={{ padding: "6px 12px" }}
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSendCompanyAlert} style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "16px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label className="orbit-label">Recipient Company</label>
                  <input
                    type="text"
                    required
                    value={alertForm.company}
                    onChange={(e) => setAlertForm((p) => ({ ...p, company: e.target.value }))}
                    placeholder="e.g., Razorpay"
                    className="orbit-input"
                  />
                </div>
                <div>
                  <label className="orbit-label">Company Email</label>
                  <input
                    type="email"
                    required
                    value={alertForm.recipientEmail}
                    onChange={(e) => setAlertForm((p) => ({ ...p, recipientEmail: e.target.value }))}
                    placeholder="talent@company.com"
                    className="orbit-input"
                  />
                </div>
              </div>

              <div>
                <label className="orbit-label">Alert Type</label>
                <select
                  value={alertForm.alertType}
                  onChange={(e) => setAlertForm((p) => ({ ...p, alertType: e.target.value }))}
                  className="orbit-select"
                >
                  <option value="Vacancy Verification">Vacancy Verification</option>
                  <option value="Partnership Merger">Partnership Merger</option>
                  <option value="Candidate Batch Alert">Candidate Batch Alert</option>
                </select>
              </div>

              <div>
                <label className="orbit-label">Subject</label>
                <input
                  type="text"
                  required
                  value={alertForm.subject}
                  onChange={(e) => setAlertForm((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="Subject line..."
                  className="orbit-input"
                />
              </div>

              <div>
                <label className="orbit-label">Message Body</label>
                <textarea
                  rows={4}
                  required
                  value={alertForm.message}
                  onChange={(e) => setAlertForm((p) => ({ ...p, message: e.target.value }))}
                  placeholder="Write your alert or verification message..."
                  className="orbit-textarea"
                />
              </div>

              <button type="submit" className="btn-orbit-primary">
                Send Alert Now
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

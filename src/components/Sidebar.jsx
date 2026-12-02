import { NavLink } from "react-router-dom";

export default function Sidebar() {
  const menuItems = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      ),
    },

    {
      name: "Upload Resume",
      path: "/upload-resume",
      icon: (
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M12 16V4" />
          <path d="m7 9 5-5 5 5" />
          <path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
        </svg>
      ),
    },

    {
      name: "Resume Analysis",
      path: "/analysis",
      icon: (
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M6 3h9l4 4v14H6z" />
          <path d="M14 3v5h5" />
          <path d="M9 13h6" />
          <path d="M9 17h4" />
        </svg>
      ),
    },

    {
      name: "Jobs",
      path: "/jobs",
      icon: (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M3 12h18" />
        </svg>
      ),
    },

    {
      name: "Recommendations",
      path: "/recommendations",
      icon: (
        <svg viewBox="0 0 24 24" fill="none">
          <path d="m12 3 2.1 4.3L19 8l-3.5 3.4.8 4.8L12 14l-4.3 2.2.8-4.8L5 8l4.9-.7z" />
          <path d="M7 20h10" />
        </svg>
      ),
    },

    {
      name: "History",
      path: "/history",
      icon: (
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M3 12a9 9 0 1 0 3-6.7" />
          <path d="M3 4v6h6" />
          <path d="M12 7v5l3 2" />
        </svg>
      ),
    },
  ];

  return (
    <aside className="app-sidebar">
      {/* BRAND */}

      <div className="sidebar-brand">
        <div className="sidebar-logo">RA</div>

        <div className="sidebar-brand-text">
          <strong>Resume Analyser</strong>
          <span>Career Intelligence</span>
        </div>
      </div>

      {/* WORKSPACE */}

      <div className="sidebar-section-label">
        WORKSPACE
      </div>

      {/* NAVIGATION */}

      <nav className="sidebar-navigation">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `sidebar-link ${
                isActive ? "sidebar-link-active" : ""
              }`
            }
          >
            <span className="sidebar-link-icon">
              {item.icon}
            </span>

            <span className="sidebar-link-text">
              {item.name}
            </span>

            <span className="sidebar-link-arrow">{">"}</span>
          </NavLink>
        ))}
      </nav>

      {/* BOTTOM */}

      <div className="sidebar-bottom">
        <div className="sidebar-divider" />

        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `sidebar-link ${
              isActive ? "sidebar-link-active" : ""
            }`
          }
        >
          <span className="sidebar-link-icon">
            <svg viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8" r="4" />

              <path d="M4 21c.8-4.2 3.5-6.5 8-6.5s7.2 2.3 8 6.5" />
            </svg>
          </span>

          <span className="sidebar-link-text">
            Profile
          </span>

          <span className="sidebar-link-arrow">{">"}</span>
        </NavLink>

        <div className="sidebar-version">
          <span className="sidebar-status-dot" />

          <span>Resume Analyser</span>

          <small>v1.0</small>
        </div>
      </div>
    </aside>
  );
}

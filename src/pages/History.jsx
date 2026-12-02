import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAnalysisHistory,
  getJobMatchHistory,
} from "../services/historyService";

const styles = {
  page: {
    minHeight: "100vh",
    padding: "40px",
    background: "#f5f7fc",
    color: "#172554",
  },
  eyebrow: {
    color: "#4f46e5",
    fontWeight: 800,
    fontSize: "12px",
    letterSpacing: "2px",
    margin: 0,
  },
  title: {
    fontSize: "clamp(30px, 4vw, 44px)",
    margin: "14px 0 8px",
    fontWeight: 800,
  },
  subtitle: {
    color: "#64748b",
    margin: 0,
  },
  panel: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "18px",
    padding: "28px",
    marginTop: "26px",
  },
  card: {
    background: "#fbfcff",
    border: "1px solid #e2e8f0",
    borderRadius: "14px",
    padding: "22px",
    marginTop: "16px",
  },
  button: {
    padding: "11px 17px",
    background: "#4f46e5",
    color: "#ffffff",
    border: "none",
    borderRadius: "9px",
    cursor: "pointer",
    fontWeight: 600,
  },
  secondaryButton: {
    padding: "10px 16px",
    background: "#ffffff",
    color: "#4338ca",
    border: "1px solid #c7d2fe",
    borderRadius: "9px",
    cursor: "pointer",
    fontWeight: 600,
  },
  badge: {
    background: "#eef2ff",
    color: "#4338ca",
    padding: "7px 12px",
    borderRadius: "8px",
    fontWeight: 700,
    fontSize: "13px",
  },
};

function formatScore(value) {
  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "N/A";
  }

  return `${Number(number.toFixed(1))}/100`;
}

function ScoreItem({ label, value }) {
  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "10px",
        padding: "14px",
        minWidth: "115px",
        flex: "1 1 115px",
      }}
    >
      <div
        style={{
          fontSize: "12px",
          color: "#64748b",
          marginBottom: "8px",
        }}
      >
        {label}
      </div>

      <strong style={{ color: "#172554", fontSize: "19px" }}>
        {formatScore(value)}
      </strong>
    </div>
  );
}

export default function History() {
  const navigate = useNavigate();

  const [analyses, setAnalyses] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("analyses");
  const [search, setSearch] = useState("");

  const loadHistory = async () => {
    setLoading(true);
    setError("");

    try {
      const [analysisResult, matchResult] = await Promise.allSettled([
        getAnalysisHistory(),
        getJobMatchHistory(),
      ]);

      if (analysisResult.status === "fulfilled") {
        setAnalyses(
          Array.isArray(analysisResult.value?.analyses)
            ? analysisResult.value.analyses
            : []
        );
      } else {
        setAnalyses([]);
      }

      if (matchResult.status === "fulfilled") {
        setMatches(
          Array.isArray(matchResult.value?.matches)
            ? matchResult.value.matches
            : []
        );
      } else {
        setMatches([]);
      }

      const failures = [analysisResult, matchResult].filter(
        (result) => result.status === "rejected"
      );

      if (failures.length > 0) {
        setError(
          failures.length === 2
            ? "Unable to load your history. Check that the backend is running and you are logged in."
            : "Some history data could not be loaded. You can retry."
        );
      }
    } catch (err) {
      setError(err.message || "Unable to load history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const filteredAnalyses = analyses.filter((item) =>
    String(item.original_filename || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredMatches = matches.filter((item) => {
    const text = [
      item.original_filename,
      item.job_title,
      item.company_name,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return text.includes(search.toLowerCase());
  });

  const currentItems =
    activeTab === "analyses" ? filteredAnalyses : filteredMatches;

  return (
    <div style={styles.page}>
      <p style={styles.eyebrow}>RESUME INTELLIGENCE</p>

      <h1 style={styles.title}>Resume History</h1>

      <p style={styles.subtitle}>
        Review previous analyses, track your scores, and revisit job matches.
      </p>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "16px",
          marginTop: "30px",
        }}
      >
        <div style={{ ...styles.panel, marginTop: 0, flex: "1 1 200px" }}>
          <p style={{ color: "#64748b", margin: "0 0 12px" }}>
            Resume analyses
          </p>

          <strong style={{ fontSize: "34px" }}>
            {analyses.length}
          </strong>
        </div>

        <div style={{ ...styles.panel, marginTop: 0, flex: "1 1 200px" }}>
          <p style={{ color: "#64748b", margin: "0 0 12px" }}>
            Job matches
          </p>

          <strong style={{ fontSize: "34px" }}>
            {matches.length}
          </strong>
        </div>
      </div>

      <section style={styles.panel}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <h2 style={{ margin: "0 0 8px", fontSize: "24px" }}>
              Your Resume History
            </h2>

            <p style={{ margin: 0, color: "#64748b" }}>
              Your saved analysis and matching records.
            </p>
          </div>

          <button
            type="button"
            style={styles.button}
            onClick={() => navigate("/upload-resume")}
          >
            + Upload Resume
          </button>
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            marginTop: "26px",
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab("analyses")}
            style={
              activeTab === "analyses"
                ? styles.button
                : styles.secondaryButton
            }
          >
            Resume Analyses ({analyses.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("matches")}
            style={
              activeTab === "matches"
                ? styles.button
                : styles.secondaryButton
            }
          >
            Job Matches ({matches.length})
          </button>

          <button
            type="button"
            onClick={loadHistory}
            disabled={loading}
            style={{
              ...styles.secondaryButton,
              marginLeft: "auto",
              opacity: loading ? 0.6 : 1,
            }}
          >
            Refresh
          </button>
        </div>

        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by resume, job title, or company..."
          aria-label="Search history"
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "14px 16px",
            marginTop: "22px",
            border: "1px solid #dbe3f0",
            borderRadius: "10px",
            background: "#ffffff",
            color: "#172554",
            fontSize: "14px",
          }}
        />

        {error && (
          <div
            role="alert"
            style={{
              marginTop: "20px",
              padding: "15px",
              background: "#fff1f2",
              border: "1px solid #fecdd3",
              borderRadius: "10px",
              color: "#be123c",
            }}
          >
            {error}
          </div>
        )}

        {loading ? (
          <p style={{ padding: "30px 0", color: "#64748b" }}>
            Loading your resume history...
          </p>
        ) : currentItems.length === 0 ? (
          <div
            style={{
              padding: "40px 20px",
              marginTop: "22px",
              border: "1px dashed #cbd5e1",
              borderRadius: "14px",
              textAlign: "center",
            }}
          >
            <h3 style={{ margin: "0 0 10px" }}>
              {search
                ? "No matching records"
                : activeTab === "analyses"
                  ? "No resume analyses found"
                  : "No job matches found"}
            </h3>

            <p style={{ color: "#64748b" }}>
              {search
                ? "Try a different search term."
                : activeTab === "analyses"
                  ? "Upload and analyse a resume to see it here."
                  : "Match a resume against a job to see the result here."}
            </p>
          </div>
        ) : activeTab === "analyses" ? (
          <div>
            {filteredAnalyses.map((item) => (
              <article
                key={item.analysis_id}
                style={styles.card}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: "14px",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <h3
                      style={{
                        margin: "0 0 9px",
                        fontSize: "19px",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {item.original_filename || "Untitled Resume"}
                    </h3>

                    <span style={{ color: "#64748b", fontSize: "13px" }}>
                      Analysis #{item.analysis_id}
                    </span>
                  </div>

                  <span style={styles.badge}>
                    Overall: {formatScore(item.overall_score)}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "12px",
                    marginTop: "20px",
                  }}
                >
                  <ScoreItem label="ATS" value={item.ats_score} />
                  <ScoreItem label="Skills" value={item.skills_score} />
                  <ScoreItem
                    label="Education"
                    value={item.education_score}
                  />
                  <ScoreItem
                    label="Experience"
                    value={item.experience_score}
                  />
                  <ScoreItem
                    label="Projects"
                    value={item.project_score}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "10px",
                    marginTop: "22px",
                  }}
                >
                  <button
                    type="button"
                    style={styles.button}
                    onClick={() =>
                      navigate(`/resume-analysis/${item.resume_id}`)
                    }
                  >
                    View Analysis
                  </button>

                  <button
                    type="button"
                    style={styles.secondaryButton}
                    onClick={() =>
                      navigate(`/resume-optimization/${item.resume_id}`)
                    }
                  >
                    Improve Resume
                  </button>

                  <button
                    type="button"
                    style={styles.secondaryButton}
                    onClick={() =>
                      navigate(`/jobs/${item.resume_id}`)
                    }
                  >
                    Job Matches
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div>
            {filteredMatches.map((item) => (
              <article key={item.match_id} style={styles.card}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: "15px",
                  }}
                >
                  <div>
                    <h3
                      style={{
                        margin: "0 0 8px",
                        fontSize: "19px",
                      }}
                    >
                      {item.job_title || "Untitled Job"}
                    </h3>

                    <p style={{ margin: "0 0 8px", color: "#64748b" }}>
                      {item.company_name || "Company not specified"}
                      {item.location ? ` · ${item.location}` : ""}
                    </p>

                    <p
                      style={{
                        color: "#64748b",
                        fontSize: "13px",
                        overflowWrap: "anywhere",
                      }}
                    >
                      Resume: {item.original_filename || "Untitled Resume"}
                    </p>
                  </div>

                  <span style={styles.badge}>
                    Match: {formatScore(item.match_score)}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "10px",
                    marginTop: "18px",
                  }}
                >
                  <button
                    type="button"
                    style={styles.button}
                    onClick={() =>
                      navigate(
                        `/jobs/${item.resume_id}/${item.job_id}`
                      )
                    }
                  >
                    View Job Match
                  </button>

                  <button
                    type="button"
                    style={styles.secondaryButton}
                    onClick={() =>
                      navigate(`/resume-analysis/${item.resume_id}`)
                    }
                  >
                    View Resume Analysis
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
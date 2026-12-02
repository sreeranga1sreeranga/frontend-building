import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API_BASE_URL from "../services/api";

export default function Jobs() {
  const navigate = useNavigate();
  const { resumeId } = useParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadRecommendations = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("access_token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await fetch(
          `${API_BASE_URL}/jobs/recommendations/${resumeId}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        let responseData = null;

        try {
          responseData = await response.json();
        } catch {
          responseData = null;
        }

        if (response.status === 401) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");

          navigate("/login", { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error(
            responseData?.detail ||
              responseData?.message ||
              "Unable to load job recommendations."
          );
        }

        if (!cancelled) {
          setData(responseData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.message ||
              "Something went wrong while loading job recommendations."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    if (resumeId) {
      loadRecommendations();
    }

    return () => {
      cancelled = true;
    };
  }, [resumeId, navigate]);

  const recommendations = Array.isArray(data?.recommendations)
    ? data.recommendations
    : [];

  const filename =
    data?.resume?.original_filename || `Resume #${resumeId}`;

  const getMatchScore = (job) => {
    const value =
      job?.match_score ??
      job?.score ??
      job?.match?.match_score ??
      0;

    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) {
      return 0;
    }

    return Math.max(0, Math.min(100, numericValue));
  };

  const getJobId = (job) => {
    return job?.job_id ?? job?.id ?? job?.job?.job_id;
  };

  const getJobTitle = (job) => {
    return (
      job?.job_title ??
      job?.title ??
      job?.job?.job_title ??
      "Untitled position"
    );
  };

  const getCompanyName = (job) => {
    return (
      job?.company_name ??
      job?.company ??
      job?.job?.company_name ??
      "Company not specified"
    );
  };

  const getLocation = (job) => {
    return (
      job?.location ??
      job?.job?.location ??
      "Location not specified"
    );
  };

  const getExperience = (job) => {
    return (
      job?.experience_required ??
      job?.experience ??
      job?.job?.experience_required ??
      "Not specified"
    );
  };

  const getMatchedCount = (job) => {
    if (job?.matched_skill_count !== undefined) {
      return job.matched_skill_count;
    }

    if (Array.isArray(job?.matched_skills)) {
      return job.matched_skills.length;
    }

    if (Array.isArray(job?.match?.matched_skills)) {
      return job.match.matched_skills.length;
    }

    return 0;
  };

  const getMissingCount = (job) => {
    if (job?.missing_skill_count !== undefined) {
      return job.missing_skill_count;
    }

    if (Array.isArray(job?.missing_skills)) {
      return job.missing_skills.length;
    }

    if (Array.isArray(job?.match?.missing_skills)) {
      return job.match.missing_skills.length;
    }

    return 0;
  };

  const getScoreLabel = (score) => {
    if (score >= 80) return "Excellent match";
    if (score >= 65) return "Strong match";
    if (score >= 50) return "Good potential";
    if (score >= 30) return "Partial match";
    return "Low match";
  };

  if (loading) {
    return (
      <div style={styles.statePage}>
        <div style={styles.loader} />

        <p style={styles.eyebrow}>
          JOB INTELLIGENCE
        </p>

        <h1 style={styles.stateTitle}>
          Finding your best matches
        </h1>

        <p style={styles.stateText}>
          Comparing your resume skills against available job
          opportunities...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.statePage}>
        <div style={styles.errorIcon}>!</div>

        <p style={styles.eyebrow}>
          JOB MATCHING ERROR
        </p>

        <h1 style={styles.stateTitle}>
          We couldn't load your job matches.
        </h1>

        <p style={styles.stateText}>
          {error}
        </p>

        <div style={styles.stateActions}>
          <button
            style={styles.primaryButton}
            onClick={() => window.location.reload()}
          >
            Try again
          </button>

          <button
            style={styles.secondaryButton}
            onClick={() =>
              navigate(`/resume-analysis/${resumeId}`)
            }
          >
            Back to analysis
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      {/* HEADER */}

      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>
            JOB INTELLIGENCE
          </p>

          <h1 style={styles.title}>
            Job matches
          </h1>

          <p style={styles.subtitle}>
            Discover roles ranked using the skills detected in
            your resume.
          </p>
        </div>

        <div style={styles.headerButtons}>
          <button
            style={styles.secondaryButton}
            onClick={() =>
              navigate(`/resume-analysis/${resumeId}`)
            }
          >
            ← Resume analysis
          </button>

          <button
            style={styles.primaryButton}
            onClick={() => navigate("/upload-resume")}
          >
            + New resume
          </button>
        </div>
      </header>

      {/* RESUME INFORMATION */}

      <section style={styles.resumeBar}>
        <div style={styles.resumeIcon}>
          ▤
        </div>

        <div style={{ flex: 1 }}>
          <div style={styles.smallLabel}>
            MATCHING JOBS FOR
          </div>

          <div style={styles.resumeName}>
            {filename}
          </div>
        </div>

        <div style={styles.jobCountBadge}>
          {recommendations.length}{" "}
          {recommendations.length === 1 ? "MATCH" : "MATCHES"}
        </div>
      </section>

      {/* SUMMARY */}

      <section style={styles.summaryGrid}>
        <article style={styles.summaryCard}>
          <span style={styles.summaryLabel}>
            JOBS ANALYSED
          </span>

          <strong style={styles.summaryNumber}>
            {data?.total_jobs ?? recommendations.length}
          </strong>

          <span style={styles.summaryDescription}>
            Available opportunities
          </span>
        </article>

        <article style={styles.summaryCardHighlight}>
          <span style={styles.summaryLabel}>
            BEST MATCH
          </span>

          <strong style={styles.summaryNumber}>
            {recommendations.length > 0
              ? `${Math.round(
                  Math.max(
                    ...recommendations.map((job) =>
                      getMatchScore(job)
                    )
                  )
                )}%`
              : "—"}
          </strong>

          <span style={styles.summaryDescription}>
            Highest compatibility
          </span>
        </article>

        <article style={styles.summaryCard}>
          <span style={styles.summaryLabel}>
            RESUME ID
          </span>

          <strong style={styles.summaryNumber}>
            #{resumeId}
          </strong>

          <span style={styles.summaryDescription}>
            Active resume
          </span>
        </article>
      </section>

      {/* JOB RESULTS */}

      <section style={styles.resultsHeader}>
        <div>
          <p style={styles.eyebrow}>
            RECOMMENDED ROLES
          </p>

          <h2 style={styles.sectionTitle}>
            Best opportunities for you
          </h2>
        </div>

        <p style={styles.resultDescription}>
          Jobs are ranked using your detected skills and the
          importance of each job requirement.
        </p>
      </section>

      {recommendations.length === 0 ? (
        <section style={styles.emptyCard}>
          <div style={styles.emptyIcon}>
            ◎
          </div>

          <h2 style={styles.emptyTitle}>
            No job recommendations yet
          </h2>

          <p style={styles.emptyText}>
            There are currently no jobs available for this
            resume. Once job descriptions are added, your
            matching opportunities will appear here.
          </p>

          <button
            style={styles.secondaryButton}
            onClick={() => navigate("/dashboard")}
          >
            Return to dashboard
          </button>
        </section>
      ) : (
        <section style={styles.jobList}>
          {recommendations.map((job, index) => {
            const score = getMatchScore(job);
            const jobId = getJobId(job);

            return (
              <article
                key={jobId ?? index}
                style={styles.jobCard}
              >
                <div style={styles.rankColumn}>
                  <span style={styles.rankLabel}>
                    RANK
                  </span>

                  <strong style={styles.rankNumber}>
                    {String(index + 1).padStart(2, "0")}
                  </strong>
                </div>

                <div style={styles.jobContent}>
                  <div style={styles.jobTop}>
                    <div>
                      <p style={styles.company}>
                        {getCompanyName(job)}
                      </p>

                      <h2 style={styles.jobTitle}>
                        {getJobTitle(job)}
                      </h2>
                    </div>

                    <div style={styles.matchArea}>
                      <div style={styles.matchNumber}>
                        {Math.round(score)}
                        <span style={styles.percent}>
                          %
                        </span>
                      </div>

                      <div style={styles.matchLabel}>
                        {getScoreLabel(score)}
                      </div>
                    </div>
                  </div>

                  <div style={styles.progressTrack}>
                    <div
                      style={{
                        ...styles.progressFill,
                        width: `${score}%`,
                      }}
                    />
                  </div>

                  <div style={styles.metaRow}>
                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>
                        LOCATION
                      </span>

                      <span style={styles.metaValue}>
                        {getLocation(job)}
                      </span>
                    </div>

                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>
                        EXPERIENCE
                      </span>

                      <span style={styles.metaValue}>
                        {getExperience(job)}
                      </span>
                    </div>

                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>
                        MATCHED
                      </span>

                      <span style={styles.metaValue}>
                        {getMatchedCount(job)} skills
                      </span>
                    </div>

                    <div style={styles.metaItem}>
                      <span style={styles.metaLabel}>
                        MISSING
                      </span>

                      <span style={styles.metaValue}>
                        {getMissingCount(job)} skills
                      </span>
                    </div>
                  </div>

                  <div style={styles.cardBottom}>
                    <div style={styles.scoreInfo}>
                      <span style={styles.scoreDot} />

                      Skill compatibility score
                    </div>

                    <button
                      style={{
                        ...styles.detailsButton,
                        opacity: jobId ? 1 : 0.5,
                        cursor: jobId
                          ? "pointer"
                          : "not-allowed",
                      }}
                      disabled={!jobId}
                      onClick={() => {
                        if (jobId) {
                          navigate(
                            `/jobs/${resumeId}/${jobId}`
                          );
                        }
                      }}
                    >
                      View detailed match →
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* FOOTER ACTION */}

      <section style={styles.bottomAction}>
        <div>
          <p style={styles.eyebrow}>
            IMPROVE YOUR MATCHES
          </p>

          <h2 style={styles.bottomTitle}>
            A stronger resume can unlock better opportunities.
          </h2>

          <p style={styles.bottomDescription}>
            Review your analysis, strengthen missing skills and
            compare your resume against individual roles.
          </p>
        </div>

        <button
          style={styles.primaryButton}
          onClick={() =>
            navigate(`/resume-analysis/${resumeId}`)
          }
        >
          Review resume →
        </button>
      </section>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background:
      "#f8faff",
    color: "#172554",
    padding: "72px clamp(28px, 7vw, 110px)",
    fontFamily:
      "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },

  header: {
    maxWidth: "1400px",
    margin: "0 auto 42px",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: "30px",
    flexWrap: "wrap",
  },

  eyebrow: {
    color: "#7c3aed",
    fontSize: "12px",
    fontWeight: "800",
    letterSpacing: "2.3px",
    margin: "0 0 14px",
  },

  title: {
    fontSize: "clamp(42px, 5vw, 70px)",
    lineHeight: "0.98",
    letterSpacing: "-3px",
    margin: 0,
    fontWeight: "800",
  },

  subtitle: {
    color: "#8f939b",
    fontSize: "16px",
    marginTop: "18px",
    maxWidth: "650px",
    lineHeight: "1.7",
  },

  headerButtons: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
  },

  primaryButton: {
    border: "none",
    borderRadius: "11px",
    background: "#7c3aed",
    color: "#ffffff",
    padding: "16px 25px",
    fontWeight: "750",
    fontSize: "14px",
    cursor: "pointer",
  },

  secondaryButton: {
    border: "1px solid #e5e7eb",
    borderRadius: "11px",
    background: "#ffffff",
    color: "#4338ca",
    padding: "15px 23px",
    fontWeight: "650",
    fontSize: "14px",
    cursor: "pointer",
  },

  resumeBar: {
    maxWidth: "1400px",
    margin: "0 auto 22px",
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: "16px",
    padding: "20px 24px",
    display: "flex",
    alignItems: "center",
    gap: "17px",
  },

  resumeIcon: {
    width: "46px",
    height: "46px",
    display: "grid",
    placeItems: "center",
    background: "#f3efff",
    borderRadius: "10px",
    color: "#7c3aed",
    fontSize: "21px",
  },

  smallLabel: {
    fontSize: "9px",
    color: "#777",
    letterSpacing: "1.5px",
    marginBottom: "5px",
  },

  resumeName: {
    color: "#172554",
    fontSize: "14px",
    fontWeight: "700",
  },

  jobCountBadge: {
    fontSize: "9px",
    letterSpacing: "1.2px",
    color: "#7c3aed",
    background: "#f3efff",
    padding: "8px 11px",
    borderRadius: "6px",
    fontWeight: "800",
  },

  summaryGrid: {
    maxWidth: "1400px",
    margin: "0 auto 36px",
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(230px, 1fr))",
    gap: "16px",
  },

  summaryCard: {
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: "16px",
    padding: "25px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },

  summaryCardHighlight: {
    background:
      "linear-gradient(135deg, #f3efff, #ffffff 75%)",
    border: "1px solid #ddd6fe",
    borderRadius: "16px",
    padding: "25px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },

  summaryLabel: {
    color: "#777",
    fontSize: "10px",
    letterSpacing: "1.5px",
    fontWeight: "700",
  },

  summaryNumber: {
    color: "#172554",
    fontSize: "35px",
    letterSpacing: "-1.5px",
  },

  summaryDescription: {
    color: "#777",
    fontSize: "12px",
  },

  resultsHeader: {
    maxWidth: "1400px",
    margin: "0 auto 22px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: "30px",
    flexWrap: "wrap",
  },

  sectionTitle: {
    margin: 0,
    fontSize: "26px",
    letterSpacing: "-0.8px",
  },

  resultDescription: {
    maxWidth: "480px",
    color: "#777",
    fontSize: "12px",
    lineHeight: "1.7",
    margin: 0,
  },

  jobList: {
    maxWidth: "1400px",
    margin: "0 auto 30px",
    display: "flex",
    flexDirection: "column",
    gap: "15px",
  },

  jobCard: {
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: "17px",
    display: "flex",
    overflow: "hidden",
  },

  rankColumn: {
    width: "95px",
    minWidth: "95px",
    borderRight: "1px solid #e9e5f5",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "7px",
    background: "#f8faff",
  },

  rankLabel: {
    fontSize: "8px",
    color: "#666",
    letterSpacing: "1.5px",
  },

  rankNumber: {
    color: "#7c3aed",
    fontSize: "24px",
  },

  jobContent: {
    padding: "27px",
    flex: 1,
    minWidth: 0,
  },

  jobTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "25px",
  },

  company: {
    margin: "0 0 7px",
    color: "#7c3aed",
    fontSize: "11px",
    fontWeight: "800",
    letterSpacing: "1px",
    textTransform: "uppercase",
  },

  jobTitle: {
    color: "#172554",
    margin: 0,
    fontSize: "25px",
    letterSpacing: "-0.8px",
  },

  matchArea: {
    textAlign: "right",
    minWidth: "110px",
  },

  matchNumber: {
    color: "#172554",
    fontSize: "34px",
    fontWeight: "800",
    letterSpacing: "-1px",
  },

  percent: {
    color: "#7c3aed",
    fontSize: "17px",
    marginLeft: "2px",
  },

  matchLabel: {
    color: "#777",
    fontSize: "10px",
    marginTop: "3px",
  },

  progressTrack: {
    width: "100%",
    height: "5px",
    borderRadius: "10px",
    background: "#e9e5f5",
    overflow: "hidden",
    margin: "23px 0",
  },

  progressFill: {
    height: "100%",
    background: "#7c3aed",
    borderRadius: "10px",
    transition: "width .4s ease",
  },

  metaRow: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(130px, 1fr))",
    gap: "16px",
    paddingBottom: "22px",
  },

  metaItem: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },

  metaLabel: {
    color: "#64748b",
    fontSize: "8px",
    letterSpacing: "1.3px",
    fontWeight: "700",
  },

  metaValue: {
    color: "#475569",
    fontSize: "12px",
  },

  cardBottom: {
    borderTop: "1px solid #e2e8f0",
    paddingTop: "20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
  },

  scoreInfo: {
    color: "#64748b",
    fontSize: "11px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },

  scoreDot: {
    width: "6px",
    height: "6px",
    borderRadius: "50%",
    background: "#7c3aed",
  },

  detailsButton: {
    border: "1px solid #ddd6fe",
    borderRadius: "9px",
    background: "#f3efff",
    color: "#6d28d9",
    padding: "12px 18px",
    fontSize: "12px",
    fontWeight: "700",
  },

  emptyCard: {
    maxWidth: "1400px",
    margin: "0 auto 30px",
    minHeight: "330px",
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: "17px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    textAlign: "center",
    padding: "40px",
  },

  emptyIcon: {
    width: "60px",
    height: "60px",
    display: "grid",
    placeItems: "center",
    borderRadius: "50%",
    background: "#f3efff",
    border: "1px solid #ddd6fe",
    color: "#7c3aed",
    fontSize: "28px",
    marginBottom: "20px",
  },

  emptyTitle: {
    margin: "0 0 10px",
    fontSize: "25px",
  },

  emptyText: {
    maxWidth: "560px",
    color: "#777",
    lineHeight: "1.8",
    fontSize: "13px",
    margin: "0 0 24px",
  },

  bottomAction: {
    maxWidth: "1400px",
    margin: "0 auto",
    background:
      "linear-gradient(120deg, #ffffff, #f3efff)",
    border: "1px solid #e5e7eb",
    borderRadius: "16px",
    padding: "32px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "30px",
    flexWrap: "wrap",
  },

  bottomTitle: {
    margin: "0 0 10px",
    fontSize: "24px",
  },

  bottomDescription: {
    margin: 0,
    color: "#777",
    fontSize: "12px",
    lineHeight: "1.7",
  },

  statePage: {
    minHeight: "100vh",
    background: "#f8faff",
    color: "#172554",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    padding: "30px",
    fontFamily:
      "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },

  loader: {
    width: "55px",
    height: "55px",
    border: "4px solid #222",
    borderTop: "4px solid #7c3aed",
    borderRadius: "50%",
    marginBottom: "30px",
  },

  errorIcon: {
    width: "60px",
    height: "60px",
    borderRadius: "50%",
    border: "1px solid #7e161c",
    color: "#7c3aed",
    display: "grid",
    placeItems: "center",
    fontSize: "25px",
    marginBottom: "25px",
  },

  stateTitle: {
    fontSize: "36px",
    margin: "0 0 12px",
  },

  stateText: {
    color: "#888",
    maxWidth: "520px",
    lineHeight: "1.7",
  },

  stateActions: {
    display: "flex",
    gap: "12px",
    marginTop: "22px",
    flexWrap: "wrap",
    justifyContent: "center",
  },
};
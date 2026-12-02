import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API_BASE_URL from "../services/api";

export default function ResumeAnalysis() {
  const navigate = useNavigate();
  const { resumeId } = useParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const analyseResume = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("access_token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await fetch(
          `${API_BASE_URL}/analysis/${resumeId}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        let data = null;

        try {
          data = await response.json();
        } catch {
          data = null;
        }

        if (response.status === 401) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");

          navigate("/login", { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error(
            data?.detail ||
              data?.message ||
              "Unable to analyse this resume."
          );
        }

        if (!cancelled) {
          setAnalysis(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.message ||
              "Something went wrong while analysing the resume."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    if (resumeId) {
      analyseResume();
    }

    return () => {
      cancelled = true;
    };
  }, [resumeId, navigate]);

  const getValue = (...values) => {
    for (const value of values) {
      if (
        value !== undefined &&
        value !== null &&
        value !== ""
      ) {
        return value;
      }
    }

    return 0;
  };

  const toArray = (value) => {
    if (!value) {
      return [];
    }

    if (Array.isArray(value)) {
      return value;
    }

    if (typeof value === "string") {
      return value
        .split(/[,;\n]/)
        .map((item) => item.trim())
        .filter(Boolean);
    }

    return [];
  };

  const clampScore = (value) => {
    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) {
      return 0;
    }

    return Math.max(0, Math.min(100, numericValue));
  };

  if (loading) {
    return (
      <div style={styles.statePage}>
        <div style={styles.loader} />

        <p style={styles.eyebrow}>
          RESUME INTELLIGENCE
        </p>

        <h1 style={styles.stateTitle}>
          Analysing your resume
        </h1>

        <p style={styles.stateText}>
          Checking ATS readiness, skills and resume
          quality...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.statePage}>
        <div style={styles.errorIcon}>!</div>

        <p style={styles.eyebrow}>
          ANALYSIS ERROR
        </p>

        <h1 style={styles.stateTitle}>
          We couldn't analyse this resume.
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
              navigate("/upload-resume")
            }
          >
            Upload another
          </button>
        </div>
      </div>
    );
  }

  /*
   * IMPORTANT
   *
   * Actual backend structure:
   *
   * {
   *   resume: {...},
   *   analysis: {
   *     scores: {
   *       overall_score: 87,
   *       ats_score: 90
   *     }
   *   },
   *   optimization: {
   *     current_scores: {...}
   *   }
   * }
   */

  const overallScore = clampScore(
    getValue(
      analysis?.analysis?.scores?.overall_score,
      analysis?.optimization?.current_scores
        ?.overall_score,
      analysis?.overall_score,
      analysis?.analysis?.overall_score,
      analysis?.scores?.overall_score
    )
  );

  const atsScore = clampScore(
    getValue(
      analysis?.analysis?.scores?.ats_score,
      analysis?.optimization?.current_scores
        ?.ats_score,
      analysis?.ats_score,
      analysis?.analysis?.ats_score,
      analysis?.scores?.ats_score
    )
  );

  const skills = toArray(
    analysis?.analysis?.skills ||
      analysis?.skills ||
      analysis?.detected_skills
  );

  const strengths = toArray(
    analysis?.analysis?.strengths ||
      analysis?.strengths
  );

  const weaknesses = toArray(
    analysis?.analysis?.weaknesses ||
      analysis?.weaknesses ||
      analysis?.areas_for_improvement
  );

  const recommendations = toArray(
    analysis?.optimization?.recommendations ||
      analysis?.analysis?.suggestions ||
      analysis?.analysis?.recommendations ||
      analysis?.recommendations ||
      analysis?.suggestions
  );

  const filename =
    analysis?.resume?.original_filename ||
    analysis?.original_filename ||
    analysis?.filename ||
    `Resume #${resumeId}`;

  const analysisSummary =
    analysis?.analysis?.analysis_summary ||
    analysis?.analysis_summary ||
    "";

  return (
    <div style={styles.page}>
      {/* HEADER */}

      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>
            RESUME INTELLIGENCE
          </p>

          <h1 style={styles.title}>
            Resume analysis
          </h1>

          <p style={styles.subtitle}>
            See how your resume performs and where it
            can improve.
          </p>
        </div>

        <div style={styles.headerButtons}>
          <button
            style={styles.secondaryButton}
            onClick={() =>
              navigate("/dashboard")
            }
          >Dashboard</button>

          <button
            style={styles.primaryButton}
            onClick={() =>
              navigate("/upload-resume")
            }
          >
            + Upload another
          </button>
        </div>
      </header>

      {/* FILE */}

      <section style={styles.fileBar}>
        <div style={styles.fileIcon}>DOC</div>

        <div style={{ flex: 1 }}>
          <div style={styles.fileLabel}>
            ANALYSED RESUME
          </div>

          <div style={styles.fileName}>
            {filename}
          </div>
        </div>

        <div style={styles.completedBadge}>
          ANALYSIS COMPLETE
        </div>
      </section>

      {/* SCORE CARDS */}

      <section style={styles.scoreGrid}>
        <article style={styles.scoreCard}>
          <div style={styles.cardTop}>
            <span style={styles.cardLabel}>
              OVERALL SCORE
            </span>

            <span style={styles.smallBadge}>
              RESUME
            </span>
          </div>

          <div style={styles.bigScore}>
            {Math.round(overallScore)}

            <span style={styles.scoreOutOf}>
              /100
            </span>
          </div>

          <p style={styles.muted}>
            Overall resume quality
          </p>

          <div style={styles.progressTrack}>
            <div
              style={{
                ...styles.progressFill,
                width: `${overallScore}%`,
              }}
            />
          </div>
        </article>

        <article
          style={styles.scoreCardHighlight}
        >
          <div style={styles.cardTop}>
            <span style={styles.cardLabel}>
              ATS READINESS
            </span>

            <span style={styles.smallBadge}>
              ATS
            </span>
          </div>

          <div style={styles.bigScore}>
            {Math.round(atsScore)}

            <span style={styles.scoreOutOf}>
              /100
            </span>
          </div>

          <p style={styles.muted}>
            Applicant tracking system compatibility
          </p>

          <div style={styles.progressTrack}>
            <div
              style={{
                ...styles.progressFill,
                width: `${atsScore}%`,
              }}
            />
          </div>
        </article>

        <article style={styles.scoreCard}>
          <div style={styles.cardTop}>
            <span style={styles.cardLabel}>
              SKILLS FOUND
            </span>

            <span style={styles.smallBadge}>
              SKILLS
            </span>
          </div>

          <div style={styles.bigScore}>
            {skills.length}
          </div>

          <p style={styles.muted}>
            Skills detected from your resume
          </p>
        </article>
      </section>

      {/* MAIN CONTENT */}

      <section style={styles.mainGrid}>
        {/* SKILLS */}

        <article style={styles.largeCard}>
          <p style={styles.eyebrow}>
            SKILL INTELLIGENCE
          </p>

          <h2 style={styles.sectionTitle}>
            Detected skills
          </h2>

          <p style={styles.sectionDescription}>
            Skills identified from the content of your
            resume.
          </p>

          <div style={styles.tags}>
            {skills.length > 0 ? (
              skills.map((skill, index) => (
                <span
                  key={`${skill}-${index}`}
                  style={styles.tag}
                >
                  {typeof skill === "string"
                    ? skill
                    : skill?.skill_name ||
                      skill?.name ||
                      String(skill)}
                </span>
              ))
            ) : (
              <p style={styles.empty}>
                No skills were returned by the
                analyser.
              </p>
            )}
          </div>
        </article>

        {/* SCORE SNAPSHOT */}

        <article style={styles.sideCard}>
          <p style={styles.eyebrow}>
            SCORE SNAPSHOT
          </p>

          <h2 style={styles.sectionTitle}>
            Resume readiness
          </h2>

          <div style={styles.circleWrap}>
            <div
              style={{
                ...styles.circle,

                background: `conic-gradient(
                  #f20d19 ${
                    atsScore * 3.6
                  }deg,
                  #242424 0deg
                )`,
              }}
            >
              <div style={styles.circleInner}>
                <strong
                  style={styles.circleScore}
                >
                  {Math.round(atsScore)}
                </strong>

                <span
                  style={styles.circleText}
                >
                  ATS score
                </span>
              </div>
            </div>
          </div>

          <p style={styles.snapshotText}>
            Higher ATS compatibility improves the
            chance that automated recruitment systems
            can correctly read and process your resume.
          </p>
        </article>
      </section>

      {/* ANALYSIS SUMMARY */}

      {analysisSummary && (
        <section style={styles.summaryCard}>
          <div style={styles.summaryAccent}>
            AI
          </div>

          <div>
            <p style={styles.eyebrow}>
              ANALYSIS SUMMARY
            </p>

            <h2 style={styles.sectionTitle}>
              Resume overview
            </h2>

            <p style={styles.summaryText}>
              {analysisSummary}
            </p>
          </div>
        </section>
      )}

      {/* STRENGTHS + IMPROVEMENTS */}

      <section style={styles.twoColumn}>
        <article style={styles.largeCard}>
          <p style={styles.eyebrow}>
            WHAT WORKS
          </p>

          <h2 style={styles.sectionTitle}>
            Resume strengths
          </h2>

          <div style={styles.list}>
            {strengths.length > 0 ? (
              strengths.map(
                (item, index) => (
                  <div
                    key={index}
                    style={styles.listItem}
                  >
                    <span style={styles.check}>
                      Ã¢Å“â€œ
                    </span>

                    <span>
                      {typeof item === "string"
                        ? item
                        : item?.text ||
                          item?.message ||
                          String(item)}
                    </span>
                  </div>
                )
              )
            ) : (
              <p style={styles.empty}>
                No specific strengths were returned.
              </p>
            )}
          </div>
        </article>

        <article style={styles.largeCard}>
          <p style={styles.eyebrow}>
            WHAT TO IMPROVE
          </p>

          <h2 style={styles.sectionTitle}>
            Improvement areas
          </h2>

          <div style={styles.list}>
            {weaknesses.length > 0 ? (
              weaknesses.map(
                (item, index) => (
                  <div
                    key={index}
                    style={styles.listItem}
                  >
                    <span
                      style={styles.number}
                    >
                      {String(index + 1).padStart(
                        2,
                        "0"
                      )}
                    </span>

                    <span>
                      {typeof item === "string"
                        ? item
                        : item?.text ||
                          item?.message ||
                          String(item)}
                    </span>
                  </div>
                )
              )
            ) : (
              <p style={styles.empty}>
                No improvement areas were returned.
              </p>
            )}
          </div>
        </article>
      </section>

      {/* RECOMMENDATIONS */}

      <section
        style={styles.recommendationCard}
      >
        <div>
          <p style={styles.eyebrow}>
            NEXT MOVE
          </p>

          <h2 style={styles.sectionTitle}>
            Recommended improvements
          </h2>

          <p
            style={
              styles.sectionDescription
            }
          >
            Practical changes based on your resume
            analysis.
          </p>
        </div>

        <div
          style={styles.recommendationList}
        >
          {recommendations.length > 0 ? (
            recommendations.map(
              (item, index) => (
                <div
                  key={index}
                  style={
                    styles.recommendationItem
                  }
                >
                  <span
                    style={
                      styles.recommendationNumber
                    }
                  >
                    {String(index + 1).padStart(
                      2,
                      "0"
                    )}
                  </span>

                  <span>
                    {typeof item === "string"
                      ? item
                      : item?.text ||
                        item?.recommendation ||
                        item?.message ||
                        String(item)}
                  </span>
                </div>
              )
            )
          ) : (
            <p style={styles.empty}>
              No recommendations were returned by the
              analyser.
            </p>
          )}
        </div>
      </section>

      <section style={{ maxWidth: "1400px", margin: "0 auto 22px" }}>
  <button
    style={styles.primaryButton}
    onClick={() => navigate(`/resume-optimization/${resumeId}`)}
  >
    Improve Resume â†’
  </button>
</section>
{/* BOTTOM ACTION */}

      <section style={styles.bottomAction}>
        <div>
          <p style={styles.eyebrow}>
            TAKE IT FURTHER
          </p>

          <h2 style={styles.bottomTitle}>
            Find jobs that match this resume.
          </h2>
        </div>

        <button
          style={styles.primaryButton}
          onClick={() => navigate(`/resume-optimization/${resumeId}`)}
        >
          Explore job matches Ã¢â€ â€™
        </button>
      </section>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fd",
    color: "#182858",
    padding: "42px clamp(24px, 4vw, 64px) 80px",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  header: {
    maxWidth: "1400px",
    margin: "0 auto 38px",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: "30px",
    flexWrap: "wrap",
  },
  eyebrow: {
    color: "#5046ee",
    fontSize: "12px",
    fontWeight: "800",
    letterSpacing: "2.3px",
    margin: "0 0 14px",
  },
  title: {
    fontSize: "clamp(40px, 5vw, 64px)",
    lineHeight: "1.05",
    letterSpacing: "-2.5px",
    margin: 0,
    fontWeight: "800",
    color: "#182858",
  },
  subtitle: {
    color: "#647899",
    fontSize: "16px",
    marginTop: "18px",
  },
  headerButtons: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
  },
  primaryButton: {
    border: "none",
    borderRadius: "11px",
    background: "#5046ee",
    color: "#ffffff",
    padding: "16px 25px",
    fontWeight: "750",
    fontSize: "14px",
    cursor: "pointer",
  },
  secondaryButton: {
    border: "1px solid #dce3f4",
    borderRadius: "11px",
    background: "#ffffff",
    color: "#182858",
    padding: "15px 23px",
    fontWeight: "650",
    fontSize: "14px",
    cursor: "pointer",
  },
  fileBar: {
    maxWidth: "1400px",
    margin: "0 auto 22px",
    background: "#ffffff",
    border: "1px solid #dfe5f3",
    borderRadius: "16px",
    padding: "20px 24px",
    display: "flex",
    alignItems: "center",
    gap: "17px",
  },
  fileIcon: {
    width: "46px",
    height: "46px",
    display: "grid",
    placeItems: "center",
    background: "#eef1ff",
    borderRadius: "10px",
    color: "#5046ee",
    fontSize: "21px",
  },
  fileLabel: {
    fontSize: "9px",
    color: "#7b8baa",
    letterSpacing: "1.5px",
    marginBottom: "5px",
  },
  fileName: {
    fontSize: "14px",
    fontWeight: "700",
    color: "#182858",
    overflowWrap: "anywhere",
  },
  completedBadge: {
    fontSize: "9px",
    letterSpacing: "1.2px",
    color: "#4338ca",
    background: "#eef1ff",
    padding: "8px 11px",
    borderRadius: "6px",
    fontWeight: "800",
  },
  scoreGrid: {
    maxWidth: "1400px",
    margin: "0 auto 22px",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "16px",
  },
  scoreCard: {
    background: "#ffffff",
    border: "1px solid #dfe5f3",
    borderRadius: "16px",
    padding: "26px",
  },
  scoreCardHighlight: {
    background: "linear-gradient(135deg, #eef1ff 0%, #ffffff 65%)",
    border: "1px solid #dfe5f3",
    borderRadius: "16px",
    padding: "26px",
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardLabel: {
    color: "#6c7f9f",
    fontSize: "10px",
    letterSpacing: "1.4px",
    fontWeight: "700",
  },
  smallBadge: {
    border: "1px solid #dfe5f3",
    color: "#647899",
    background: "#f8faff",
    borderRadius: "20px",
    padding: "5px 9px",
    fontSize: "9px",
  },
  bigScore: {
    fontSize: "44px",
    fontWeight: "800",
    marginTop: "28px",
    letterSpacing: "-2px",
    color: "#182858",
  },
  scoreOutOf: {
    fontSize: "13px",
    color: "#7b8baa",
    marginLeft: "4px",
    fontWeight: "500",
  },
  muted: {
    color: "#647899",
    fontSize: "12px",
  },
  progressTrack: {
    width: "100%",
    height: "5px",
    borderRadius: "10px",
    background: "#e2e8f3",
    overflow: "hidden",
    marginTop: "22px",
  },
  progressFill: {
    height: "100%",
    background: "#5046ee",
    borderRadius: "10px",
    transition: "width 0.5s ease",
  },
  mainGrid: {
    maxWidth: "1400px",
    margin: "0 auto 22px",
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.7fr) minmax(300px, .8fr)",
    gap: "22px",
  },
  twoColumn: {
    maxWidth: "1400px",
    margin: "0 auto 22px",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))",
    gap: "22px",
  },
  largeCard: {
    background: "#ffffff",
    border: "1px solid #dfe5f3",
    borderRadius: "16px",
    padding: "30px",
  },
  sideCard: {
    background: "#ffffff",
    border: "1px solid #dfe5f3",
    borderRadius: "16px",
    padding: "30px",
  },
  summaryCard: {
    maxWidth: "1400px",
    margin: "0 auto 22px",
    background: "linear-gradient(120deg, #eef1ff, #ffffff 60%)",
    border: "1px solid #dfe5f3",
    borderRadius: "16px",
    padding: "30px",
    display: "flex",
    alignItems: "flex-start",
    gap: "20px",
  },
  summaryAccent: {
    minWidth: "48px",
    height: "48px",
    borderRadius: "12px",
    background: "#e7ebff",
    border: "1px solid #cdd6ff",
    color: "#5046ee",
    display: "grid",
    placeItems: "center",
    fontWeight: "900",
    fontSize: "12px",
    letterSpacing: "1px",
  },
  summaryText: {
    margin: "12px 0 0",
    color: "#647899",
    fontSize: "14px",
    lineHeight: "1.8",
    maxWidth: "950px",
  },
  sectionTitle: {
    margin: "0 0 8px",
    fontSize: "22px",
    letterSpacing: "-0.7px",
    color: "#182858",
  },
  sectionDescription: {
    color: "#647899",
    fontSize: "13px",
    lineHeight: "1.7",
    marginBottom: "24px",
  },
  tags: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
  },
  tag: {
    padding: "9px 13px",
    border: "1px solid #dce3f4",
    background: "#f5f7ff",
    color: "#283b68",
    borderRadius: "8px",
    fontSize: "12px",
  },
  circleWrap: {
    display: "flex",
    justifyContent: "center",
    padding: "28px 0",
  },
  circle: {
    width: "155px",
    height: "155px",
    borderRadius: "50%",
    padding: "9px",
  },
  circleInner: {
    width: "100%",
    height: "100%",
    borderRadius: "50%",
    background: "#ffffff",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    color: "#182858",
  },
  circleScore: {
    fontSize: "42px",
    color: "#182858",
    fontWeight: "800",
  },
  circleText: {
    color: "#647899",
    fontSize: "11px",
    marginTop: "3px",
  },
  snapshotText: {
    color: "#647899",
    lineHeight: "1.7",
    fontSize: "12px",
  },
  list: {
    marginTop: "24px",
    display: "flex",
    flexDirection: "column",
    gap: "13px",
  },
  listItem: {
    display: "flex",
    gap: "13px",
    alignItems: "flex-start",
    background: "#f8faff",
    border: "1px solid #e3e9f5",
    padding: "14px",
    borderRadius: "9px",
    color: "#344769",
    fontSize: "13px",
    lineHeight: "1.6",
  },
  check: {
    color: "#5046ee",
    fontWeight: "900",
  },
  number: {
    color: "#5046ee",
    fontSize: "10px",
    fontWeight: "800",
    marginTop: "4px",
  },
  recommendationCard: {
    maxWidth: "1400px",
    margin: "0 auto 22px",
    background: "linear-gradient(120deg, #ffffff, #f4f6ff)",
    border: "1px solid #dfe5f3",
    borderRadius: "16px",
    padding: "32px",
    display: "grid",
    gridTemplateColumns: "minmax(250px, .7fr) 1.3fr",
    gap: "40px",
  },
  recommendationList: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  recommendationItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: "14px",
    padding: "14px 0",
    borderBottom: "1px solid #e3e9f5",
    color: "#344769",
    fontSize: "13px",
    lineHeight: "1.6",
  },
  recommendationNumber: {
    color: "#5046ee",
    fontWeight: "800",
    fontSize: "10px",
    marginTop: "4px",
  },
  bottomAction: {
    maxWidth: "1400px",
    margin: "0 auto",
    background: "#ffffff",
    border: "1px solid #dfe5f3",
    borderRadius: "16px",
    padding: "30px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "25px",
    flexWrap: "wrap",
  },
  bottomTitle: {
    margin: 0,
    fontSize: "24px",
    color: "#182858",
  },
  empty: {
    color: "#7b8baa",
    fontSize: "13px",
  },
  statePage: {
    minHeight: "100vh",
    background: "#f4f6fd",
    color: "#182858",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    padding: "30px",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  loader: {
    width: "55px",
    height: "55px",
    border: "4px solid #e1e6f2",
    borderTop: "4px solid #5046ee",
    borderRadius: "50%",
    marginBottom: "30px",
  },
  errorIcon: {
    width: "60px",
    height: "60px",
    borderRadius: "50%",
    border: "1px solid #cdd6ff",
    background: "#eef1ff",
    color: "#5046ee",
    display: "grid",
    placeItems: "center",
    fontSize: "25px",
    marginBottom: "25px",
  },
  stateTitle: {
    fontSize: "36px",
    margin: "0 0 12px",
    color: "#182858",
  },
  stateText: {
    color: "#647899",
    maxWidth: "520px",
    lineHeight: "1.7",
  },
  stateActions: {
    display: "flex",
    gap: "12px",
    marginTop: "22px",
  },
};
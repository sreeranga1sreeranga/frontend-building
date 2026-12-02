import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API_BASE_URL from "../services/api";

export default function JobRecommendations() {
  const navigate = useNavigate();
  const { resumeId, jobId } = useParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadDetailedMatch = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("access_token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await fetch(
          `${API_BASE_URL}/jobs/${jobId}/match/${resumeId}`,
          {
            method: "POST",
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
              "Unable to generate the detailed job match."
          );
        }

        if (!cancelled) {
          setData(responseData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.message ||
              "Something went wrong while matching your resume."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    if (resumeId && jobId) {
      loadDetailedMatch();
    }

    return () => {
      cancelled = true;
    };
  }, [resumeId, jobId, navigate]);

  const toArray = (value) => {
    if (!value) return [];

    if (Array.isArray(value)) {
      return value;
    }

    if (typeof value === "string") {
      try {
        const parsed = JSON.parse(value);

        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        return value
          .split(/[,;\n]/)
          .map((item) => item.trim())
          .filter(Boolean);
      }
    }

    return [];
  };

  const safeNumber = (value) => {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return 0;
    }

    return Math.max(0, Math.min(100, number));
  };

  const displaySkill = (skill) => {
    if (typeof skill === "string") {
      return skill;
    }

    return (
      skill?.skill_name ||
      skill?.name ||
      skill?.skill ||
      "Unknown skill"
    );
  };

  const displayText = (item) => {
    if (typeof item === "string") {
      return item;
    }

    return (
      item?.message ||
      item?.text ||
      item?.recommendation ||
      item?.advice ||
      item?.description ||
      item?.title ||
      JSON.stringify(item)
    );
  };

  if (loading) {
    return (
      <div style={styles.statePage}>
        <div style={styles.loader} />

        <p style={styles.eyebrow}>
          JOB INTELLIGENCE
        </p>

        <h1 style={styles.stateTitle}>
          Building your detailed match
        </h1>

        <p style={styles.stateText}>
          Analysing skills, ATS compatibility, skill gaps and
          resume improvements for this role...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.statePage}>
        <div style={styles.errorIcon}>!</div>

        <p style={styles.eyebrow}>
          MATCHING ERROR
        </p>

        <h1 style={styles.stateTitle}>
          We couldn't complete this match.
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
              navigate(`/jobs/${resumeId}`)
            }
          >
            Back to matches
          </button>
        </div>
      </div>
    );
  }

  const job = data?.job || {};
  const resume = data?.resume || {};
  const match = data?.match || {};
  const skillGap = data?.skill_gap || {};
  const careerAdvice = data?.career_advice || {};
  const jdAnalysis = data?.jd_analysis || {};
  const jobAts = data?.job_ats || {};
  const optimization =
    data?.job_resume_optimization || {};

  const matchScore = safeNumber(
    match?.match_score ??
      data?.match_score ??
      0
  );

  const jobAtsScore = safeNumber(
    jobAts?.job_ats_score ??
      jobAts?.ats_score ??
      jobAts?.score ??
      0
  );

  const matchedSkills = toArray(
    match?.matched_skills
  );

  const missingSkills = toArray(
    match?.missing_skills
  );

  const matchRecommendations = toArray(
    match?.recommendations
  );

  const resumeSkills = toArray(
    data?.resume_skills
  );

  const jobSkills = toArray(
    data?.job_skills
  );

  const gapMissingSkills = toArray(
    skillGap?.missing_skills
  );

  const prioritySkills = toArray(
    skillGap?.priority_skills ||
      skillGap?.high_priority_skills ||
      skillGap?.skills_to_improve
  );

  const careerRecommendations = toArray(
    careerAdvice?.recommendations ||
      careerAdvice?.advice ||
      careerAdvice?.actions ||
      careerAdvice?.next_steps
  );

  const jdMatchedKeywords = toArray(
    jdAnalysis?.matched_keywords ||
      jdAnalysis?.matched_skills
  );

  const jdMissingKeywords = toArray(
    jdAnalysis?.missing_keywords ||
      jdAnalysis?.missing_skills
  );

  const optimizationRecommendations = toArray(
    optimization?.recommendations ||
      optimization?.suggestions ||
      optimization?.improvements
  );

  const getMatchLabel = () => {
    if (matchScore >= 85) return "Excellent match";
    if (matchScore >= 70) return "Strong match";
    if (matchScore >= 55) return "Good potential";
    if (matchScore >= 35) return "Partial match";
    return "Needs improvement";
  };

  return (
    <div style={styles.page}>
      {/* HEADER */}

      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>
            DETAILED JOB MATCH
          </p>

          <h1 style={styles.title}>
            {job?.job_title || "Job analysis"}
          </h1>

          <p style={styles.subtitle}>
            {job?.company_name ||
              "Company not specified"}
          </p>
        </div>

        <div style={styles.headerButtons}>
          <button
            style={styles.secondaryButton}
            onClick={() =>
              navigate(`/jobs/${resumeId}`)
            }
          >
            ← Job matches
          </button>

          <button
            style={styles.primaryButton}
            onClick={() =>
              navigate(
                `/resume-analysis/${resumeId}`
              )
            }
          >
            Resume analysis
          </button>
        </div>
      </header>

      {/* CONTEXT BAR */}

      <section style={styles.contextBar}>
        <div style={styles.contextIcon}>
          ◎
        </div>

        <div style={{ flex: 1 }}>
          <div style={styles.smallLabel}>
            ANALYSING
          </div>

          <div style={styles.contextTitle}>
            {resume?.original_filename ||
              `Resume #${resumeId}`}
          </div>
        </div>

        <div style={styles.contextMeta}>
          <span>
            {job?.location ||
              "Location not specified"}
          </span>

          <span style={styles.dot}>•</span>

          <span>
            {job?.experience_required ||
              "Experience not specified"}
          </span>
        </div>
      </section>

      {/* SCORE HERO */}

      <section style={styles.scoreHero}>
        <div style={styles.heroLeft}>
          <p style={styles.eyebrow}>
            COMPATIBILITY SCORE
          </p>

          <h2 style={styles.heroTitle}>
            {getMatchLabel()}
          </h2>

          <p style={styles.heroDescription}>
            Your resume has been compared against the
            skills and requirements configured for this
            position.
          </p>

          <div style={styles.heroProgress}>
            <div
              style={{
                ...styles.progressFill,
                width: `${matchScore}%`,
              }}
            />
          </div>
        </div>

        <div style={styles.heroScore}>
          <strong style={styles.heroNumber}>
            {Math.round(matchScore)}
          </strong>

          <span style={styles.heroPercent}>
            %
          </span>

          <span style={styles.heroScoreLabel}>
            JOB MATCH
          </span>
        </div>
      </section>

      {/* SCORE CARDS */}

      <section style={styles.scoreGrid}>
        <article style={styles.scoreCard}>
          <span style={styles.cardLabel}>
            MATCHED SKILLS
          </span>

          <strong style={styles.cardNumber}>
            {matchedSkills.length}
          </strong>

          <span style={styles.cardDescription}>
            Requirements already covered
          </span>
        </article>

        <article style={styles.scoreCard}>
          <span style={styles.cardLabel}>
            MISSING SKILLS
          </span>

          <strong style={styles.cardNumber}>
            {missingSkills.length}
          </strong>

          <span style={styles.cardDescription}>
            Skills to strengthen
          </span>
        </article>

        <article style={styles.scoreCardHighlight}>
          <span style={styles.cardLabel}>
            JOB ATS SCORE
          </span>

          <strong style={styles.cardNumber}>
            {Math.round(jobAtsScore)}
            <span style={styles.cardOutOf}>
              /100
            </span>
          </strong>

          <span style={styles.cardDescription}>
            ATS compatibility for this job
          </span>
        </article>

        <article style={styles.scoreCard}>
          <span style={styles.cardLabel}>
            TOTAL JOB SKILLS
          </span>

          <strong style={styles.cardNumber}>
            {jobSkills.length}
          </strong>

          <span style={styles.cardDescription}>
            Skills configured for this role
          </span>
        </article>
      </section>

      {/* MATCHED AND MISSING */}

      <section style={styles.twoColumn}>
        <article style={styles.panel}>
          <p style={styles.eyebrow}>
            YOUR ADVANTAGE
          </p>

          <h2 style={styles.sectionTitle}>
            Matched skills
          </h2>

          <p style={styles.sectionDescription}>
            Skills from your resume that match this
            position.
          </p>

          <div style={styles.tags}>
            {matchedSkills.length > 0 ? (
              matchedSkills.map(
                (skill, index) => (
                  <span
                    key={index}
                    style={styles.matchTag}
                  >
                    ✓ {displaySkill(skill)}
                  </span>
                )
              )
            ) : (
              <p style={styles.empty}>
                No matching skills were detected.
              </p>
            )}
          </div>
        </article>

        <article style={styles.panel}>
          <p style={styles.eyebrow}>
            SKILL GAP
          </p>

          <h2 style={styles.sectionTitle}>
            Missing skills
          </h2>

          <p style={styles.sectionDescription}>
            Skills required by this role that were not
            detected in your resume.
          </p>

          <div style={styles.tags}>
            {missingSkills.length > 0 ? (
              missingSkills.map(
                (skill, index) => (
                  <span
                    key={index}
                    style={styles.missingTag}
                  >
                    + {displaySkill(skill)}
                  </span>
                )
              )
            ) : (
              <p style={styles.successText}>
                Your resume covers every configured
                skill for this role.
              </p>
            )}
          </div>
        </article>
      </section>

      {/* SKILL GAP ANALYSIS */}

      <section style={styles.largePanel}>
        <div style={styles.sectionHeader}>
          <div>
            <p style={styles.eyebrow}>
              SKILL GAP INTELLIGENCE
            </p>

            <h2 style={styles.sectionTitle}>
              What should you learn next?
            </h2>
          </div>

          <div style={styles.miniBadge}>
            CAREER GROWTH
          </div>
        </div>

        {prioritySkills.length > 0 ||
        gapMissingSkills.length > 0 ? (
          <div style={styles.priorityList}>
            {(
              prioritySkills.length > 0
                ? prioritySkills
                : gapMissingSkills
            ).map((item, index) => (
              <div
                key={index}
                style={styles.priorityItem}
              >
                <span
                  style={styles.priorityNumber}
                >
                  {String(index + 1).padStart(
                    2,
                    "0"
                  )}
                </span>

                <div>
                  <strong
                    style={styles.priorityTitle}
                  >
                    {displaySkill(item)}
                  </strong>

                  {item?.importance && (
                    <div
                      style={
                        styles.priorityImportance
                      }
                    >
                      {item.importance} PRIORITY
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={styles.empty}>
            No additional priority skill gaps were
            returned.
          </p>
        )}
      </section>

      {/* JOB DESCRIPTION ANALYSIS */}

      <section style={styles.twoColumn}>
        <article style={styles.panel}>
          <p style={styles.eyebrow}>
            JOB DESCRIPTION
          </p>

          <h2 style={styles.sectionTitle}>
            Matching keywords
          </h2>

          <div style={styles.tags}>
            {jdMatchedKeywords.length > 0 ? (
              jdMatchedKeywords.map(
                (keyword, index) => (
                  <span
                    key={index}
                    style={styles.matchTag}
                  >
                    {displaySkill(keyword)}
                  </span>
                )
              )
            ) : (
              <p style={styles.empty}>
                No matching JD keywords were returned.
              </p>
            )}
          </div>
        </article>

        <article style={styles.panel}>
          <p style={styles.eyebrow}>
            KEYWORD OPPORTUNITY
          </p>

          <h2 style={styles.sectionTitle}>
            Missing keywords
          </h2>

          <div style={styles.tags}>
            {jdMissingKeywords.length > 0 ? (
              jdMissingKeywords.map(
                (keyword, index) => (
                  <span
                    key={index}
                    style={styles.missingTag}
                  >
                    {displaySkill(keyword)}
                  </span>
                )
              )
            ) : (
              <p style={styles.successText}>
                No important missing keywords were
                detected.
              </p>
            )}
          </div>
        </article>
      </section>

      {/* MATCH RECOMMENDATIONS */}

      <section style={styles.largePanel}>
        <p style={styles.eyebrow}>
          MATCH RECOMMENDATIONS
        </p>

        <h2 style={styles.sectionTitle}>
          Improve your compatibility
        </h2>

        <div style={styles.list}>
          {matchRecommendations.length > 0 ? (
            matchRecommendations.map(
              (item, index) => (
                <div
                  key={index}
                  style={styles.listItem}
                >
                  <span style={styles.listNumber}>
                    {String(index + 1).padStart(
                      2,
                      "0"
                    )}
                  </span>

                  <span>
                    {displayText(item)}
                  </span>
                </div>
              )
            )
          ) : (
            <p style={styles.empty}>
              No additional match recommendations were
              returned.
            </p>
          )}
        </div>
      </section>

      {/* CAREER ADVICE */}

      <section style={styles.careerCard}>
        <div style={styles.careerIntro}>
          <div style={styles.aiIcon}>
            AI
          </div>

          <div>
            <p style={styles.eyebrow}>
              CAREER ADVISOR
            </p>

            <h2 style={styles.sectionTitle}>
              Your next career moves
            </h2>

            <p style={styles.sectionDescription}>
              Improvement actions based on your skill
              gaps for this role.
            </p>
          </div>
        </div>

        <div style={styles.list}>
          {careerRecommendations.length > 0 ? (
            careerRecommendations.map(
              (item, index) => (
                <div
                  key={index}
                  style={styles.listItem}
                >
                  <span style={styles.check}>
                    ✓
                  </span>

                  <span>
                    {displayText(item)}
                  </span>
                </div>
              )
            )
          ) : (
            <p style={styles.empty}>
              No additional career advice was returned.
            </p>
          )}
        </div>
      </section>

      {/* RESUME OPTIMIZATION */}

      <section style={styles.optimizationCard}>
        <div>
          <p style={styles.eyebrow}>
            JOB-SPECIFIC OPTIMIZATION
          </p>

          <h2 style={styles.optimizationTitle}>
            Make your resume stronger for this role.
          </h2>

          <p style={styles.optimizationDescription}>
            These recommendations are generated
            specifically from this job's requirements
            and your current resume.
          </p>
        </div>

        <div style={styles.optimizationList}>
          {optimizationRecommendations.length > 0 ? (
            optimizationRecommendations.map(
              (item, index) => (
                <div
                  key={index}
                  style={styles.optimizationItem}
                >
                  <span
                    style={
                      styles.optimizationNumber
                    }
                  >
                    {String(index + 1).padStart(
                      2,
                      "0"
                    )}
                  </span>

                  <span>
                    {displayText(item)}
                  </span>
                </div>
              )
            )
          ) : (
            <p style={styles.empty}>
              No additional resume optimization
              suggestions were returned.
            </p>
          )}
        </div>
      </section>

      {/* RESUME SKILLS */}

      <section style={styles.largePanel}>
        <p style={styles.eyebrow}>
          RESUME SKILLS
        </p>

        <h2 style={styles.sectionTitle}>
          Skills detected in your resume
        </h2>

        <p style={styles.sectionDescription}>
          These are the skills used by the matching
          engine when comparing your resume with this
          job.
        </p>

        <div style={styles.tags}>
          {resumeSkills.length > 0 ? (
            resumeSkills.map(
              (skill, index) => (
                <span
                  key={index}
                  style={styles.normalTag}
                >
                  {displaySkill(skill)}
                </span>
              )
            )
          ) : (
            <p style={styles.empty}>
              No resume skills were returned.
            </p>
          )}
        </div>
      </section>

      {/* BOTTOM ACTION */}

      <section style={styles.bottomAction}>
        <div>
          <p style={styles.eyebrow}>
            KEEP EXPLORING
          </p>

          <h2 style={styles.bottomTitle}>
            Compare your resume with another role.
          </h2>

          <p style={styles.bottomDescription}>
            Return to your recommendations to see which
            opportunity fits you best.
          </p>
        </div>

        <button
          style={styles.primaryButton}
          onClick={() =>
            navigate(`/jobs/${resumeId}`)
          }
        >
          View all matches →
        </button>
      </section>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f5f7fc",
    color: "#172554",
    padding: "48px clamp(24px, 5vw, 72px)",
    fontFamily:
      "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },

  header: {
    maxWidth: "1400px",
    margin: "0 auto 32px",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: "24px",
    flexWrap: "wrap",
  },

  eyebrow: {
    color: "#4f46e5",
    fontSize: "12px",
    fontWeight: "800",
    letterSpacing: "2px",
    margin: "0 0 10px",
  },

  title: {
    fontSize: "clamp(32px, 4vw, 48px)",
    lineHeight: "1.1",
    letterSpacing: "-1.5px",
    margin: 0,
    fontWeight: "800",
    color: "#172554",
  },

  subtitle: {
    color: "#64748b",
    fontSize: "15px",
    marginTop: "10px",
  },

  headerButtons: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
  },

  primaryButton: {
    border: "none",
    borderRadius: "10px",
    background: "#4f46e5",
    color: "#ffffff",
    padding: "13px 20px",
    fontWeight: "600",
    fontSize: "14px",
    cursor: "pointer",
  },

  secondaryButton: {
    border: "1px solid #c7d2fe",
    borderRadius: "10px",
    background: "#ffffff",
    color: "#4338ca",
    padding: "12px 18px",
    fontWeight: "600",
    fontSize: "14px",
    cursor: "pointer",
  },

  contextBar: {
    maxWidth: "1400px",
    margin: "0 auto 20px",
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    padding: "20px 24px",
    display: "flex",
    alignItems: "center",
    gap: "16px",
    flexWrap: "wrap",
  },

  contextIcon: {
    width: "46px",
    height: "46px",
    borderRadius: "10px",
    background: "#eef2ff",
    color: "#4f46e5",
    display: "grid",
    placeItems: "center",
    fontSize: "20px",
  },

  smallLabel: {
    color: "#64748b",
    fontSize: "10px",
    fontWeight: "700",
    letterSpacing: "1.4px",
    marginBottom: "4px",
  },

  contextTitle: {
    fontSize: "15px",
    fontWeight: "700",
    color: "#172554",
  },

  contextMeta: {
    color: "#64748b",
    fontSize: "12px",
    display: "flex",
    gap: "10px",
    alignItems: "center",
  },

  dot: {
    color: "#4f46e5",
  },

  scoreHero: {
    maxWidth: "1400px",
    margin: "0 auto 20px",
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "18px",
    padding: "32px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "32px",
    flexWrap: "wrap",
  },

  heroLeft: {
    flex: 1,
    minWidth: "280px",
  },

  heroTitle: {
    margin: "0 0 10px",
    fontSize: "28px",
    letterSpacing: "-0.8px",
    color: "#172554",
  },

  heroDescription: {
    color: "#64748b",
    fontSize: "14px",
    lineHeight: "1.7",
    maxWidth: "650px",
  },

  heroProgress: {
    height: "8px",
    background: "#e2e8f0",
    borderRadius: "20px",
    overflow: "hidden",
    marginTop: "22px",
    maxWidth: "700px",
  },

  progressFill: {
    height: "100%",
    background: "#4f46e5",
    borderRadius: "20px",
    transition: "width .5s ease",
  },

  heroScore: {
    minWidth: "180px",
    textAlign: "center",
    display: "flex",
    alignItems: "baseline",
    justifyContent: "center",
    flexWrap: "wrap",
  },

  heroNumber: {
    fontSize: "64px",
    lineHeight: "1",
    letterSpacing: "-3px",
    fontWeight: "800",
    color: "#172554",
  },

  heroPercent: {
    color: "#4f46e5",
    fontSize: "24px",
    fontWeight: "800",
    marginLeft: "4px",
  },

  heroScoreLabel: {
    width: "100%",
    color: "#64748b",
    fontSize: "11px",
    fontWeight: "700",
    letterSpacing: "1.5px",
    marginTop: "8px",
  },

  scoreGrid: {
    maxWidth: "1400px",
    margin: "0 auto 20px",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "16px",
  },

  scoreCard: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "15px",
    padding: "24px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },

  scoreCardHighlight: {
    background: "#eef2ff",
    border: "1px solid #c7d2fe",
    borderRadius: "15px",
    padding: "24px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },

  cardLabel: {
    color: "#64748b",
    fontSize: "11px",
    fontWeight: "700",
    letterSpacing: "1.2px",
  },

  cardNumber: {
    fontSize: "34px",
    fontWeight: "800",
    letterSpacing: "-1px",
    color: "#172554",
  },

  cardOutOf: {
    fontSize: "13px",
    color: "#64748b",
    marginLeft: "4px",
  },

  cardDescription: {
    color: "#64748b",
    fontSize: "12px",
  },

  twoColumn: {
    maxWidth: "1400px",
    margin: "0 auto 20px",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))",
    gap: "20px",
  },

  panel: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    padding: "28px",
  },

  largePanel: {
    maxWidth: "1400px",
    margin: "0 auto 20px",
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    padding: "28px",
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "16px",
    alignItems: "flex-start",
    flexWrap: "wrap",
  },

  sectionTitle: {
    margin: "0 0 6px",
    fontSize: "21px",
    letterSpacing: "-0.5px",
    color: "#172554",
  },

  sectionDescription: {
    color: "#64748b",
    fontSize: "13px",
    lineHeight: "1.6",
    margin: "0 0 20px",
  },

  miniBadge: {
    color: "#4338ca",
    background: "#eef2ff",
    border: "1px solid #c7d2fe",
    borderRadius: "8px",
    padding: "6px 10px",
    fontSize: "11px",
    fontWeight: "700",
    letterSpacing: "1px",
  },

  tags: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
  },

  matchTag: {
    border: "1px solid #bbf7d0",
    background: "#f0fdf4",
    color: "#15803d",
    borderRadius: "8px",
    padding: "8px 12px",
    fontSize: "12px",
    fontWeight: "600",
  },

  missingTag: {
    border: "1px solid #fecdd3",
    background: "#fff1f2",
    color: "#be123c",
    borderRadius: "8px",
    padding: "8px 12px",
    fontSize: "12px",
    fontWeight: "600",
  },

  normalTag: {
    border: "1px solid #e2e8f0",
    background: "#f8fafc",
    color: "#172554",
    borderRadius: "8px",
    padding: "8px 12px",
    fontSize: "12px",
    fontWeight: "600",
  },

  successText: {
    color: "#15803d",
    fontSize: "14px",
    lineHeight: "1.6",
  },

  empty: {
    color: "#64748b",
    fontSize: "13px",
    lineHeight: "1.6",
  },

  priorityList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
    gap: "12px",
    marginTop: "20px",
  },

  priorityItem: {
    background: "#fbfcff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "16px",
    display: "flex",
    gap: "12px",
    alignItems: "center",
  },

  priorityNumber: {
    color: "#4f46e5",
    fontSize: "12px",
    fontWeight: "800",
  },

  priorityTitle: {
    color: "#172554",
    fontSize: "14px",
    fontWeight: "600",
  },

  priorityImportance: {
    color: "#64748b",
    fontSize: "10px",
    fontWeight: "700",
    letterSpacing: "1px",
    marginTop: "4px",
  },

  list: {
    marginTop: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },

  listItem: {
    background: "#fbfcff",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    padding: "14px",
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    color: "#172554",
    fontSize: "13px",
    lineHeight: "1.6",
  },

  listNumber: {
    color: "#4f46e5",
    fontSize: "11px",
    fontWeight: "800",
    marginTop: "2px",
  },

  check: {
    color: "#4f46e5",
    fontWeight: "800",
  },

  careerCard: {
    maxWidth: "1400px",
    margin: "0 auto 20px",
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    padding: "28px",
  },

  careerIntro: {
    display: "flex",
    gap: "16px",
    alignItems: "flex-start",
  },

  aiIcon: {
    minWidth: "48px",
    height: "48px",
    display: "grid",
    placeItems: "center",
    borderRadius: "11px",
    background: "#eef2ff",
    border: "1px solid #c7d2fe",
    color: "#4f46e5",
    fontWeight: "800",
    fontSize: "12px",
  },

  optimizationCard: {
    maxWidth: "1400px",
    margin: "0 auto 20px",
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    padding: "28px",
    display: "grid",
    gridTemplateColumns: "minmax(250px, .75fr) 1.25fr",
    gap: "36px",
  },

  optimizationTitle: {
    margin: "0 0 10px",
    fontSize: "24px",
    letterSpacing: "-0.8px",
    color: "#172554",
  },

  optimizationDescription: {
    color: "#64748b",
    fontSize: "13px",
    lineHeight: "1.7",
    maxWidth: "450px",
  },

  optimizationList: {
    display: "flex",
    flexDirection: "column",
  },

  optimizationItem: {
    display: "flex",
    gap: "12px",
    color: "#172554",
    fontSize: "13px",
    lineHeight: "1.6",
    padding: "14px 0",
    borderBottom: "1px solid #e2e8f0",
  },

  optimizationNumber: {
    color: "#4f46e5",
    fontSize: "11px",
    fontWeight: "800",
    marginTop: "2px",
  },

  bottomAction: {
    maxWidth: "1400px",
    margin: "0 auto",
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    padding: "28px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
  },

  bottomTitle: {
    margin: "0 0 6px",
    fontSize: "22px",
    color: "#172554",
  },

  bottomDescription: {
    color: "#64748b",
    fontSize: "13px",
    margin: 0,
  },

  statePage: {
    minHeight: "100vh",
    background: "#f5f7fc",
    color: "#172554",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    textAlign: "center",
    padding: "32px",
    fontFamily:
      "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },

  loader: {
    width: "52px",
    height: "52px",
    border: "4px solid #e2e8f0",
    borderTop: "4px solid #4f46e5",
    borderRadius: "50%",
    marginBottom: "24px",
  },

  errorIcon: {
    width: "56px",
    height: "56px",
    borderRadius: "50%",
    border: "1px solid #fecdd3",
    background: "#fff1f2",
    color: "#be123c",
    display: "grid",
    placeItems: "center",
    fontSize: "24px",
    fontWeight: "800",
    marginBottom: "20px",
  },

  stateTitle: {
    fontSize: "32px",
    margin: "0 0 10px",
    color: "#172554",
  },

  stateText: {
    color: "#64748b",
    maxWidth: "550px",
    lineHeight: "1.6",
  },

  stateActions: {
    display: "flex",
    gap: "12px",
    marginTop: "20px",
    flexWrap: "wrap",
    justifyContent: "center",
  },
};

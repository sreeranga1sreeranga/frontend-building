
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
} from "docx";
import { jsPDF } from "jspdf";
import API_BASE_URL from "../services/api";

const SECTION_LABELS = {
  summary: "Professional Summary",
  skills: "Technical Skills",
  education: "Education",
  experience: "Work Experience",
  projects: "Projects",
  certifications: "Certifications",
  achievements: "Achievements",
  languages: "Languages",
};

const SECTION_ORDER = Object.keys(SECTION_LABELS);

const theme = {
  background: "#f5f7fc",
  panel: "#ffffff",
  surface: "#eef2ff",
  border: "#e0e7f2",
  text: "#172554",
  muted: "#64748b",
  accent: "#4f46e5",
  green: "#16a34a",
};

const styles = {
  page: {
    minHeight: "100vh",
    background: theme.background,
    color: theme.text,
    padding: "32px 20px 80px",
    fontFamily: "Inter, Arial, sans-serif",
  },
  container: {
    maxWidth: 1160,
    margin: "0 auto",
  },
  card: {
    background: theme.panel,
    border: `1px solid ${theme.border}`,
    borderRadius: 16,
    padding: 24,
    marginBottom: 22,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "13px 14px",
    background: theme.background,
    color: theme.text,
    border: `1px solid ${theme.border}`,
    borderRadius: 9,
    fontSize: 14,
    outline: "none",
  },
  button: {
    padding: "12px 18px",
    background: theme.surface,
    color: theme.text,
    border: `1px solid ${theme.border}`,
    borderRadius: 9,
    cursor: "pointer",
    fontWeight: 700,
  },
  primary: {
    padding: "12px 18px",
    background: theme.accent,
    color: "#fff",
    border: "none",
    borderRadius: 9,
    cursor: "pointer",
    fontWeight: 700,
  },
  muted: {
    color: theme.muted,
    lineHeight: 1.65,
  },
  label: {
    display: "block",
    marginBottom: 8,
    fontSize: 13,
    fontWeight: 700,
  },
  flex: {
    display: "flex",
    gap: 12,
    flexWrap: "wrap",
    alignItems: "center",
  },
};

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

function displayItem(value) {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);

  if (value && typeof value === "object") {
    return (
      value.message ||
      value.suggestion ||
      value.recommendation ||
      value.text ||
      JSON.stringify(value)
    );
  }

  return "";
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string" && value.trim()) return [value];
  return [];
}

function getInitialResume(data) {
  const analysis = data?.analysis || {};
  const sections = analysis.sections || {};

  return {
    name: clean(analysis.name),
    email: clean(analysis.email),
    phone: clean(analysis.phone),
    location: "",
    linkedin: "",
    github: "",
    website: "",
    summary: clean(
      sections.summary ||
      sections.profile ||
      sections.objective
    ),
    skills: clean(sections.skills) ||
      asArray(analysis.skills).join(", "),
    education: clean(sections.education),
    experience: clean(sections.experience),
    projects: clean(sections.projects),
    certifications: clean(sections.certifications),
    achievements: clean(sections.achievements),
    languages: clean(sections.languages),
  };
}

function getRewriteRows(data) {
  const sections = data?.rewrite_suggestions?.sections || {};
  const result = [];

  for (const [section, items] of Object.entries(sections)) {
    if (!Array.isArray(items)) continue;

    items.forEach((item, index) => {
      const original = clean(item?.original);
      const suggested = clean(item?.suggested_rewrite);

      if (!original) return;

      result.push({
        id: `${section}-${index}`,
        section,
        original,
        suggested: suggested || original,
        selected: false,
        changes: asArray(item?.changes),
        suggestions: asArray(item?.suggestions),
      });
    });
  }

  return result;
}

function safeFileName(value) {
  return (
    String(value || "resume")
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 70) || "resume"
  );
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getResumeSections(resume) {
  return SECTION_ORDER.map((key) => ({
    key,
    title: SECTION_LABELS[key],
    content: clean(resume[key]),
  })).filter((section) => section.content);
}

function getContactLine(resume) {
  return [
    resume.email,
    resume.phone,
    resume.location,
    resume.linkedin,
    resume.github,
    resume.website,
  ]
    .map(clean)
    .filter(Boolean)
    .join(" | ");
}

function Field({ label, value, onChange, multiline = false, rows = 5 }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <label style={styles.label}>{label}</label>

      {multiline ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={rows}
          style={{
            ...styles.input,
            lineHeight: 1.65,
            resize: "vertical",
          }}
        />
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          style={styles.input}
        />
      )}
    </div>
  );
}

function FeedbackCard({ title, items }) {
  const values = asArray(items);

  if (!values.length) return null;

  return (
    <section style={styles.card}>
      <h2 style={{ marginTop: 0 }}>{title}</h2>

      <div style={{ display: "grid", gap: 10 }}>
        {values.map((item, index) => (
          <div
            key={index}
            style={{
              padding: 13,
              background: theme.surface,
              borderRadius: 8,
              lineHeight: 1.6,
            }}
          >
            {displayItem(item)}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function ResumeOptimization() {
  const { resumeId } = useParams();
  const navigate = useNavigate();

  const [resume, setResume] = useState(null);
  const [originalResume, setOriginalResume] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [rewriteRows, setRewriteRows] = useState([]);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("editor");

  useEffect(() => {
    const controller = new AbortController();

    async function loadResume() {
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
              Accept: "application/json",
            },
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (response.status === 401) {
          localStorage.removeItem("access_token");
          navigate("/login", { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error(
            typeof result.detail === "string"
              ? result.detail
              : "Unable to load resume data."
          );
        }

        const initial = getInitialResume(result);
        const extractedOriginal = { ...initial };

        const draftResponse = await fetch(
          `${API_BASE_URL}/resume-drafts/${resumeId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        if (!draftResponse.ok) {
          throw new Error("Unable to load saved resume draft.");
        }

        const draftResult = await draftResponse.json();

        if (draftResult.exists && draftResult.content) {
          Object.assign(initial, draftResult.content);
        }
        if (!controller.signal.aborted) {
          setAnalysisData(result);
          setResume(initial);
          setOriginalResume(extractedOriginal);
          setRewriteRows(getRewriteRows(result));
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load resume.");
        }
      } finally {        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadResume();

    return () => controller.abort();
  }, [resumeId, navigate]);

  const sections = useMemo(
    () => (resume ? getResumeSections(resume) : []),
    [resume]
  );

  const updateField = (field, value) => {
    setResume((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const replaceStatement = (text, original, suggested) => {
    if (!text || !original) return null;

    if (text.includes(original)) {
      return text.replace(original, suggested);
    }

    // PDF extraction can collapse or wrap whitespace differently.
    // Only replace when the normalized statement is an exact
    // match for one or more consecutive source lines.
    const normalize = (value) =>
      value.replace(/\s+/g, " ").trim();

    const lines = text.split("\n");

    for (let start = 0; start < lines.length; start++) {
      for (
        let end = start;
        end < Math.min(start + 12, lines.length);
        end++
      ) {
        const candidate = lines.slice(start, end + 1).join(" ");

        if (normalize(candidate) === normalize(original)) {
          return [
            ...lines.slice(0, start),
            suggested,
            ...lines.slice(end + 1),
          ].join("\n");
        }
      }
    }

    return null;
  };

  const applyRewrite = (row) => {
    const current = resume?.[row.section] || "";
    const updated = replaceStatement(
      current,
      row.original,
      row.suggested
    );

    if (updated === null) {
      setError(
        `Could not automatically locate this ${row.section} statement. ` +
        "You can copy the suggestion and edit the section manually."
      );
      return;
    }

    updateField(row.section, updated);

    setRewriteRows((previous) =>
      previous.map((item) =>
        item.id === row.id
          ? { ...item, selected: true }
          : item
      )
    );

    setError("");
  };

  const restoreRewrite = (row) => {
    const current = resume?.[row.section] || "";

    const updated = replaceStatement(
      current,
      row.suggested,
      row.original
    );

    if (updated === null) {
      setError(
        "The statement was edited after applying the suggestion. " +
        "Restore it manually to avoid losing your changes."
      );
      return;
    }

    updateField(row.section, updated);

    setRewriteRows((previous) =>
      previous.map((item) =>
        item.id === row.id
          ? { ...item, selected: false }
          : item
      )
    );

    setError("");
  };

  const resetResume = () => {
    if (!originalResume) return;

    const confirmed = window.confirm(
      "Restore the original extracted resume? All unsaved edits will be lost."
    );

    if (!confirmed) return;

    setResume({ ...originalResume });

    setRewriteRows((previous) =>
      previous.map((item) => ({
        ...item,
        selected: false,
      }))
    );

    setError("");
  };

  const saveDraft = async () => {
    if (!resume) return;

    try {
      setError("");

      const token = localStorage.getItem("access_token");

      const response = await fetch(
        `${API_BASE_URL}/resume-drafts/${resumeId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            content: resume,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Unable to save resume draft.");
      }

      alert("Resume draft saved successfully!");
    } catch (err) {
      setError(err.message || "Draft saving failed.");
    }
  };
  const downloadDocx = async () => {
    if (!resume) return;

    try {
      setExporting(true);
      setError("");

      const children = [];

      if (clean(resume.name)) {
        children.push(
          new Paragraph({
            text: clean(resume.name),
            heading: HeadingLevel.TITLE,
            spacing: { after: 100 },
          })
        );
      }

      const contact = getContactLine(resume);

      if (contact) {
        children.push(
          new Paragraph({
            text: contact,
            spacing: { after: 240 },
          })
        );
      }

      for (const section of sections) {
        children.push(
          new Paragraph({
            text: section.title.toUpperCase(),
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          })
        );

        const lines = section.content.split("\n");

        for (const line of lines) {
          const value = line.trim();

          if (!value) continue;

          const isBullet = /^[â€¢*-]\s*/.test(value);
          const cleaned = value.replace(/^[â€¢*-]\s*/, "");

          children.push(
            new Paragraph({
              children: [new TextRun(cleaned)],
              ...(isBullet
                ? { bullet: { level: 0 } }
                : {}),
              spacing: { after: 80 },
            })
          );
        }
      }

      const document = new Document({
        sections: [
          {
            properties: {},
            children,
          },
        ],
      });

      const blob = await Packer.toBlob(document);

      downloadBlob(
        blob,
        `${safeFileName(resume.name)}_optimized.docx`
      );
    } catch (err) {
      setError(err.message || "DOCX export failed.");
    } finally {
      setExporting(false);
    }
  };

  const downloadPdf = () => {
    if (!resume) return;

    try {
      setExporting(true);
      setError("");

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 18;
      const contentWidth = pageWidth - margin * 2;

      let y = 20;

      // Standard jsPDF fonts are limited to Latin characters.
      // Replace unsupported characters rather than producing
      // corrupted symbols in the exported PDF.
      const pdfSafe = (value) =>
        String(value || "")
          .replace(/[â€“â€”]/g, "-")
          .replace(/[â€˜â€™]/g, "'")
          .replace(/[â€œâ€]/g, '"')
          .replace(/[â€¢]/g, "-")
          .replace(/[^\x20-\x7E\n]/g, "");

      const ensureSpace = (height) => {
        if (y + height > pageHeight - margin) {
          pdf.addPage();
          y = 20;
        }
      };

      const writeText = (
        text,
        fontSize = 10,
        lineHeight = 5.5
      ) => {
        pdf.setFontSize(fontSize);

        const lines = pdf.splitTextToSize(
          pdfSafe(text),
          contentWidth
        );

        for (const line of lines) {
          ensureSpace(lineHeight);
          pdf.text(line, margin, y);
          y += lineHeight;
        }
      };

      pdf.setFont("helvetica", "bold");

      if (clean(resume.name)) {
        writeText(resume.name.toUpperCase(), 17, 8);
      }

      pdf.setFont("helvetica", "normal");

      const contact = getContactLine(resume);

      if (contact) {
        writeText(contact, 9, 5);
      }

      y += 5;

      for (const section of sections) {
        ensureSpace(18);

        pdf.setFont("helvetica", "bold");
        writeText(section.title.toUpperCase(), 12, 7);

        pdf.setDrawColor(180, 180, 180);
        pdf.line(margin, y, pageWidth - margin, y);

        y += 5;

        pdf.setFont("helvetica", "normal");

        const lines = section.content.split("\n");

        for (const line of lines) {
          const value = line.trim();

          if (!value) continue;

          writeText(value, 10, 5.5);
          y += 2;
        }

        y += 5;
      }

      pdf.save(
        `${safeFileName(resume.name)}_optimized.pdf`
      );
    } catch (err) {
      setError(err.message || "PDF export failed.");
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <main style={styles.page}>
        <div style={styles.container}>
          <section style={styles.card}>
            <h2>Loading Full Resume Generator...</h2>
            <p style={styles.muted}>
              Fetching extracted resume information and rewrite suggestions.
            </p>
          </section>
        </div>
      </main>
    );
  }

  if (!resume) {
    return (
      <main style={styles.page}>
        <div style={styles.container}>
          <section style={styles.card}>
            <h2>Unable to load resume</h2>
            <p style={{ color: "#fca5a5" }}>
              {error || "No resume data available."}
            </p>
            <button
              style={styles.button}
              onClick={() => navigate(`/resume-analysis/${resumeId}`)}
            >
              Back to Analysis
            </button>
          </section>
        </div>
      </main>
    );
  }

  const scores = analysisData?.analysis?.scores || {};

  const appliedCount = rewriteRows.filter(
    (row) => row.selected
  ).length;

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header
          style={{
            ...styles.flex,
            justifyContent: "space-between",
            marginBottom: 28,
          }}
        >
          <div>
            <p
              style={{
                color: theme.accent,
                letterSpacing: 2,
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              RESUME ANALYSER
            </p>

            <h1
              style={{
                fontSize: 36,
                margin: "8px 0",
              }}
            >
              Full Resume Generator
            </h1>

            <p style={styles.muted}>
              Edit, improve, preview, and export your resume.
            </p>
          </div>

          <div style={styles.flex}>
            <button
              style={styles.button}
              onClick={() =>
                navigate(`/resume-analysis/${resumeId}`)
              }
            >
              Back to Analysis
            </button>

            <button
              style={styles.button}
              onClick={() => navigate(`/jobs/${resumeId}`)}
            >
              Job Matches
            </button>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            style={{
              ...styles.card,
              borderColor: theme.accent,
              color: "#fca5a5",
            }}
          >
            {error}
          </div>
        )}

        <section style={styles.card}>
          <div
            style={{
              ...styles.flex,
              justifyContent: "space-between",
            }}
          >
            <div>
              <h2 style={{ margin: "0 0 8px" }}>
                Resume Overview
              </h2>

              <p style={styles.muted}>
                {analysisData?.resume?.original_filename ||
                  "Uploaded resume"}
              </p>
            </div>

            <div style={styles.flex}>
              <div>
                <strong style={{ fontSize: 25 }}>
                  {scores.overall_score ?? "â€”"}
                </strong>
                <p style={styles.muted}>Overall score</p>
              </div>

              <div>
                <strong style={{ fontSize: 25 }}>
                  {scores.ats_score ?? "â€”"}
                </strong>
                <p style={styles.muted}>ATS score</p>
              </div>

              <div>
                <strong style={{ fontSize: 25 }}>
                  {appliedCount}/{rewriteRows.length}
                </strong>
                <p style={styles.muted}>Rewrites applied</p>
              </div>
            </div>
          </div>
        </section>

        <section style={styles.card}>
          <div style={styles.flex}>
            {[
              ["editor", "Resume Editor"],
              ["rewrites", "Rewrite Suggestions"],
              ["preview", "Resume Preview"],
            ].map(([key, label]) => (
              <button
                key={key}
                style={
                  activeTab === key
                    ? styles.primary
                    : styles.button
                }
                onClick={() => setActiveTab(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {activeTab === "editor" && (
          <>
            <section style={styles.card}>
              <h2 style={{ marginTop: 0 }}>
                Personal Information
              </h2>

              <Field
                label="Full Name"
                value={resume.name}
                onChange={(value) =>
                  updateField("name", value)
                }
              />

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: 16,
                }}
              >
                <Field
                  label="Email"
                  value={resume.email}
                  onChange={(value) =>
                    updateField("email", value)
                  }
                />

                <Field
                  label="Phone"
                  value={resume.phone}
                  onChange={(value) =>
                    updateField("phone", value)
                  }
                />

                <Field
                  label="Location"
                  value={resume.location}
                  onChange={(value) =>
                    updateField("location", value)
                  }
                />

                <Field
                  label="LinkedIn URL"
                  value={resume.linkedin}
                  onChange={(value) =>
                    updateField("linkedin", value)
                  }
                />

                <Field
                  label="GitHub URL"
                  value={resume.github}
                  onChange={(value) =>
                    updateField("github", value)
                  }
                />

                <Field
                  label="Portfolio Website"
                  value={resume.website}
                  onChange={(value) =>
                    updateField("website", value)
                  }
                />
              </div>
            </section>

            {SECTION_ORDER.map((section) => (
              <section key={section} style={styles.card}>
                <h2 style={{ marginTop: 0 }}>
                  {SECTION_LABELS[section]}
                </h2>

                <Field
                  label={`Edit ${SECTION_LABELS[section]}`}
                  value={resume[section]}
                  onChange={(value) =>
                    updateField(section, value)
                  }
                  multiline
                  rows={
                    ["experience", "projects", "education"].includes(
                      section
                    )
                      ? 8
                      : 5
                  }
                />
              </section>
            ))}

            <section style={styles.card}>
              <div style={styles.flex}>
                <button
                  style={styles.primary}
                  onClick={() => setActiveTab("preview")}
                >
                  Preview Resume
                </button>

                <button
                  style={styles.button}
                  onClick={() => setActiveTab("rewrites")}
                >
                  Review Improvements
                </button>

                <button
                  style={styles.button}
                  onClick={resetResume}
                >
                  Restore Extracted Resume
                </button>
              </div>
            </section>
          </>
        )}

        {activeTab === "rewrites" && (
          <>
            <FeedbackCard
              title="Optimization Issues"
              items={
                analysisData?.optimization?.issues ||
                analysisData?.analysis?.weaknesses
              }
            />

            <FeedbackCard
              title="Optimization Recommendations"
              items={
                analysisData?.optimization?.recommendations ||
                analysisData?.analysis?.suggestions
              }
            />

            <FeedbackCard
              title="General Rewrite Recommendations"
              items={
                analysisData?.rewrite_suggestions
                  ?.general_recommendations
              }
            />

            <section style={styles.card}>
              <h2 style={{ marginTop: 0 }}>
                Suggested Statement Improvements
              </h2>

              <p style={styles.muted}>
                Review every suggestion before applying it.
                Automated wording changes may not always
                preserve your intended meaning.
              </p>

              {rewriteRows.length === 0 && (
                <p style={styles.muted}>
                  No individual rewrite suggestions were found.
                </p>
              )}

              {rewriteRows.map((row) => (
                <article
                  key={row.id}
                  style={{
                    background: theme.surface,
                    border: `1px solid ${theme.border}`,
                    borderRadius: 12,
                    padding: 20,
                    marginTop: 16,
                  }}
                >
                  <h3
                    style={{
                      textTransform: "capitalize",
                      marginTop: 0,
                    }}
                  >
                    {row.section}
                  </h3>

                  <p style={styles.muted}>Original</p>

                  <p style={{ lineHeight: 1.7 }}>
                    {row.original}
                  </p>

                  <p style={styles.muted}>
                    Suggested Rewrite
                  </p>

                  <p
                    style={{
                      color: "#86efac",
                      lineHeight: 1.7,
                    }}
                  >
                    {row.suggested}
                  </p>

                  {row.suggestions.map((suggestion, index) => (
                    <p
                      key={index}
                      style={{
                        color: "#fbbf24",
                        fontSize: 13,
                        lineHeight: 1.6,
                      }}
                    >
                      {displayItem(suggestion)}
                    </p>
                  ))}

                  <div style={styles.flex}>
                    {!row.selected ? (
                      <button
                        style={styles.primary}
                        onClick={() => applyRewrite(row)}
                      >
                        Apply Improvement
                      </button>
                    ) : (
                      <button
                        style={styles.button}
                        onClick={() => restoreRewrite(row)}
                      >
                        Restore Original
                      </button>
                    )}

                    <button
                      style={styles.button}
                      onClick={() => {
                        navigator.clipboard
                          .writeText(row.suggested)
                          .catch(() => {
                            setError(
                              "Could not copy automatically. Select the text manually."
                            );
                          });
                      }}
                    >
                      Copy Suggestion
                    </button>
                  </div>
                </article>
              ))}
            </section>
          </>
        )}

        {activeTab === "preview" && (
          <section style={styles.card}>
            <h2 style={{ marginTop: 0 }}>
              ATS-Friendly Resume Preview
            </h2>

            <p style={styles.muted}>
              This preview reflects your current edits.
              Review the details before exporting.
            </p>

            <div
              style={{
                background: "#fff",
                color: "#111827",
                borderRadius: 8,
                padding: "35px 28px",
                marginTop: 20,
                fontFamily: "Arial, sans-serif",
                overflowWrap: "anywhere",
              }}
            >
              <h1
                style={{
                  margin: 0,
                  textAlign: "center",
                  fontSize: 26,
                }}
              >
                {resume.name || "YOUR NAME"}
              </h1>

              <p
                style={{
                  textAlign: "center",
                  fontSize: 12,
                  lineHeight: 1.6,
                }}
              >
                {getContactLine(resume)}
              </p>

              {sections.map((section) => (
                <div
                  key={section.key}
                  style={{ marginTop: 22 }}
                >
                  <h2
                    style={{
                      fontSize: 15,
                      borderBottom: "1px solid #111827",
                      paddingBottom: 5,
                    }}
                  >
                    {section.title.toUpperCase()}
                  </h2>

                  <div
                    style={{
                      whiteSpace: "pre-wrap",
                      lineHeight: 1.6,
                      fontSize: 13,
                    }}
                  >
                    {section.content}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

                <section style={styles.card}>
          <h2>Save Your Resume</h2>
          <p style={styles.muted}>
            Save your edited resume to MySQL and reopen it later.
          </p>
          <button
            style={styles.primary}
            onClick={saveDraft}
          >
            Save Draft
          </button>
        </section>
<section style={styles.card}>
          <h2 style={{ marginTop: 0 }}>
            Export Optimized Resume
          </h2>

          <p style={styles.muted}>
            Export your reviewed resume with personal details,
            skills, education, experience, projects, and
            other available sections.
          </p>

          <p style={styles.muted}>
            The PDF exporter uses standard fonts and may
            simplify unsupported symbols. DOCX is preferable
            when you need to preserve or refine formatting.
          </p>

          <div style={styles.flex}>
            <button
              style={styles.primary}
              disabled={exporting}
              onClick={downloadPdf}
            >
              {exporting ? "Exporting..." : "Download PDF"}
            </button>

            <button
              style={styles.button}
              disabled={exporting}
              onClick={downloadDocx}
            >
              Download DOCX
            </button>

            <button
              style={styles.button}
              onClick={() => setActiveTab("preview")}
            >
              View Preview
            </button>
          </div>
        </section>

        <p
          style={{
            ...styles.muted,
            textAlign: "center",
            fontSize: 12,
          }}
        >
          Changes are held in this page until you leave or reload.
          Download your edited resume to keep a copy.
          Always verify qualifications, metrics, and achievements.
        </p>
      </div>
    </main>
  );
}




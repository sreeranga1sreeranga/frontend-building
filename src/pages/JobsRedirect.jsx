import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAnalysisHistory } from "../services/historyService";

export default function JobsRedirect() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function openJobs() {
      try {
        const result = await getAnalysisHistory();

        if (cancelled) return;

        const analyses = Array.isArray(result?.analyses)
          ? result.analyses
          : [];

        const validAnalyses = analyses.filter(
          (item) => item.resume_id != null
        );

        if (validAnalyses.length === 0) {
          setError("No analysed resumes found. Upload and analyse a resume first.");
          return;
        }

        const latest = [...validAnalyses].sort(
          (a, b) =>
            Number(b.analysis_id ?? b.resume_id) -
            Number(a.analysis_id ?? a.resume_id)
        )[0];

        navigate(`/jobs/${latest.resume_id}`, { replace: true });
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Unable to load your resumes.");
        }
      }
    }

    openJobs();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div style={{
      minHeight: "60vh",
      padding: "48px",
      background: "#f8faff",
      color: "#172554"
    }}>
      <h2>{error ? "Unable to open Jobs" : "Loading job recommendations..."}</h2>
      {error && (
        <>
          <p>{error}</p>
          <button
            onClick={() => navigate("/history")}
            style={{
              background: "#4f46e5",
              color: "#ffffff",
              border: "none",
              padding: "12px 20px",
              borderRadius: "9px",
              cursor: "pointer"
            }}
          >
            View Resume History
          </button>
        </>
      )}
    </div>
  );
}

import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import API_BASE_URL from "../services/api";

export default function UploadResume() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [uploadedResume, setUploadedResume] = useState(null);

  const MAX_FILE_SIZE = 5 * 1024 * 1024;
  const ALLOWED_EXTENSIONS = ["pdf", "docx"];

  const formatFileSize = (bytes) => {
    if (!bytes) return "0 KB";

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const validateFile = (file) => {
    if (!file) {
      return "Please select a resume.";
    }

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return "Only PDF and DOCX files are supported.";
    }

    if (file.size > MAX_FILE_SIZE) {
      return "Resume must be smaller than 5 MB.";
    }

    if (file.size === 0) {
      return "The selected file is empty.";
    }

    return "";
  };

  const chooseFile = (file) => {
    setError("");
    setSuccess("");
    setUploadedResume(null);

    const validationError = validateFile(file);

    if (validationError) {
      setSelectedFile(null);
      setError(validationError);
      return;
    }

    setSelectedFile(file);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (file) {
      chooseFile(file);
    }

    event.target.value = "";
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);

    const file = event.dataTransfer.files?.[0];

    if (file) {
      chooseFile(file);
    }
  };

  const removeFile = () => {
    if (uploading) return;

    setSelectedFile(null);
    setUploadedResume(null);
    setSuccess("");
    setError("");
  };

  const handleUpload = async () => {
    if (!selectedFile || uploading) return;

    const validationError = validateFile(selectedFile);

    if (validationError) {
      setError(validationError);
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("access_token");

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(`${API_BASE_URL}/resumes/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      let data;

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Your session has expired. Please sign in again.");
        }

        throw new Error(
          data.detail || "Resume upload failed. Please try again."
        );
      }

      setUploadedResume(data.resume);
      setSuccess(
        data.message || "Resume uploaded and processed successfully."
      );
    } catch (err) {
      setError(err.message || "Unable to upload resume.");
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyse = () => {
    if (!uploadedResume?.resume_id) return;

    navigate(`/resume-analysis/${uploadedResume.resume_id}`);
  };

  return (
    <div className="upload-resume-page">
      <div className="upload-page-glow" />

      <div className="upload-page-content">
        <div className="upload-page-header">
          <div>
            <p className="upload-eyebrow">RESUME INTELLIGENCE</p>

            <h1>Upload your resume</h1>

            <p className="upload-page-subtitle">
              Add your latest resume and turn it into clear, actionable
              career insights.
            </p>
          </div>

          <button
            type="button"
            className="upload-back-button"
            onClick={() => navigate("/dashboard")}
          >
            <span>←</span>
            Dashboard
          </button>
        </div>

        <div className="upload-layout">
          <section className="upload-main-card">
            <div className="upload-card-heading">
              <div className="upload-heading-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M12 16V4" />
                  <path d="m7 9 5-5 5 5" />
                  <path d="M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4" />
                </svg>
              </div>

              <div>
                <h2>Choose your resume</h2>
                <p>PDF or DOCX · Maximum file size 5 MB</p>
              </div>
            </div>

            {!uploadedResume ? (
              <>
                <div
                  className={`resume-drop-zone ${
                    dragging ? "dragging" : ""
                  } ${selectedFile ? "has-file" : ""}`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => {
                    if (!uploading) {
                      fileInputRef.current?.click();
                    }
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx"
                    onChange={handleFileChange}
                    hidden
                  />

                  {!selectedFile ? (
                    <div className="drop-zone-empty">
                      <div className="drop-icon">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        >
                          <path d="M12 16V4" />
                          <path d="m7 9 5-5 5 5" />
                          <path d="M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4" />
                        </svg>
                      </div>

                      <h3>Drop your resume here</h3>

                      <p>
                        Drag and drop your file, or{" "}
                        <span>browse from your computer</span>
                      </p>

                      <div className="upload-formats">
                        <span>PDF</span>
                        <span>DOCX</span>
                        <span>MAX 5 MB</span>
                      </div>
                    </div>
                  ) : (
                    <div className="selected-resume">
                      <div className="selected-file-icon">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        >
                          <path d="M6 2h8l4 4v16H6z" />
                          <path d="M14 2v5h5" />
                          <path d="M9 13h6" />
                          <path d="M9 17h6" />
                        </svg>
                      </div>

                      <div className="selected-file-info">
                        <span className="selected-label">READY TO UPLOAD</span>

                        <h3>{selectedFile.name}</h3>

                        <p>
                          {formatFileSize(selectedFile.size)} ·{" "}
                          {selectedFile.name
                            .split(".")
                            .pop()
                            ?.toUpperCase()}
                        </p>
                      </div>

                      <button
                        type="button"
                        className="remove-selected-file"
                        onClick={(event) => {
                          event.stopPropagation();
                          removeFile();
                        }}
                        disabled={uploading}
                        aria-label="Remove selected resume"
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="upload-message upload-error-message">
                    <div className="message-symbol">!</div>

                    <div>
                      <strong>Upload failed</strong>
                      <p>{error}</p>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  className="resume-upload-button"
                  onClick={handleUpload}
                  disabled={!selectedFile || uploading}
                >
                  {uploading ? (
                    <>
                      <span className="upload-spinner" />
                      Processing resume...
                    </>
                  ) : (
                    <>
                      <span className="button-plus">↑</span>
                      Upload resume
                    </>
                  )}
                </button>

                {uploading && (
                  <div className="processing-note">
                    <span className="processing-dot" />

                    <p>
                      Extracting resume content. Keep this page open for a
                      moment.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="upload-success-state">
                <div className="success-check">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                </div>

                <p className="success-label">UPLOAD COMPLETE</p>

                <h2>Your resume is ready.</h2>

                <p className="success-description">
                  We successfully uploaded your resume and extracted its
                  readable content.
                </p>

                <div className="uploaded-file-card">
                  <div className="uploaded-document-icon">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    >
                      <path d="M6 2h8l4 4v16H6z" />
                      <path d="M14 2v5h5" />
                      <path d="M9 13h6" />
                      <path d="M9 17h6" />
                    </svg>
                  </div>

                  <div>
                    <h3>{uploadedResume.original_filename}</h3>

                    <p>
                      {uploadedResume.file_type} ·{" "}
                      {formatFileSize(uploadedResume.file_size)}
                    </p>
                  </div>

                  <span className="processed-badge">
                    {uploadedResume.upload_status}
                  </span>
                </div>

                {success && (
                  <div className="upload-success-message">{success}</div>
                )}

                <div className="success-actions">
                  <button
                    type="button"
                    className="analyse-resume-button"
                    onClick={handleAnalyse}
                  >
                    Analyse resume
                    <span>→</span>
                  </button>

                  <button
                    type="button"
                    className="upload-another-button"
                    onClick={() => {
                      setSelectedFile(null);
                      setUploadedResume(null);
                      setSuccess("");
                      setError("");
                    }}
                  >
                    Upload another
                  </button>
                </div>
              </div>
            )}
          </section>

          <aside className="upload-side-card">
            <p className="side-card-label">WHAT HAPPENS NEXT</p>

            <h2>From resume to insight.</h2>

            <div className="upload-process-list">
              <div className="process-item">
                <div className="process-number">01</div>

                <div>
                  <h3>Secure upload</h3>
                  <p>Your PDF or DOCX resume is added to your workspace.</p>
                </div>
              </div>

              <div className="process-line" />

              <div className="process-item">
                <div className="process-number">02</div>

                <div>
                  <h3>Content extraction</h3>
                  <p>
                    Resume text is extracted so it can be processed by the
                    analyser.
                  </p>
                </div>
              </div>

              <div className="process-line" />

              <div className="process-item">
                <div className="process-number">03</div>

                <div>
                  <h3>Resume analysis</h3>
                  <p>
                    Run your analysis to inspect ATS readiness, skills and
                    improvement opportunities.
                  </p>
                </div>
              </div>
            </div>

            <div className="upload-security-note">
              <div className="security-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                >
                  <path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </div>

              <div>
                <strong>Private workspace</strong>
                <p>
                  Uploaded resumes are linked to your authenticated account.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
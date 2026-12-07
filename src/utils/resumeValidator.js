const IMAGE_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "bmp",
  "svg",
  "heic",
  "heif",
  "avif",
  "ico",
  "tif",
  "tiff",
]);

const ALLOWED_RESUME_EXTENSIONS = new Set(["pdf", "doc", "docx", "txt", "rtf"]);

const SECTION_GROUPS = [
  {
    name: "Experience",
    patterns: [
      /\bexperience\b/i,
      /\bwork\s*history\b/i,
      /\bemployment\b/i,
      /\binternship(s)?\b/i,
      /\bcareer\s*(summary|objective|history)\b/i,
      /\bprofessional\s*(summary|experience|background)\b/i,
    ],
  },
  {
    name: "Education",
    patterns: [
      /\beducation\b/i,
      /\buniversity\b/i,
      /\bcollege\b/i,
      /\bbachelor\b/i,
      /\bmaster\b/i,
      /\bb\.?\s*tech\b/i,
      /\bm\.?\s*tech\b/i,
      /\bb\.?\s*e\.?\b/i,
      /\bb\.?\s*sc\b/i,
      /\bdegree\b/i,
      /\bcgpa\b|\bgpa\b/i,
      /\bacademic\b/i,
    ],
  },
  {
    name: "Skills / Projects",
    patterns: [
      /\bskills\b/i,
      /\btechnical\s*skills\b/i,
      /\btechnologies\b/i,
      /\bprojects\b/i,
      /\bcertifications?\b/i,
      /\bcore\s*competencies\b/i,
      /\btech\s*stack\b/i,
      /\bachievements?\b/i,
    ],
  },
];

const INVOICE_SIGNALS = [
  /\binvoice\b/i,
  /\btax\s*invoice\b/i,
  /\bbill\s*to\b/i,
  /\bsubtotal\b/i,
  /\bamount\s*due\b/i,
  /\bpayment\s*receipt\b/i,
  /\bgstin\b/i,
  /\bunit\s*price\b/i,
];

const KNOWN_SKILLS = [
  "Python",
  "JavaScript",
  "TypeScript",
  "React",
  "Node.js",
  "SQL",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Docker",
  "Kubernetes",
  "AWS",
  "GCP",
  "Azure",
  "Git",
  "REST APIs",
  "GraphQL",
  "Java",
  "Spring Boot",
  "Go",
  "C++",
  "PyTorch",
  "TensorFlow",
  "FastAPI",
  "Django",
  "CI/CD",
  "Terraform",
  "Linux",
  "System Design",
  "HTML",
  "CSS",
  "Tailwind",
];

function getExtension(fileName = "") {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() : "";
}

function readAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsText(file);
  });
}

function readAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read binary file."));
    reader.readAsArrayBuffer(file);
  });
}

async function decompressBytes(bytes, format) {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const ds = new DecompressionStream(format);
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    const ab = await new Response(stream).arrayBuffer();
    return new TextDecoder("utf-8", { fatal: false }).decode(ab);
  } catch {
    return null;
  }
}

function extractPrintableText(bytes) {
  const latin = new TextDecoder("latin1").decode(bytes);
  const chunks = latin.match(/[A-Za-z0-9@._+:/(),\-\s]{4,}/g) || [];
  return chunks.join(" ").replace(/\s+/g, " ").trim();
}

async function extractPdfText(buffer) {
  const bytes = new Uint8Array(buffer);
  const raw = new TextDecoder("latin1").decode(bytes);
  const pieces = [];

  // Extract literal PDF text runs: (...) Tj / TJ
  const literalMatches = raw.match(/\(([^()\\]{2,240}|\\.)+\)\s*(?:Tj|'|")/g) || [];
  for (const m of literalMatches) {
    const cleaned = m
      .replace(/\)\s*(?:Tj|'|")$/, "")
      .replace(/^\(/, "")
      .replace(/\\([()\\])/g, "$1")
      .replace(/\\n/g, " ");
    if (/[A-Za-z]{2,}/.test(cleaned)) pieces.push(cleaned);
  }

  // Attempt inflating FlateDecode streams when browser supports DecompressionStream
  let cursor = 0;
  let streamCount = 0;
  while (cursor < raw.length && streamCount < 25) {
    const startIdx = raw.indexOf("stream", cursor);
    if (startIdx === -1) break;
    let dataStart = startIdx + 6;
    if (raw[dataStart] === "\r" && raw[dataStart + 1] === "\n") dataStart += 2;
    else if (raw[dataStart] === "\n" || raw[dataStart] === "\r") dataStart += 1;

    const endIdx = raw.indexOf("endstream", dataStart);
    if (endIdx === -1) break;

    streamCount += 1;
    const slice = bytes.slice(dataStart, endIdx);
    const headerSlice = raw.slice(Math.max(0, startIdx - 180), startIdx);
    if (/FlateDecode/i.test(headerSlice) && slice.length > 8 && slice.length < 2_000_000) {
      const inflated =
        (await decompressBytes(slice, "deflate")) ||
        (await decompressBytes(slice, "deflate-raw"));
      if (inflated) {
        const innerLiterals = inflated.match(/\(([^()]{2,200})\)/g) || [];
        for (const lit of innerLiterals) {
          const text = lit.slice(1, -1).replace(/\\([()\\])/g, "$1");
          if (/[A-Za-z]{2,}/.test(text)) pieces.push(text);
        }
        if (innerLiterals.length === 0) {
          const readable = inflated.match(/[A-Za-z0-9@._+:/,-]{3,}/g) || [];
          pieces.push(readable.join(" "));
        }
      }
    }
    cursor = endIdx + 9;
  }

  const combined = pieces.join(" ").replace(/\s+/g, " ").trim();
  if (combined.split(/\s+/).length >= 30) return combined;
  return extractPrintableText(bytes);
}

async function extractDocxText(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let offset = 0;

  // Walk ZIP local file headers (0x04034b50) to read word/document.xml
  while (offset + 30 <= bytes.length) {
    if (view.getUint32(offset, true) !== 0x04034b50) break;
    const compression = view.getUint16(offset + 8, true);
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const fileName = new TextDecoder("utf-8").decode(bytes.slice(nameStart, nameStart + nameLen));

    if (fileName === "word/document.xml" && compSize > 0 && dataStart + compSize <= bytes.length) {
      const entryBytes = bytes.slice(dataStart, dataStart + compSize);
      let xmlText = null;
      if (compression === 0) {
        xmlText = new TextDecoder("utf-8").decode(entryBytes);
      } else if (compression === 8) {
        xmlText = await decompressBytes(entryBytes, "deflate-raw");
      }
      if (xmlText) {
        return xmlText
          .replace(/<w:p[^>]*>/g, "\n")
          .replace(/<[^>]+>/g, " ")
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/\s+/g, " ")
          .trim();
      }
    }

    if (compSize === 0) break;
    offset = dataStart + compSize;
  }

  return extractPrintableText(bytes);
}

function stripRtf(text) {
  return text
    .replace(/\\par[d]?/g, " ")
    .replace(/\{\*?\\[^}]+\}/g, " ")
    .replace(/\\[a-z]+-?\d*\s?/gi, " ")
    .replace(/[{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractResumeSkills(text) {
  const lower = text.toLowerCase();
  return KNOWN_SKILLS.filter((skill) => {
    const needle = skill.toLowerCase();
    if (needle === "c++") return lower.includes("c++");
    if (needle === "rest apis") return /rest\s*api/i.test(text);
    if (needle === "ci/cd") return /ci\s*\/\s*cd|github actions|jenkins/i.test(text);
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(text);
  });
}

export async function validateResumeFile(file) {
  if (!file) {
    return { valid: false, error: "Choose a resume file first to run a role scan." };
  }

  const ext = getExtension(file.name);
  const mime = (file.type || "").toLowerCase();

  if (mime.startsWith("image/") || IMAGE_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error:
        "Invalid file type: Images (JPG/PNG) are not accepted. Please upload a formatted resume (PDF, DOCX, or TXT).",
    };
  }

  if (!ALLOWED_RESUME_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `Unsupported file format (.${ext || "unknown"}). Please upload a formatted resume (PDF, DOCX, or TXT).`,
    };
  }

  if (file.size < 120) {
    return {
      valid: false,
      error:
        "Rejected: This file is empty or too short to be a formatted resume. Please upload a valid resume.",
    };
  }

  let extractedText = "";
  try {
    if (ext === "txt") {
      extractedText = await readAsText(file);
    } else if (ext === "rtf") {
      extractedText = stripRtf(await readAsText(file));
    } else if (ext === "docx") {
      extractedText = await extractDocxText(await readAsArrayBuffer(file));
    } else if (ext === "pdf") {
      extractedText = await extractPdfText(await readAsArrayBuffer(file));
    } else {
      extractedText = extractPrintableText(new Uint8Array(await readAsArrayBuffer(file)));
    }
  } catch {
    return {
      valid: false,
      error: "Unable to read the uploaded file. Please upload an uncorrupted PDF, DOCX, or TXT resume.",
    };
  }

  const normalized = extractedText.replace(/\s+/g, " ").trim();
  const words = normalized.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));

  const matchedSections = SECTION_GROUPS.filter((group) =>
    group.patterns.some((rx) => rx.test(normalized))
  ).map((g) => g.name);

  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(normalized);
  const hasPhone = /(?:\+?\d{1,3}[\s-]?)?\(?\d{3,5}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,5}/.test(normalized);
  const hasProfileLink = /(?:linkedin\.com|github\.com)/i.test(normalized);
  const hasContactSignal = hasEmail || hasPhone || hasProfileLink;

  const invoiceHits = INVOICE_SIGNALS.filter((rx) => rx.test(normalized)).length;
  if (invoiceHits >= 2 && matchedSections.length < 2) {
    return {
      valid: false,
      error:
        "Rejected: This file appears to be an invoice or receipt rather than a formatted resume. Please upload a valid resume.",
    };
  }

  if (words.length < 80) {
    return {
      valid: false,
      error:
        "Rejected: This file is blank or contains too little text (< 80 words) to be a valid resume. Please upload a properly formatted resume (PDF, DOCX, or TXT).",
    };
  }

  if (matchedSections.length < 2 || (!hasContactSignal && matchedSections.length < 3)) {
    return {
      valid: false,
      error:
        "Rejected: This file does not appear to be a properly formatted resume (missing standard sections such as Education, Experience, or Skills). Please upload a valid resume.",
    };
  }

  return {
    valid: true,
    error: "",
    extractedText: normalized,
    wordCount: words.length,
    matchedSections,
    detectedSkills: extractResumeSkills(normalized),
  };
}

const KEYS = {
  OPENINGS: "ra_platform_openings_v1",
  APPLICATIONS: "ra_platform_applications_v1",
  QUERIES: "ra_platform_queries_v1",
  USERS: "ra_platform_users_v1",
  OUTREACH: "ra_platform_outreach_v1",
  ALERT_LOGS: "ra_platform_alert_logs_v1",
};

export const BASE_JOB_LISTINGS = [
  {
    id: "job-razorpay-sde",
    company: "Razorpay",
    role: "Software Development Engineer (Full-Stack / Backend)",
    category: "Software Engineering",
    packageRange: "₹12L – ₹18L LPA",
    location: "Bengaluru · Hybrid",
    source: "Company Hiring Feed",
    skills: ["Python", "Go", "PostgreSQL", "REST APIs", "Docker"],
    applyUrl: "https://razorpay.com/jobs/",
    message: "New vacancy alert: Razorpay is hiring backend & payments platform engineers.",
  },
  {
    id: "job-zoho-app",
    company: "Zoho",
    role: "Product & Application Engineer",
    category: "Software Engineering",
    packageRange: "₹7.5L – ₹12L LPA",
    location: "Chennai · On-site",
    source: "Company Hiring Feed",
    skills: ["Java", "Python", "SQL", "Data Structures", "Git"],
    applyUrl: "https://www.zoho.com/careers/",
    message: "Active opening available for candidates with strong core programming and SQL fundamentals.",
  },
  {
    id: "job-freshworks-fe",
    company: "Freshworks",
    role: "Frontend Engineer (React / TypeScript)",
    category: "Frontend",
    packageRange: "₹10L – ₹16L LPA",
    location: "Chennai / Bengaluru · Hybrid",
    source: "LinkedIn Verified",
    skills: ["React", "TypeScript", "CSS", "Vite", "REST APIs"],
    applyUrl: "https://www.freshworks.com/company/careers/",
    message: "Freshworks UI platform team is expanding React + TypeScript engineering seats.",
  },
  {
    id: "job-swiggy-data",
    company: "Swiggy",
    role: "Data & ML Engineer (Marketplace Pricing)",
    category: "Data & ML",
    packageRange: "₹15L – ₹22L LPA",
    location: "Bengaluru · Hybrid",
    source: "LinkedIn Verified",
    skills: ["Python", "PyTorch", "SQL", "Spark", "Airflow"],
    applyUrl: "https://careers.swiggy.com/",
    message: "Marketplace ML team hiring engineers to scale real-time ETA and pricing models.",
  },
  {
    id: "job-postman-fs",
    company: "Postman",
    role: "Full-Stack Software Engineer",
    category: "Software Engineering",
    packageRange: "₹16L – ₹24L LPA",
    location: "Bengaluru · Remote-friendly",
    source: "Company Hiring Feed",
    skills: ["Node.js", "React", "TypeScript", "GraphQL", "Docker"],
    applyUrl: "https://www.postman.com/company/careers/",
    message: "Build collaborative API workspace tooling with distributed sync.",
  },
  {
    id: "job-cred-cloud",
    company: "CRED",
    role: "Cloud & DevOps Reliability Engineer",
    category: "Cloud & DevOps",
    packageRange: "₹18L – ₹26L LPA",
    location: "Bengaluru · On-site",
    source: "LinkedIn Verified",
    skills: ["AWS", "Kubernetes", "Terraform", "CI/CD", "Linux"],
    applyUrl: "https://careers.cred.club/",
    message: "High-throughput fintech infrastructure role focused on zero-downtime Kubernetes clusters.",
  },
  {
    id: "job-flipkart-fe",
    company: "Flipkart",
    role: "UI Engineer II (React / Performance)",
    category: "Frontend",
    packageRange: "₹14L – ₹21L LPA",
    location: "Bengaluru · Hybrid",
    source: "Company Hiring Feed",
    skills: ["React", "JavaScript", "Performance", "Redux", "Webpack"],
    applyUrl: "https://www.flipkartcareers.com/",
    message: "Storefront web performance team hiring UI engineers for mobile-first commerce.",
  },
  {
    id: "job-groww-be",
    company: "Groww",
    role: "Backend Engineer (Java / Spring / Kafka)",
    category: "Software Engineering",
    packageRange: "₹13L – ₹20L LPA",
    location: "Bengaluru · Hybrid",
    source: "LinkedIn Verified",
    skills: ["Java", "Spring Boot", "Kafka", "MySQL", "Microservices"],
    applyUrl: "https://groww.in/careers",
    message: "Wealth-tech core systems team seeking backend engineers for order execution pipelines.",
  },
  {
    id: "job-sarvam-ml",
    company: "Sarvam AI",
    role: "Applied ML & NLP Engineer",
    category: "Data & ML",
    packageRange: "₹18L – ₹28L LPA",
    location: "Bengaluru / Remote (India)",
    source: "Company Hiring Feed",
    skills: ["Python", "LLMs", "PyTorch", "FastAPI", "Vector DB"],
    applyUrl: "https://www.sarvam.ai/careers",
    message: "Build multilingual voice and LLM inference pipelines.",
  },
  {
    id: "job-atlassian-cloud",
    company: "Atlassian",
    role: "Site Reliability & Cloud Platform Engineer",
    category: "Cloud & DevOps",
    packageRange: "₹20L – ₹30L LPA",
    location: "Remote (India)",
    source: "LinkedIn Verified",
    skills: ["AWS", "Kubernetes", "Go", "Terraform", "Observability"],
    applyUrl: "https://www.atlassian.com/company/careers",
    message: "Global cloud reliability team open for remote India engineering hires.",
  },
];

const DEFAULT_UPCOMING_OPENINGS = [
  {
    id: "adm-open-1",
    company: "Zerodha",
    role: "Systems & Backend Engineer (Upcoming Drive)",
    category: "Software Engineering",
    packageRange: "₹14L – ₹22L LPA",
    location: "Bengaluru · Hybrid",
    source: "Admin Upcoming Opening",
    skills: ["Go", "Python", "PostgreSQL", "Linux", "Redis"],
    applyUrl: "https://zerodha.com/careers/",
    status: "Open",
    publishedAt: "2026-12-06",
  },
  {
    id: "adm-open-2",
    company: "BrowserStack",
    role: "Frontend Platform Engineer (React)",
    category: "Frontend",
    packageRange: "₹13L – ₹19L LPA",
    location: "Mumbai / Remote (India)",
    source: "Admin Upcoming Opening",
    skills: ["React", "TypeScript", "Node.js", "CI/CD"],
    applyUrl: "https://www.browserstack.com/careers",
    status: "Open",
    publishedAt: "2026-12-07",
  },
];

const DEFAULT_APPLICATIONS = [
  {
    id: "app-seed-1",
    candidateName: "Ananya Verma",
    candidateEmail: "ananya.verma@example.com",
    jobId: "job-razorpay-sde",
    company: "Razorpay",
    role: "Software Development Engineer (Full-Stack / Backend)",
    packageRange: "₹12L – ₹18L LPA",
    appliedAt: "2026-12-07 11:20",
    status: "Shortlisted",
  },
  {
    id: "app-seed-2",
    candidateName: "Karthik Nair",
    candidateEmail: "karthik.n@example.com",
    jobId: "job-swiggy-data",
    company: "Swiggy",
    role: "Data & ML Engineer (Marketplace Pricing)",
    packageRange: "₹15L – ₹22L LPA",
    appliedAt: "2026-12-07 13:45",
    status: "Submitted",
  },
  {
    id: "app-seed-3",
    candidateName: "Meera Iyer",
    candidateEmail: "meera.iyer@example.com",
    jobId: "job-freshworks-fe",
    company: "Freshworks",
    role: "Frontend Engineer (React / TypeScript)",
    packageRange: "₹10L – ₹16L LPA",
    appliedAt: "2026-12-07 15:10",
    status: "Forwarded",
  },
];

const DEFAULT_USERS = [
  {
    id: "usr-1",
    name: "Sreeranga V",
    email: "user.check@resumeanalyser.local",
    domain: "Software Engineering",
    status: "Active",
    online: true,
    scans: 9,
    lastActive: "Just now",
  },
  {
    id: "usr-2",
    name: "Ananya Verma",
    email: "ananya.verma@example.com",
    domain: "Software Engineering",
    status: "Active",
    online: true,
    scans: 14,
    lastActive: "4m ago",
  },
  {
    id: "usr-3",
    name: "Karthik Nair",
    email: "karthik.n@example.com",
    domain: "Data/ML",
    status: "Active",
    online: true,
    scans: 7,
    lastActive: "11m ago",
  },
  {
    id: "usr-4",
    name: "Meera Iyer",
    email: "meera.iyer@example.com",
    domain: "Frontend",
    status: "Active",
    online: false,
    scans: 12,
    lastActive: "1h ago",
  },
  {
    id: "usr-5",
    name: "Rohan Deshmukh",
    email: "rohan.d@example.com",
    domain: "Cloud/DevOps",
    status: "Active",
    online: true,
    scans: 5,
    lastActive: "18m ago",
  },
  {
    id: "usr-6",
    name: "Divya Menon",
    email: "divya.menon@example.com",
    domain: "Product",
    status: "Suspended",
    online: false,
    scans: 3,
    lastActive: "2d ago",
  },
];

const DEFAULT_OUTREACH = [
  {
    id: "co-1",
    company: "Razorpay Talent Ops",
    contactEmail: "talent-ops@razorpay.com",
    inquiryType: "Vacancy Verification",
    message: "Requesting verified hiring feed badge for Q1 Backend & Platform SDE roles (18 seats).",
    receivedAt: "2026-12-07 10:15",
    status: "Pending Verification",
    unread: true,
  },
  {
    id: "co-2",
    company: "Zoho Campus & Lateral",
    contactEmail: "careers-partner@zohocorp.com",
    inquiryType: "Partnership Merger",
    message: "Interested in syncing Chennai application engineering openings directly with Resume Analyser.",
    receivedAt: "2026-12-07 12:30",
    status: "Partner Approved",
    unread: false,
  },
  {
    id: "co-3",
    company: "Sarvam AI Hiring",
    contactEmail: "people@sarvam.ai",
    inquiryType: "Candidate Batch Alert",
    message: "Looking for shortlisted NLP & PyTorch candidates scoring 80%+ on Data & ML scans.",
    receivedAt: "2026-12-07 16:05",
    status: "Pending Verification",
    unread: true,
  },
];

const DEFAULT_QUERIES = [
  {
    id: "qry-1",
    userName: "Ananya Verma",
    userEmail: "ananya.verma@example.com",
    subject: "ATS score weightage for open-source projects",
    message: "Does the role scan factor GitHub project links when evaluating Backend Engineering resumes?",
    createdAt: "2026-12-07 14:12",
    status: "Open",
    reply: "",
  },
  {
    id: "qry-2",
    userName: "Karthik Nair",
    userEmail: "karthik.n@example.com",
    subject: "Upcoming Swiggy ML interview batch",
    message: "I applied to Swiggy Data & ML Engineer via the dashboard. When are shortlists forwarded?",
    createdAt: "2026-12-07 15:40",
    status: "Replied",
    reply: "Shortlists are batched every Friday at 5 PM IST and sent to verified hiring partners.",
  },
];

const DEFAULT_ALERT_LOGS = [
  {
    id: "log-1",
    company: "Zoho Campus & Lateral",
    recipientEmail: "careers-partner@zohocorp.com",
    alertType: "Partnership Merger",
    subject: "Partner API Feed Activated — Zoho Openings",
    sentAt: "2026-12-07 13:05",
  },
];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getUpcomingOpenings() {
  return readJson(KEYS.OPENINGS, DEFAULT_UPCOMING_OPENINGS);
}

export function saveUpcomingOpenings(openings) {
  writeJson(KEYS.OPENINGS, openings);
}

export function getCombinedVacancies() {
  const adminOpenings = getUpcomingOpenings().filter((o) => o.status !== "Closed");
  return [...adminOpenings, ...BASE_JOB_LISTINGS];
}

export function getApplications() {
  return readJson(KEYS.APPLICATIONS, DEFAULT_APPLICATIONS);
}

export function saveApplications(apps) {
  writeJson(KEYS.APPLICATIONS, apps);
}

export function recordApplication({ candidateName, candidateEmail, job }) {
  const existing = getApplications();
  const already = existing.find(
    (a) =>
      a.jobId === job.id &&
      (a.candidateEmail || "").toLowerCase() === (candidateEmail || "").toLowerCase()
  );
  if (already) return existing;

  const entry = {
    id: `app-${Date.now()}`,
    candidateName: candidateName || "Registered Candidate",
    candidateEmail: candidateEmail || "candidate@resumeanalyser.local",
    jobId: job.id,
    company: job.company,
    role: job.role,
    packageRange: job.packageRange,
    appliedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    status: "Submitted",
  };
  const next = [entry, ...existing];
  saveApplications(next);
  return next;
}

export function getUserQueries() {
  return readJson(KEYS.QUERIES, DEFAULT_QUERIES);
}

export function saveUserQueries(queries) {
  writeJson(KEYS.QUERIES, queries);
}

export function submitUserQuery({ userName, userEmail, subject, message }) {
  const existing = getUserQueries();
  const entry = {
    id: `qry-${Date.now()}`,
    userName: userName || "Candidate User",
    userEmail: userEmail || "user@resumeanalyser.local",
    subject: subject.trim(),
    message: message.trim(),
    createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    status: "Open",
    reply: "",
  };
  const next = [entry, ...existing];
  saveUserQueries(next);
  return next;
}

export function getAdminUsers() {
  return readJson(KEYS.USERS, DEFAULT_USERS);
}

export function saveAdminUsers(users) {
  writeJson(KEYS.USERS, users);
}

export function getCompanyOutreach() {
  return readJson(KEYS.OUTREACH, DEFAULT_OUTREACH);
}

export function saveCompanyOutreach(list) {
  writeJson(KEYS.OUTREACH, list);
}

export function getAlertLogs() {
  return readJson(KEYS.ALERT_LOGS, DEFAULT_ALERT_LOGS);
}

export function saveAlertLogs(logs) {
  writeJson(KEYS.ALERT_LOGS, logs);
}

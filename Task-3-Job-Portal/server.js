const express = require("express");
const session = require("express-session");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA = path.join(ROOT, "data");
const UPLOADS = path.join(ROOT, "uploads");
for (const dir of [DATA, UPLOADS]) fs.mkdirSync(dir, { recursive: true });

const files = {
  users: path.join(DATA, "users.json"),
  jobs: path.join(DATA, "jobs.json"),
  applications: path.join(DATA, "applications.json")
};

function read(name) {
  try { return JSON.parse(fs.readFileSync(files[name], "utf8")); }
  catch { return []; }
}
function write(name, value) {
  fs.writeFileSync(files[name], JSON.stringify(value, null, 2));
}
function clean(value) { return String(value ?? "").trim(); }
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, company: user.company || "" };
}
function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ message: "Please sign in to continue." });
  const user = read("users").find(u => u.id === req.session.userId);
  if (!user) return res.status(401).json({ message: "Session expired. Please sign in again." });
  req.user = user;
  next();
}
function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) return res.status(403).json({ message: `Only ${role}s can perform this action.` });
    next();
  };
}
function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}
function verifyPassword(password, salt, expected) {
  const actual = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(expected, "hex");
  return actual.length === target.length && crypto.timingSafeEqual(actual, target);
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${req.session.userId || "guest"}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowed = [".pdf", ".doc", ".docx"];
    if (!allowed.includes(ext)) return cb(new Error("Upload a PDF, DOC or DOCX resume (maximum 5 MB)."));
    cb(null, true);
  }
});

app.use(express.json({ limit: "1mb" }));
app.use(session({
  name: "codsoft.sid",
  secret: process.env.SESSION_SECRET || "replace-this-demo-secret-before-deployment",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(ROOT, "public")));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.post("/api/register", (req, res) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const password = String(req.body.password || "");
  const role = clean(req.body.role);
  const company = clean(req.body.company);
  if (!name || !email || password.length < 8 || !["candidate", "recruiter"].includes(role)) {
    return res.status(400).json({ message: "Enter your name, valid email, password (at least 8 characters), and account type." });
  }
  if (role === "recruiter" && !company) return res.status(400).json({ message: "Enter your company name." });
  const users = read("users");
  if (users.some(u => u.email === email)) return res.status(409).json({ message: "An account with this email already exists." });
  const credentials = hashPassword(password);
  const user = { id: crypto.randomUUID(), name, email, role, company: role === "recruiter" ? company : "", ...credentials, createdAt: new Date().toISOString() };
  users.push(user);
  write("users", users);
  req.session.userId = user.id;
  res.status(201).json({ user: publicUser(user) });
});

app.post("/api/login", (req, res) => {
  const email = clean(req.body.email).toLowerCase();
  const password = String(req.body.password || "");
  const user = read("users").find(u => u.email === email);
  if (!user || !verifyPassword(password, user.salt, user.hash)) return res.status(401).json({ message: "Email or password is incorrect." });
  req.session.userId = user.id;
  res.json({ user: publicUser(user) });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ message: "Signed out." }));
});

app.get("/api/me", (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  const user = read("users").find(u => u.id === req.session.userId);
  res.json({ user: user ? publicUser(user) : null });
});

app.get("/api/jobs", (req, res) => {
  const q = clean(req.query.q).toLowerCase();
  const location = clean(req.query.location).toLowerCase();
  const type = clean(req.query.type);
  const jobs = read("jobs").filter(job => job.status === "Open" &&
    (!q || `${job.title} ${job.company} ${job.description} ${job.skills.join(" ")}`.toLowerCase().includes(q)) &&
    (!location || job.location.toLowerCase().includes(location)) &&
    (!type || job.type === type)
  ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(jobs);
});

app.get("/api/jobs/:id", (req, res) => {
  const job = read("jobs").find(j => j.id === req.params.id);
  if (!job) return res.status(404).json({ message: "Job not found." });
  res.json(job);
});

app.post("/api/jobs", requireAuth, requireRole("recruiter"), (req, res) => {
  const title = clean(req.body.title);
  const location = clean(req.body.location);
  const type = clean(req.body.type);
  const description = clean(req.body.description);
  const skills = Array.isArray(req.body.skills) ? req.body.skills.map(clean).filter(Boolean).slice(0, 12) : clean(req.body.skills).split(",").map(clean).filter(Boolean).slice(0, 12);
  const salary = clean(req.body.salary);
  if (!title || !location || !type || !description || !skills.length) return res.status(400).json({ message: "Complete all required job fields and add at least one skill." });
  const job = {
    id: crypto.randomUUID(), title, location, type, description, skills, salary,
    company: req.user.company, recruiterId: req.user.id, status: "Open", createdAt: new Date().toISOString()
  };
  const jobs = read("jobs");
  jobs.unshift(job);
  write("jobs", jobs);
  res.status(201).json(job);
});

app.get("/api/recruiter/jobs", requireAuth, requireRole("recruiter"), (req, res) => {
  const jobs = read("jobs").filter(j => j.recruiterId === req.user.id);
  const applications = read("applications");
  res.json(jobs.map(job => ({ ...job, applicationCount: applications.filter(a => a.jobId === job.id).length })));
});

app.patch("/api/jobs/:id/status", requireAuth, requireRole("recruiter"), (req, res) => {
  const jobs = read("jobs");
  const job = jobs.find(j => j.id === req.params.id && j.recruiterId === req.user.id);
  if (!job) return res.status(404).json({ message: "Job not found." });
  const status = clean(req.body.status);
  if (!["Open", "Closed"].includes(status)) return res.status(400).json({ message: "Invalid job status." });
  job.status = status;
  write("jobs", jobs);
  res.json(job);
});

app.post("/api/jobs/:id/apply", requireAuth, requireRole("candidate"), upload.single("resume"), (req, res) => {
  const job = read("jobs").find(j => j.id === req.params.id && j.status === "Open");
  if (!job) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(404).json({ message: "This job is no longer available." });
  }
  if (!req.file) return res.status(400).json({ message: "Please attach your resume." });
  const applications = read("applications");
  if (applications.some(a => a.jobId === job.id && a.candidateId === req.user.id)) {
    fs.unlinkSync(req.file.path);
    return res.status(409).json({ message: "You have already applied for this job." });
  }
  const application = {
    id: crypto.randomUUID(), jobId: job.id, jobTitle: job.title, company: job.company,
    candidateId: req.user.id, candidateName: req.user.name, candidateEmail: req.user.email,
    resumeFile: path.basename(req.file.filename), resumeOriginalName: path.basename(req.file.originalname),
    status: "Submitted", createdAt: new Date().toISOString()
  };
  applications.unshift(application);
  write("applications", applications);
  res.status(201).json({ message: "Application submitted.", application: { ...application, resumeFile: undefined } });
});

app.get("/api/my-applications", requireAuth, requireRole("candidate"), (req, res) => {
  res.json(read("applications").filter(a => a.candidateId === req.user.id));
});

app.get("/api/recruiter/applications", requireAuth, requireRole("recruiter"), (req, res) => {
  const jobs = read("jobs").filter(j => j.recruiterId === req.user.id);
  const ids = new Set(jobs.map(j => j.id));
  res.json(read("applications").filter(a => ids.has(a.jobId)));
});

app.patch("/api/applications/:id/status", requireAuth, requireRole("recruiter"), (req, res) => {
  const status = clean(req.body.status);
  if (!["Under review", "Shortlisted", "Rejected", "Hired"].includes(status)) return res.status(400).json({ message: "Invalid application status." });
  const applications = read("applications");
  const application = applications.find(a => a.id === req.params.id);
  if (!application) return res.status(404).json({ message: "Application not found." });
  const job = read("jobs").find(j => j.id === application.jobId && j.recruiterId === req.user.id);
  if (!job) return res.status(403).json({ message: "You cannot update this application." });
  application.status = status;
  write("applications", applications);
  res.json(application);
});

app.get("/api/resumes/:filename", requireAuth, (req, res) => {
  const application = read("applications").find(a => a.resumeFile === req.params.filename);
  if (!application) return res.status(404).json({ message: "Resume not found." });
  const isOwner = application.candidateId === req.user.id;
  const ownsJob = req.user.role === "recruiter" && read("jobs").some(j => j.id === application.jobId && j.recruiterId === req.user.id);
  if (!isOwner && !ownsJob) return res.status(403).json({ message: "You are not allowed to view this resume." });
  const filePath = path.join(UPLOADS, path.basename(req.params.filename));
  if (!fs.existsSync(filePath)) return res.status(404).json({ message: "Resume file is unavailable." });
  res.download(filePath, application.resumeOriginalName);
});

app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(400).json({ message: err.message || "Request could not be completed." });
});

app.get("*", (_req, res) => res.sendFile(path.join(ROOT, "public", "index.html")));
app.listen(PORT, () => console.log(`CareerNest Job Portal running at http://localhost:${PORT}`));
const $ = id => document.getElementById(id);
let currentUser = null, jobsCache = [], activeJobId = null, authMode = "register", dashboardTab = "overview";

async function api(url, options = {}) {
  const response = await fetch(url, { credentials: "same-origin", ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2800);
}
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function dateLabel(value) { return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }

async function loadJobs() {
  const params = new URLSearchParams();
  if ($("query").value.trim()) params.set("q", $("query").value.trim());
  if ($("location").value.trim()) params.set("location", $("location").value.trim());
  if ($("jobType").value) params.set("type", $("jobType").value);
  jobsCache = await api("/api/jobs?" + params.toString());
  $("jobCount").textContent = `${jobsCache.length} open ${jobsCache.length === 1 ? "role" : "roles"}`;
  $("jobList").innerHTML = jobsCache.length ? jobsCache.map(job => `
    <article class="job-card"><div><div class="job-company">${esc(job.company)}</div><h3>${esc(job.title)}</h3>
      <div class="job-meta"><span>⌖ ${esc(job.location)}</span><span>◷ ${esc(job.type)}</span><span>Posted ${dateLabel(job.createdAt)}</span></div>
      <div class="job-tags">${job.skills.slice(0,5).map(s => `<span>${esc(s)}</span>`).join("")}</div></div>
      <div class="job-card-right"><span class="job-salary">${esc(job.salary || "Salary not listed")}</span><button class="apply-btn" data-apply="${job.id}">View & apply ↗</button></div></article>`).join("") : '<div class="empty">No matching jobs right now. Try another search.</div>';
}
$("searchForm").addEventListener("submit", e => { e.preventDefault(); loadJobs().catch(err => toast(err.message)); });
$("jobList").addEventListener("click", e => {
  const id = e.target.dataset.apply;
  if (!id) return;
  const job = jobsCache.find(j => j.id === id);
  if (!job) return;
  if (!currentUser) { toast("Sign in as a candidate to apply."); openAuth("login"); return; }
  if (currentUser.role !== "candidate") { toast("Recruiter accounts cannot apply for jobs."); return; }
  activeJobId = id;
  $("applyJobTitle").textContent = `${job.title} at ${job.company}`;
  $("applyBackdrop").classList.add("open");
});

function openAuth(mode, role = "candidate") {
  authMode = mode;
  $("authBackdrop").classList.add("open");
  $("authTitle").textContent = mode === "register" ? "Create your account" : "Welcome back";
  $("authSubtitle").textContent = mode === "register" ? "A new opportunity could be one click away." : "Sign in to continue to your workspace.";
  $("nameField").classList.toggle("hidden", mode === "login");
  $("roleField").classList.toggle("hidden", mode === "login");
  $("companyField").classList.toggle("hidden", mode === "login" || $("roleSelect").value !== "recruiter");
  $("authSubmit").textContent = mode === "register" ? "Create account" : "Sign in";
  $("authSwitch").innerHTML = mode === "register" ? 'Already registered? <button id="switchAuth">Sign in</button>' : 'New to CareerNest? <button id="switchAuth">Create account</button>';
  if (mode === "register") $("roleSelect").value = role;
  $("authForm").reset();
  if (mode === "register") $("roleSelect").value = role;
  $("companyField").classList.toggle("hidden", mode === "login" || role !== "recruiter");
}
$("roleSelect").addEventListener("change", () => $("companyField").classList.toggle("hidden", $("roleSelect").value !== "recruiter"));
$("authSwitch").addEventListener("click", () => openAuth(authMode === "register" ? "login" : "register"));
$("loginOpen").addEventListener("click", () => openAuth("login"));
$("registerOpen").addEventListener("click", () => openAuth("register"));
$("sideRegister").addEventListener("click", () => openAuth("register"));
$("heroRecruiter").addEventListener("click", () => openAuth("register", "recruiter"));
$("sideRecruiter").addEventListener("click", () => openAuth("register", "recruiter"));
$("authClose").addEventListener("click", () => $("authBackdrop").classList.remove("open"));
$("authBackdrop").addEventListener("click", e => { if (e.target === $("authBackdrop")) $("authBackdrop").classList.remove("open"); });

$("authForm").addEventListener("submit", async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.currentTarget).entries());
  try {
    const result = await api(authMode === "register" ? "/api/register" : "/api/login", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    currentUser = result.user;
    $("authBackdrop").classList.remove("open");
    updateAccount();
    toast(`Welcome${currentUser.name ? ", " + currentUser.name : ""}!`);
    if (currentUser.role === "recruiter") openDashboard("overview");
    else if (activeJobId) openApply();
  } catch (err) { toast(err.message); }
});
function updateAccount() {
  const box = $("accountActions");
  if (!currentUser) {
    box.innerHTML = '<button class="btn-plain" id="loginOpen">Sign in</button><button class="btn-dark" id="registerOpen">Create account</button>';
    $("loginOpen").addEventListener("click", () => openAuth("login"));
    $("registerOpen").addEventListener("click", () => openAuth("register"));
  } else {
    box.innerHTML = `<button class="btn-plain" id="dashboardOpen">${esc(currentUser.name)} · Dashboard</button><button class="btn-outline" id="logoutBtn">Sign out</button>`;
    $("dashboardOpen").addEventListener("click", () => openDashboard("overview"));
    $("logoutBtn").addEventListener("click", logout);
  }
}
async function logout() {
  try { await api("/api/logout", { method: "POST" }); currentUser = null; updateAccount(); toast("Signed out."); }
  catch (err) { toast(err.message); }
}
async function checkSession() {
  const result = await api("/api/me");
  currentUser = result.user;
  updateAccount();
}

function openApply() {
  $("applyBackdrop").classList.add("open");
  const job = jobsCache.find(j => j.id === activeJobId);
  if (job) $("applyJobTitle").textContent = `${job.title} at ${job.company}`;
}
$("applyClose").addEventListener("click", () => $("applyBackdrop").classList.remove("open"));
$("applyBackdrop").addEventListener("click", e => { if (e.target === $("applyBackdrop")) $("applyBackdrop").classList.remove("open"); });
$("applyForm").addEventListener("submit", async e => {
  e.preventDefault();
  if (!currentUser) return toast("Please sign in first.");
  const form = new FormData(e.currentTarget);
  try {
    await api(`/api/jobs/${activeJobId}/apply`, { method: "POST", body: form });
    $("applyBackdrop").classList.remove("open");
    e.currentTarget.reset();
    toast("Application submitted successfully.");
    if (currentUser) openDashboard("applications");
  } catch (err) { toast(err.message); }
});

const candidateTabs = [["overview","Overview"],["applications","My applications"]];
const recruiterTabs = [["overview","Overview"],["post","Post a job"],["jobs","My jobs"],["applications","Applicants"]];
async function openDashboard(tab = "overview") {
  if (!currentUser) return openAuth("login");
  dashboardTab = tab;
  $("dashboardBackdrop").classList.add("open");
  $("dashTitle").textContent = currentUser.role === "recruiter" ? `${currentUser.company} dashboard` : "Candidate dashboard";
  const tabs = currentUser.role === "recruiter" ? recruiterTabs : candidateTabs;
  $("dashTabs").innerHTML = tabs.map(([id,label]) => `<button data-tab="${id}" class="${id === tab ? "active" : ""}">${label}</button>`).join("");
  await renderDashboard();
}
$("dashClose").addEventListener("click", () => $("dashboardBackdrop").classList.remove("open"));
$("dashTabs").addEventListener("click", e => {
  const tab = e.target.dataset.tab;
  if (tab) openDashboard(tab);
});
async function renderDashboard() {
  const content = $("dashContent");
  content.innerHTML = '<div class="empty">Loading your workspace...</div>';
  try {
    if (currentUser.role === "candidate") {
      if (dashboardTab === "overview") {
        const apps = await api("/api/my-applications");
        content.innerHTML = `<div class="dash-grid"><div class="dash-job"><small>PROFILE</small><h3>${esc(currentUser.name)}</h3><p>${esc(currentUser.email)}</p></div><div class="dash-job"><small>APPLICATIONS</small><h3>${apps.length}</h3><p>Applications submitted</p></div></div><p class="empty">Explore open roles and submit your resume to start your next chapter.</p>`;
      } else {
        const apps = await api("/api/my-applications");
        content.innerHTML = apps.length ? apps.map(a => `<article class="application-row"><div><b>${esc(a.jobTitle)}</b><p>${esc(a.company)} · Applied ${dateLabel(a.createdAt)}</p></div><span class="status-pill">${esc(a.status)}</span></article>`).join("") : '<div class="empty">You have not applied to any jobs yet. Explore open positions to get started.</div>';
      }
    } else {
      if (dashboardTab === "overview" || dashboardTab === "jobs") {
        const jobs = await api("/api/recruiter/jobs");
        content.innerHTML = dashboardTab === "overview" ? `<div class="dash-grid"><div class="dash-job"><small>JOBS POSTED</small><h3>${jobs.length}</h3><p>Roles created by your team</p></div><div class="dash-job"><small>TOTAL APPLICANTS</small><h3>${jobs.reduce((s,j)=>s+j.applicationCount,0)}</h3><p>Applications received</p></div></div><p class="empty">Use “Post a job” to share a new opportunity with candidates.</p>` : jobs.length ? jobs.map(j => `<article class="dash-job"><h3>${esc(j.title)}</h3><p>${esc(j.location)} · ${esc(j.type)} · ${j.applicationCount} applicants</p><small>${esc(j.status)} · Posted ${dateLabel(j.createdAt)}</small><div style="margin-top:10px"><button class="btn-outline" data-job-status="${j.id}" data-next="${j.status === "Open" ? "Closed" : "Open"}">${j.status === "Open" ? "Close listing" : "Reopen listing"}</button></div></article>`).join("") : '<div class="empty">No jobs posted yet.</div>';
      } else if (dashboardTab === "post") {
        content.innerHTML = `<form class="dash-form" id="postJobForm"><h3>Share a new opportunity</h3><label>Job title<input name="title" required placeholder="e.g. Frontend Developer"></label><div class="dash-grid"><label>Location<input name="location" required placeholder="e.g. Chennai / Remote"></label><label>Job type<select name="type"><option>Full-time</option><option>Part-time</option><option>Internship</option><option>Contract</option><option>Remote</option></select></label></div><label>Salary / stipend (optional)<input name="salary" placeholder="e.g. ₹3–5 LPA"></label><label>Required skills (comma separated)<input name="skills" required placeholder="JavaScript, HTML, CSS"></label><label>Job description<textarea name="description" required placeholder="Describe the role, responsibilities and expectations..."></textarea></label><button class="btn-dark" type="submit">Publish job</button></form>`;
        $("postJobForm").addEventListener("submit", postJob);
      } else if (dashboardTab === "applications") {
        const apps = await api("/api/recruiter/applications");
        const statuses = ["Submitted","Under review","Shortlisted","Rejected","Hired"];
        content.innerHTML = apps.length ? apps.map(a => `<article class="application-row"><div><b>${esc(a.candidateName)}</b><p>${esc(a.jobTitle)} · ${esc(a.candidateEmail)}</p><small>Applied ${dateLabel(a.createdAt)} · <a href="/api/resumes/${encodeURIComponent(a.resumeFile)}" target="_blank">Download resume</a></small></div><select data-app-status="${a.id}">${statuses.filter(s => s !== "Submitted").map(s => `<option ${a.status===s?"selected":""}>${s}</option>`).join("")}</select></article>`).join("") : '<div class="empty">No applications received yet. Post a job to start connecting with candidates.</div>';
      }
    }
  } catch (err) { content.innerHTML = `<div class="empty">${esc(err.message)}</div>`; }
}
async function postJob(e) {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.currentTarget).entries());
  try {
    await api("/api/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    toast("Job published successfully.");
    openDashboard("jobs");
    loadJobs();
  } catch (err) { toast(err.message); }
}
$("dashContent").addEventListener("click", async e => {
  const id = e.target.dataset.jobStatus;
  if (!id) return;
  try {
    await api(`/api/jobs/${id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: e.target.dataset.next }) });
    toast("Job listing updated.");
    renderDashboard();
    loadJobs();
  } catch (err) { toast(err.message); }
});
$("dashContent").addEventListener("change", async e => {
  const id = e.target.dataset.appStatus;
  if (!id) return;
  try {
    await api(`/api/applications/${id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: e.target.value }) });
    toast("Application status updated.");
  } catch (err) { toast(err.message); }
});

Promise.all([checkSession(), loadJobs()]).catch(err => toast(err.message));
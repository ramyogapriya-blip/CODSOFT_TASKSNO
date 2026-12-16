const $ = id => document.getElementById(id);
let students = [];
const today = new Date().toISOString().slice(0, 10);
$("today").textContent = new Date().toLocaleDateString(undefined, { weekday:"short", month:"short", day:"numeric", year:"numeric" });

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}
function notify(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2600);
}
function initials(name) {
  return name.split(" ").filter(Boolean).slice(0,2).map(p => p[0]).join("").toUpperCase();
}
function render() {
  const query = $("searchInput").value.toLowerCase();
  const filtered = students.filter(s => [s.name,s.email,s.rollNo,s.course].some(v => String(v).toLowerCase().includes(query)));
  $("totalCount").textContent = students.length;
  $("presentCount").textContent = students.filter(s => (s.attendance || []).some(a => a.date === today && a.status === "Present")).length;
  $("absentCount").textContent = students.filter(s => (s.attendance || []).some(a => a.date === today && a.status === "Absent")).length;
  $("courseCount").textContent = new Set(students.map(s => s.course)).size;
  $("resultCount").textContent = `${filtered.length} student${filtered.length === 1 ? "" : "s"}`;
  $("studentRows").innerHTML = filtered.length ? filtered.map(s => {
    const marked = (s.attendance || []).find(a => a.date === today);
    return `<tr>
      <td><div class="student-cell"><div class="student-initial">${initials(s.name)}</div><div><strong>${escapeHtml(s.name)}</strong><div class="student-email">${escapeHtml(s.email)}</div></div></div></td>
      <td>${escapeHtml(s.rollNo)}</td><td>${escapeHtml(s.course)}</td><td>${escapeHtml(s.year)}</td>
      <td>${marked ? `<span class="pill">${marked.status}</span>` : '<span class="muted">Not marked</span>'}</td>
      <td><div class="actions"><button class="action-btn" data-edit="${s.id}">Edit</button><button class="action-btn delete" data-delete="${s.id}">Delete</button></div></td>
    </tr>`;
  }).join("") : '<tr><td colspan="6" class="empty">No students found. Add your first student to get started.</td></tr>';
  $("attendanceStudent").innerHTML = '<option value="">Choose a student</option>' + students.map(s => `<option value="${s.id}">${escapeHtml(s.name)} · ${escapeHtml(s.rollNo)}</option>`).join("");
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
async function loadStudents() {
  students = await api("/api/students");
  render();
}
function openDialog(student) {
  $("studentForm").reset();
  $("studentId").value = student?.id || "";
  $("modalTitle").textContent = student ? "Edit student" : "Add student";
  ["name","email","rollNo","course","year"].forEach(key => $(key).value = student?.[key] || "");
  $("studentDialog").showModal();
}
function closeDialog() { $("studentDialog").close(); }

$("addStudentBtn").addEventListener("click", () => openDialog());
$("closeDialog").addEventListener("click", closeDialog);
$("cancelDialog").addEventListener("click", closeDialog);
$("searchInput").addEventListener("input", render);

$("studentRows").addEventListener("click", async event => {
  const editId = event.target.dataset.edit;
  const deleteId = event.target.dataset.delete;
  if (editId) openDialog(students.find(s => s.id === editId));
  if (deleteId && confirm("Delete this student record?")) {
    try {
      await api(`/api/students/${deleteId}`, { method:"DELETE" });
      await loadStudents();
      notify("Student deleted.");
    } catch (error) { notify(error.message); }
  }
});

$("studentForm").addEventListener("submit", async event => {
  event.preventDefault();
  const id = $("studentId").value;
  const body = Object.fromEntries(["name","email","rollNo","course","year"].map(key => [key,$(key).value.trim()]));
  try {
    await api(id ? `/api/students/${id}` : "/api/students", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(body)
    });
    closeDialog();
    await loadStudents();
    notify(id ? "Student details updated." : "Student added successfully.");
  } catch (error) { notify(error.message); }
});

$("markAttendanceBtn").addEventListener("click", async () => {
  const id = $("attendanceStudent").value;
  if (!id) return notify("Please choose a student first.");
  try {
    await api(`/api/students/${id}/attendance`, {
      method:"POST",
      body:JSON.stringify({ date:today, status:$("attendanceStatus").value })
    });
    await loadStudents();
    notify("Attendance saved.");
  } catch (error) { notify(error.message); }
});

loadStudents().catch(error => notify(error.message));
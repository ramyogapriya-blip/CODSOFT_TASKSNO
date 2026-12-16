const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "students.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function readStudents() {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch (error) {
    console.error("Could not read student data:", error.message);
    return [];
  }
}

function writeStudents(students) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(students, null, 2));
}

function clean(value) {
  return String(value ?? "").trim();
}

app.get("/api/students", (req, res) => {
  const students = readStudents();
  const query = clean(req.query.search).toLowerCase();
  const filtered = query
    ? students.filter(s =>
        [s.name, s.email, s.course, s.rollNo].some(v =>
          String(v).toLowerCase().includes(query)
        )
      )
    : students;
  res.json(filtered);
});

app.post("/api/students", (req, res) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email);
  const rollNo = clean(req.body.rollNo);
  const course = clean(req.body.course);
  const year = clean(req.body.year);

  if (!name || !email || !rollNo || !course || !year) {
    return res.status(400).json({ message: "Please fill in all required fields." });
  }

  const students = readStudents();
  if (students.some(s => s.rollNo.toLowerCase() === rollNo.toLowerCase())) {
    return res.status(409).json({ message: "That roll number already exists." });
  }

  const student = {
    id: Date.now().toString(),
    name, email, rollNo, course, year,
    attendance: [],
    createdAt: new Date().toISOString()
  };
  students.unshift(student);
  writeStudents(students);
  res.status(201).json(student);
});

app.put("/api/students/:id", (req, res) => {
  const students = readStudents();
  const index = students.findIndex(s => s.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: "Student not found." });

  const current = students[index];
  const updated = {
    ...current,
    name: clean(req.body.name),
    email: clean(req.body.email),
    rollNo: clean(req.body.rollNo),
    course: clean(req.body.course),
    year: clean(req.body.year)
  };
  if (Object.values({
    name: updated.name, email: updated.email, rollNo: updated.rollNo,
    course: updated.course, year: updated.year
  }).some(v => !v)) {
    return res.status(400).json({ message: "Please fill in all required fields." });
  }
  if (students.some((s, i) => i !== index && s.rollNo.toLowerCase() === updated.rollNo.toLowerCase())) {
    return res.status(409).json({ message: "That roll number already exists." });
  }
  students[index] = updated;
  writeStudents(students);
  res.json(updated);
});

app.delete("/api/students/:id", (req, res) => {
  const students = readStudents();
  const remaining = students.filter(s => s.id !== req.params.id);
  if (remaining.length === students.length) {
    return res.status(404).json({ message: "Student not found." });
  }
  writeStudents(remaining);
  res.json({ message: "Student deleted successfully." });
});

app.post("/api/students/:id/attendance", (req, res) => {
  const students = readStudents();
  const student = students.find(s => s.id === req.params.id);
  if (!student) return res.status(404).json({ message: "Student not found." });

  const date = clean(req.body.date) || new Date().toISOString().slice(0, 10);
  const status = clean(req.body.status);
  if (!["Present", "Absent"].includes(status)) {
    return res.status(400).json({ message: "Attendance status must be Present or Absent." });
  }
  student.attendance = student.attendance || [];
  const existing = student.attendance.findIndex(a => a.date === date);
  const record = { date, status };
  if (existing >= 0) student.attendance[existing] = record;
  else student.attendance.unshift(record);
  writeStudents(students);
  res.json(student);
});

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Student Management System running at http://localhost:${PORT}`);
});
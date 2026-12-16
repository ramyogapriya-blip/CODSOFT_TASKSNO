# EduManage - Student Management System

**CodSoft Full Stack Web Development Internship | Task 1**

EduManage is a responsive student-management web application. It provides a simple admin dashboard to add, view, search, edit and delete student records, and record daily attendance.

## Features

- Dashboard cards for student count, today's present/absent count and course count.
- Create, read, update and delete student records.
- Search by student name, email, roll number or course.
- Mark a student Present or Absent for the current date.
- Prevent duplicate roll numbers.
- Responsive layout for desktop and mobile.
- Data persistence using a local JSON file.

## Technology

- Node.js
- Express.js
- HTML, CSS and JavaScript
- JSON file storage

> This is a learning/MVP implementation. It does not include production authentication, a PostgreSQL database, teacher/parent accounts, fee payments or examination management. Do not use real student personal data in this demo.

## Requirements

- Node.js 18 or newer
- npm

## Run locally

1. Open this folder in VS Code.
2. Open the terminal.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the server:

   ```bash
   npm start
   ```

5. Open `http://localhost:3000` in your browser.

The server creates `data/students.json` automatically when the first student is added.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/students` | List students |
| GET | `/api/students?search=term` | Search students |
| POST | `/api/students` | Add a student |
| PUT | `/api/students/:id` | Update a student |
| DELETE | `/api/students/:id` | Delete a student |
| POST | `/api/students/:id/attendance` | Record attendance |
| GET | `/api/health` | Health check |

## Suggested GitHub repository structure

Place this folder inside your `CODSOFT_TASKSNO` repository. Add screenshots of your own running application and update this README with your own demo link after testing.

## Before submission

- Run the project on your own computer.
- Test add, search, edit, delete and attendance.
- Take screenshots of the working application.
- Record a short demo video explaining the features.
- Make sure you understand the code and can explain the API routes.

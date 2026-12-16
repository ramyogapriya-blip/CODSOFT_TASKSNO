# CareerNest - Job Portal

**CodSoft Full Stack Web Development Internship | Task 3**

CareerNest is a responsive job portal demo with separate candidate and recruiter workflows.

## Features

### Candidates
- Candidate registration and sign-in.
- Browse and search open job listings.
- Filter by location and job type.
- Apply to a job with a PDF, DOC or DOCX resume (maximum 5 MB).
- View submitted applications and their current status.
- Prevent duplicate applications to the same job.

### Recruiters
- Recruiter registration with company name.
- Recruiter dashboard.
- Create and publish job listings.
- View jobs posted by their company account.
- See applicants and download their resumes.
- Update application status: Under review, Shortlisted, Rejected or Hired.
- Close and reopen job listings.

### Technical
- Node.js and Express REST API.
- HTML, CSS and vanilla JavaScript frontend.
- Session-based sign-in.
- Passwords stored as salted scrypt hashes.
- JSON-file persistence for demo data.
- Resume file upload with extension and size checks.
- Responsive layout for desktop and mobile.

## Requirements

- Node.js 18 or newer
- npm

## Run locally

1. Extract the ZIP file.
2. Open the `CODSOFT_TASK3_Job_Portal` folder in VS Code.
3. Open a terminal in this folder.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Start the server:

   ```bash
   npm start
   ```

6. Open `http://localhost:3000`.

## Demo walkthrough

1. Create a recruiter account and enter a company name.
2. Open the recruiter dashboard and post a sample job.
3. Sign out.
4. Create a candidate account using a different email.
5. Search for the job and apply with a sample PDF/DOC/DOCX resume.
6. Open the candidate dashboard to see the submitted application.
7. Sign out and sign back in as the recruiter.
8. Open Applicants, download the resume, and update the application status.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/register` | Register candidate or recruiter |
| POST | `/api/login` | Sign in |
| POST | `/api/logout` | Sign out |
| GET | `/api/me` | Current session |
| GET | `/api/jobs` | Search open jobs |
| GET | `/api/jobs/:id` | View a job |
| POST | `/api/jobs` | Recruiter creates a job |
| GET | `/api/recruiter/jobs` | Recruiter's job listings |
| POST | `/api/jobs/:id/apply` | Candidate applies with resume |
| GET | `/api/my-applications` | Candidate application history |
| GET | `/api/recruiter/applications` | Recruiter applicant list |
| PATCH | `/api/applications/:id/status` | Update application status |
| GET | `/api/resumes/:filename` | Authorized resume download |

## Important demo limitations

This is an internship MVP, not a production recruitment service. It uses local JSON files and local disk for uploaded resumes. For public deployment, configure a strong `SESSION_SECRET`, HTTPS, a persistent database, private object storage, CSRF protection, stricter upload content inspection, rate limiting, and production session storage. Do not upload real personal resumes or sensitive information to a public demo repository.

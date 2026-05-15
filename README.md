# SWAYAM Enrollment Management System (SEMS)

A full-stack web application for teachers to manage and track student enrollments on the SWAYAM portal.

## Features

- **Teacher Dashboard:**
  - Secure Signup/Login.
  - Create enrollment campaigns with custom titles and instructions.
  - Generate shareable links for students.
  - View all student submissions in a clean table.
  - View uploaded enrollment screenshots in a lightbox.
  - Filter and track enrollments by course and status.

- **Student Submission Form:**
  - Simple, mobile-responsive form.
  - Fields for Name, Roll No, and Course (MCA, M.Sc CS, M.Sc DSML).
  - Image upload for enrollment proof.
  - Instant submission feedback.

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, Lucide React, Framer Motion.
- **Backend:** Node.js, Express.
- **Database:** SQLite with Prisma ORM.
- **Auth:** JWT-based authentication.
- **File Storage:** Local storage for screenshot uploads.

## Setup Instructions

### Backend
1. Navigate to the `backend` directory.
2. Install dependencies: `npm install`.
3. The database is already initialized (`dev.db`). If you need to reset it, run `npx prisma migrate reset`.
4. Start the server: `npm run dev`.
   - The server will run on `http://localhost:5000`.

### Frontend
1. Navigate to the `frontend` directory.
2. Install dependencies: `npm install`.
3. Start the development server: `npm run dev`.
   - The app will be available at `http://localhost:5173`.

## Usage
1. Open the frontend and **Sign up** as a teacher.
2. **Login** and click **New Campaign**.
3. Fill in the title and description, then save.
4. On the dashboard, click **Copy Student Link** for your campaign.
5. Share this link with students.
6. Once students submit their details, you can see them by clicking **View Submissions**.

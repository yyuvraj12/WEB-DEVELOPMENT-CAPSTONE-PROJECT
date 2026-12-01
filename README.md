# ExamPortal — Online Examination System (MERN Capstone)

A full-stack MERN online examination platform where teachers create timed exams from a question bank, students take randomized timed attempts with single-submission server-side evaluation, and faculty/admins analyze class performance using MongoDB aggregation pipelines.

## Tech Stack
- **Backend**: Express, Mongoose, dotenv, bcrypt, jsonwebtoken, cors
- **Frontend**: React, react-router-dom, Fetch API, Context API (Vite)
- **Database**: MongoDB (`User`, `Question`, `Exam`, `Attempt` collections)

## Features
- **Roles**: `student`, `teacher`, `admin`
- **Question Bank & Exam Builder**: CRUD for MCQs with subject, difficulty, marks, and explanation; exam creation with duration, passing marks, and question shuffling.
- **Timed Attempts**: Server-enforced expiry (`expiresAt`), randomized question order per student (`questionOrder`), single-submission enforcement, and server-side evaluation.
- **Results & Attempt History**: Instant post-submission evaluation breakdown and full attempt history.
- **Class Performance Analysis**: MongoDB aggregation pipelines computing average score, highest score, pass percentage, and per-question accuracy.

## Setup & Run
1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017/examportal`).
2. Seed demo data:
   ```bash
   npm run seed
   ```
3. Start the backend (port `5000`) and frontend (port `5173`) in two terminals:
   ```bash
   npm run server
   npm run client
   ```
4. Open `http://localhost:5173`

## Demo Credentials (Password: `password123`)
- **Student**: `student@examportal.edu`
- **Teacher**: `teacher@examportal.edu`
- **Admin**: `admin@examportal.edu`

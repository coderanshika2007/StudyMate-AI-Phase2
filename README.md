# StudyMate AI

A gamified study and student-life planner for school and college students.

## Features
- Dashboard, study tasks, routine, exam tracker and achievements
- Account registration and sign-in
- Password hashing and signed login sessions
- MongoDB cloud persistence for each student's tasks, profile, exams and routine
- Automatic cloud save after changes
- Optional AI planning endpoint (requires an authorized provider API key)

## Stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB + Mongoose
- Authentication: bcrypt password hashing + JWT sessions

## Requirements
- Node.js 20+
- npm
- MongoDB Atlas database (or a local MongoDB server)

## Setup

1. Open the project root in VS Code.
2. Install dependencies:
   ```bash
   npm install
   npm run install:all
   ```
3. Create `server/.env` by copying `server/.env.example`.
4. Set `MONGODB_URI` to your MongoDB connection string.
5. Set `JWT_SECRET` to a long, random secret. Do not share or commit `server/.env`.
6. Run:
   ```bash
   npm run dev
   ```
7. Open `http://localhost:5173`.

The first screen lets a student create an account or sign in. Each account's planner data is stored separately in MongoDB. Use an email address you control and a password of at least 10 characters.

## MongoDB Atlas notes
Create a free database cluster in MongoDB Atlas, create a database user, and allow your development IP address in Network Access. Copy the Node.js connection string into `MONGODB_URI`, replacing the username, password and cluster placeholder. Never publish the connection string.

## Optional AI
Add an authorized provider API key, compatible base URL and model name to `server/.env`. The key stays on the server. Without it, account, database and planner features still work, but live AI replies remain unavailable.

## Important
This is a learning/college prototype, not a production service. Before public deployment, add HTTPS, stricter security headers, email verification, password reset, privacy/retention controls, automated tests, monitoring and a deployment-specific CORS origin. Do not use real sensitive personal information in a demo.

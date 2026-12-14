# OpsDesk

Cloud-native ITSM & incident management platform built with the MERN stack.

## Status
🚧 In development. Backend and frontend are feature-complete; testing and DevOps phases are next.

## Features
- **Incidents:** report, assign, work, resolve, close and reopen incidents, with comments and a role-based workflow
- **Roles:** users report incidents, engineers work on them, admins manage everything
- **Service monitoring:** OpsDesk checks registered services on a timer and opens a P1 incident automatically when one goes down
- **Live updates:** Socket.IO pushes new incidents, assignments and service outages to the browser instantly
- **Dashboard:** headline numbers, charts by priority and by day, recent incidents and service health
- **Security:** JWT auth, bcrypt passwords, rate-limited login, helmet headers, restricted CORS

## Tech Stack
- **Backend:** Node.js, Express 5, MongoDB (Atlas), Mongoose, JWT, Socket.IO
- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router, Axios, Recharts, Socket.IO client
- **DevOps:** Docker, Jenkins, Kubernetes, Terraform *(planned)*

## Getting Started

You need Node.js 22.9+ and a MongoDB connection string.

```bash
# Terminal 1: the API on http://localhost:5000
cd backend
npm install
cp .env.example .env    # then fill in MONGO_URI and JWT_SECRET
npm run dev

# Terminal 2: the web app on http://localhost:5173
cd frontend
npm install
npm run dev
```

Make someone an admin (after they have registered):
```bash
cd backend
npm run set-role -- --email someone@example.com --role admin
```

Health check: `GET http://localhost:5000/api/health`

See [frontend/README.md](frontend/README.md) for the frontend's structure.

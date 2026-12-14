# OpsDesk

Cloud-native ITSM & incident management platform built with the MERN stack.

## Status
🚧 In development. Backend, frontend and automated tests are complete; the DevOps phase is next.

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
- **Testing:** Vitest, Supertest, React Testing Library, Playwright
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

## Testing

There are four layers of tests. None of them ever touches the real (Atlas) database.

| Layer | What it checks | Where | Command |
|---|---|---|---|
| Backend unit | Rules, middleware, models and services in isolation (no database) | `backend/tests/unit` | `cd backend; npm run test:unit` |
| Backend API | Real HTTP requests against the API and a throwaway MongoDB | `backend/tests/integration` | `cd backend; npm run test:integration` |
| Frontend | Components and pages in a fake browser (jsdom), with the API mocked | `frontend/tests` | `cd frontend; npm test` |
| End-to-end | A real browser clicking through the real app, several users at once | `e2e/tests` | `cd e2e; npm test` |

`npm test` in `backend` runs unit + API tests together. `npm run coverage` (backend or frontend)
also prints a coverage report, writes an HTML version to `coverage/index.html`, and fails if
coverage drops below the floor set in `vitest.config.js` / `vite.config.js`.

### A MongoDB for the API and end-to-end tests

The API tests start their own MongoDB with `mongodb-memory-server` (downloaded automatically
the first time). If your computer blocks that download from running (for example Windows
Smart App Control), run MongoDB in Docker instead and point the tests at it:

```powershell
docker run -d --name opsdesk-test-mongo -p 127.0.0.1:27018:27017 mongo:8   # once
docker start opsdesk-test-mongo                                            # later sessions

$env:TEST_MONGO_URI = 'mongodb://127.0.0.1:27018'
cd backend; npm test
```

Each test file creates its own database on that server and deletes it when it finishes.

### End-to-end tests

The end-to-end tests need the Docker MongoDB above (`TEST_MONGO_URI`, default
`mongodb://127.0.0.1:27018`). Playwright starts a separate API on port 5100 and web app on
port 5174, so your normal dev servers can keep running. Before starting, the API
wipes and re-seeds the `opsdesk-e2e` database. `backend/scripts/seedTestData.js` refuses
to run unless `NODE_ENV=test` and the database is on `localhost`.

```powershell
cd e2e
npm install
npx playwright install chromium   # not needed on Windows: the tests use Microsoft Edge
npm test                          # npm run test:headed to watch the browser
npm run report                    # open the HTML report (screenshots and traces of failures)
```

See [frontend/README.md](frontend/README.md) for the frontend's structure.

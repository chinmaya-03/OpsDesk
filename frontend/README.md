# OpsDesk Frontend

React + Vite + Tailwind CSS client for the OpsDesk API.

## Getting started

```bash
cd frontend
npm install
cp .env.example .env    # optional: only needed if the API is not on http://localhost:5000
npm run dev             # http://localhost:5173
```

The backend must be running (`cd backend && npm run dev`).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Check the code with ESLint |
| `npm test` | Run the component and page tests once (Vitest + React Testing Library) |
| `npm run test:watch` | Re-run the tests every time a file is saved |
| `npm run coverage` | Run the tests and report how much of `src/` they cover |

## Pages

| URL | Page | Who |
|---|---|---|
| `/login`, `/register` | Log in, sign up | everyone |
| `/` | Dashboard: numbers, charts, recent incidents, service health | signed in |
| `/incidents` | Incident list with filters (kept in the URL) and pages | signed in |
| `/incidents/new` | Report an incident | signed in |
| `/incidents/:id` | Incident details: status buttons, assign, comments, edit | signed in |
| `/services` | Service health; admins add, check, pause and delete | signed in |
| `/users` | Change roles, activate and deactivate accounts | admins |

## Folder structure

```
src/
  api/          One file per API resource (auth, incidents, services, users) + the shared Axios client
  components/   Reusable pieces: buttons, form fields, badges, cards, route guards
    dashboard/  Charts and tiles used on the dashboard
    incidents/  Pieces of the incident pages (table, filters, actions, comments)
    services/   Pieces of the services page
    users/      Pieces of the users page
  constants/    Fixed values that match the backend (statuses, priorities, ...)
  context/      App-wide state: who is logged in (Auth), the live connection (Socket), pop-ups (Toast)
  hooks/        useAuth, useSocketEvent, useToast, usePageTitle
  pages/        One component per URL
  utils/        Small helpers: error messages, dates, permission rules
  App.jsx       Which URL shows which page
  main.jsx      Entry point: wraps the app in the providers
```

## Patterns used everywhere

- **Loading data:** each page loads its data in a `useEffect` with an `isCancelled` flag, so a late
  answer from an old request can never overwrite newer data.
- **Live updates:** pages listen with `useSocketEvent(...)` and bump a `refreshCount`, which makes
  their `useEffect` load the data again.
- **Permissions:** `utils/incidentPermissions.js` copies the backend's rules only to decide which
  buttons to show. The server still checks every request.

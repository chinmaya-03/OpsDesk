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

## Folder structure

```
src/
  api/          Axios client and one file per API resource
  components/   Reusable UI pieces (Layout, ...)
  pages/        One component per route
  App.jsx       Route definitions
  main.jsx      Entry point
```

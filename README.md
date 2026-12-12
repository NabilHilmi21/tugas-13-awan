# DivTask — Multi-Device Division Task Manager (Twelve-Factor Implementation)

A full-stack client-server Kanban task manager (Express + SQLite backend and React + Vite + TypeScript frontend) implementing the **Twelve-Factor App** principles for **Tugas 13 SaaS**:

1. **I. Codebase** — Tracked in a single Git repository (one codebase, many deploys) with a unified `.gitignore` and clean separation between `backend/` and `frontend/`.
2. **II. Dependencies** — Explicitly declared and isolated via `package.json` and `package-lock.json` in both `backend/` (`express`, `better-sqlite3`, `cors`, `dotenv`, `uuid`, `nodemon`) and `frontend/` (`react`, `axios`, `zustand`, `@dnd-kit/*`, `vite`, `typescript`, etc.) with `engines.node >= 18.0.0`.
3. **III. Development Configuration** — All environment-specific configuration is externalized into environment variables via `.env` / `.env.example` (never hardcoding secrets or deploy-specific settings in code):
   - **Backend (`backend/config.js` + `dotenv`)**: `NODE_ENV`, `HOST`, `PORT`, `DB_PATH`, `DB_VERBOSE`, `CORS_ORIGIN`.
   - **Frontend (`frontend/src/config/env.ts` + `frontend/vite.config.ts` via `loadEnv`)**: Server-side `DEV_HOST`, `DEV_PORT`, `API_PROXY_TARGET` (never exposed to client bundle), plus client-side `VITE_API_BASE_URL`, `VITE_APP_TITLE`, `VITE_APP_SUBTITLE`, `VITE_POLL_INTERVAL_MS`.

## Prerequisites

- [Node.js](https://nodejs.org/) >= 18
- npm

## Quick Start

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm run dev            # Runs on http://0.0.0.0:3000 (configurable via .env)
```

Run backend tests:
```bash
npm test
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm run dev            # Runs Vite dev server on http://0.0.0.0:5173
```

Build & lint frontend:
```bash
npm run lint
npm run build
```

## API Endpoints

- `GET /api/health` — Service & environment health check
- `GET /api/tasks` — List all tasks
- `POST /api/tasks` — Create a task
- `PUT /api/tasks/:id` — Update a task
- `PATCH /api/tasks/:id/status` — Update task status (`TODO`, `IN_PROGRESS`, `DONE`)
- `DELETE /api/tasks/:id` — Delete a task

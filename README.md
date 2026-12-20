# Constituency Operations Dashboard & Field Grievance API

Full-stack app for **Siddharth Shirole, Shivajinagar Constituency, Pune** (Strelema Stage 2 assessment).
Leadership sees the constituency profile, KPIs and a ward-level analytics report. Field coordinators log, filter and resolve citizen grievances.

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite, Context API (no prop-drilling), responsive CSS |
| Backend | Node 18+ / Express, **Controller → Service → Repository** layering |
| Database | SQLite (`better-sqlite3`), normalised tables, parameterised queries |
| Auth | JWT (HS256) + role-based access (`admin`, `coordinator`, `viewer`) |
| Tests | Jest + Supertest |

## Quick start (local)

Requires Node 22+.

```bash
# 1. Backend (PowerShell)
cd backend
Copy-Item .env.example .env
# Set JWT_SECRET and all three SEED_*_PASSWORD values in .env before seeding
npm install
npm run seed                  # repeatable: wipes and re-creates demo data
npm run dev                   # http://localhost:4000

# 2. Frontend (new terminal, from the project root)
cd frontend
npm install
npm run dev                   # http://localhost:5173  (proxies /api to :4000)
```

Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Set `SEED_ADMIN_PASSWORD`, `SEED_COORDINATOR_PASSWORD`, and `SEED_VIEWER_PASSWORD` in `backend/.env`; the app has no fallback demo passwords. Use the values you set to sign in as `admin`, `coordinator`, or `viewer`.
The viewer can read but gets **403** when changing a status.

## Run the tests

```bash
cd backend && npm test
```
Covers: validation (400), idempotent create (201 → 200 replay → 409 conflict), JWT/RBAC (401 / 403 / 200 / 400 / 404), filters + pagination, and SQL-injection-style input.

## API

Base path `/api`. Errors are `{ "error": { "message", "details?" } }`.

| Method & path | Auth | Notes |
|---|---|---|
| `POST /auth/login` | – | `{username,password}` → `{token,user}` |
| `GET /constituency` | – | Leader profile, wards, voter/booth totals, dropdown metadata |
| `GET /analytics` | – | Outreach %, Resolved vs Pending, Sentiment %, Top Ward Issues, per-ward breakdown |
| `GET /grievances?q=&wardId=&status=&page=&limit=` | – | Search by citizen/ward, filters, pagination (`limit` ≤ 50) |
| `POST /grievances` | – | Body: `citizenName, mobile (10 digits), wardId, category, sentiment, notes?`. Requires `Idempotency-Key` header **or** `client_request_id` in body |
| `PATCH /grievances/:id/status` | JWT, role `admin`/`coordinator` | `{status: "Pending" \| "In Progress" \| "Resolved"}` |

**Idempotency:** first request → `201`. Same key + same data → `200` with the original record (`Idempotent-Replayed: true`). Same key + different data → `409`.
The frontend keeps the key inside the localStorage draft, so retries after network errors reuse it and can never create duplicates.

**Status codes used:** 200, 201, 400, 401, 403, 404, 409 (plus 500 for unexpected errors).

## Frontend features

- **Dashboard & reports:** profile, KPI cards, sortable/selectable ward breakdown, sentiment bar, top issue per ward.
- **Grievance tracker:** debounced search, ward/status filters, pagination, inline status change. Search is **race-safe** (each new request aborts the previous one via `AbortController`).
- **Add grievance form:** client + server validation with field errors, loading/error states, double-submit protection, **localStorage draft recovery**.
- Shared state via React Context. Tab switching and updates never reload the page.

## Project structure

```
backend/
  src/controllers/    HTTP in/out only
  src/services/       validation, business rules, idempotency
  src/repositories/   all SQL (parameterised)
  src/middleware/     JWT auth, RBAC, error handler
  src/routes/         composition root
  src/seed.js         repeatable seed
  tests/              Jest + Supertest
frontend/src/
  api.js  context/AppContext.jsx  components/
```

## Deploy

**Option A: Render blueprint (backend + frontend):**
1. Push to GitHub. In Render choose **New → Blueprint** and select the repo (`render.yaml`).
2. Set `SEED_*_PASSWORD` on the API service. Deploy it and copy its URL.
3. On the static site set `VITE_API_URL` to that URL; redeploy it.
4. On the API set `CORS_ORIGINS` to the static site URL; redeploy.

**Option B: Railway/Render (API) + Vercel (UI):** API root dir `backend`, start `npm start`, env vars from `backend/.env.example`. Vercel root dir `frontend`, env `VITE_API_URL`.

> SQLite lives on the server disk. On free tiers the disk is ephemeral, so the API **auto-seeds on start when the DB is empty**, which is fine for a demo. For persistence, attach a disk or swap the repository layer to Postgres.

## Notes

- Ward numbers and grievances are **illustrative seed data**, not official figures.
- `GET` endpoints and `POST /grievances` are open; only the status update requires JWT + role, per the brief.
- No secrets are committed. `.env` is git-ignored and `.env.example` documents every variable.

## Submission

Email the repo link and live URL / screen recording to **bhavana.rane@strelema.com** with subject
`Stage 2 Full Stack Intern Assessment - [Your Full Name]`.

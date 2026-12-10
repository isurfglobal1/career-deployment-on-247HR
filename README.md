# ISurfGlobal careers API

Small Express + Mongoose (MongoDB Atlas) REST API. The static website reads published jobs from it, and
the `/admin` portal on the website manages them.

## Structure (layered)

```
src/
  config/        env validation (fail fast), db connection, constants
  routes/        URL -> controller wiring (+ per-route middleware)
  controllers/   HTTP in/out only
  services/      business rules (slugs, idempotent create, expired -> 410, login)
  repositories/  DATA LAYER: the only code that touches Mongoose; holds the read cache
  models/        Mongoose schemas
  validators/    zod schemas: strict, sanitising, reject unknown keys
  middlewares/   authenticate, validate, rate limits, db-ready, errors, cache headers
  utils/         AppError, cache, password (scrypt), jwt, sanitize, logger
scripts/         createAdmin.js, seedJobs.js
```

## Run locally

```powershell
cd backend
copy .env.example .env      # then fill in DB_KEY, JWT_SECRET, ALLOWED_ORIGINS, DEFAULT_APPLICATION_EMAIL
npm install
$env:ADMIN_EMAIL="you@example.com"; $env:ADMIN_PASSWORD="a long passphrase (12+ chars)"; npm run admin:create
npm run seed:jobs           # optional: imports the original Finance Assistant posting
npm run dev
```

## Environment variables (nothing is hardcoded)

| Variable | Purpose |
| --- | --- |
| `DB_KEY` | MongoDB Atlas connection string (use a user with readWrite on one database only) |
| `JWT_SECRET` | 32+ chars; signs admin tokens. Rotating it logs everyone out |
| `JWT_EXPIRES_IN` | Token lifetime, default `2h` |
| `ALLOWED_ORIGINS` | Exact website origins (include `www` and non-`www` if both exist) |
| `DEFAULT_APPLICATION_EMAIL` | Used when a job is created without one |
| `TRUST_PROXY_HOPS` | Proxies in front of the app (1 on most hosts) so rate limits see real IPs |
| `CACHE_TTL_SECONDS` | In-memory cache for public reads (0 = off). Cleared on every write |
| `PORT`, `NODE_ENV` | Standard |

## API

Responses are `{ "data": ... }`; errors are `{ "error": { "code", "message", "details?", "requestId" } }`.

- `GET /health` -> `{ status, ready }` (use it to wake the server; `ready` = database connected)
- `GET /api/v1/jobs`, `GET /api/v1/jobs/:slug` (published only; expired -> `410`, draft/missing -> `404`)
- `POST /api/v1/auth/login`
- Admin (Bearer token): `GET|POST /api/v1/admin/jobs`, `GET|PUT|DELETE /api/v1/admin/jobs/:id`,
  `PATCH /api/v1/admin/jobs/:id/status` (`draft` | `published` | `expired`)

While MongoDB is still connecting after a cold start, `/api/v1/*` answers `503` + `Retry-After`; the website retries.

## Deploying

**API (any Node host, free tier is fine):** set the env vars above, start command `npm start`.
In Atlas, allow the host's outbound IPs (free tiers usually need `0.0.0.0/0`).

**Website (Hostinger static hosting):**
1. In `frontend/`, set `VITE_API_URL=https://<your-api-host>` (https, no trailing slash) in
   `.env.production.local`, then `npm run build:static`.
2. Upload the *contents* of `frontend/.output/public` to `public_html`, including the hidden `.htaccess`
   (it serves the generic job page for new `/careers/<slug>` URLs and marks `/admin` as `noindex`).
   Upload `assets/` first, then the HTML files.
3. Optional hardening: enable the commented `Content-Security-Policy-Report-Only` line in `.htaccess`
   with your API origin, check the browser console, then switch it to enforcing.

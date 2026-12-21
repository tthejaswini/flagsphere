# FlagSphere

**Live:** https://theja.win/projects/flagsphere/

Feature flags and release governance. Turn features on or off without redeploying, roll them out to a share of users, target named users or groups, keep development, staging and production separate, and see who changed what.

**Try it:** open the live site and press **Try the demo**. No sign-up needed.

| | |
|---|---|
| Live app | https://theja.win/projects/flagsphere/ |
| API docs (Swagger) | https://web-utility-featureflags.onrender.com/docs |

The backend runs on Render's free plan, so the first request after a quiet period can take about 30 seconds.

## What it does

- **Flags:** boolean, string, number or JSON values, with a one-click on/off switch.
- **Gradual rollouts:** release to 5%, then 50%, then everyone. Each user is placed in a fixed bucket from a SHA-256 hash, so their answer never flickers.
- **Targeting:** serve a feature to named users or groups first.
- **Environments:** independent settings per environment, plus a side-by-side comparison.
- **Sandbox:** ask what any user would get and why, or run 50 made-up users to see how many a rollout reaches.
- **Analytics:** how often each flag is evaluated, by hour.
- **Audit log:** every change with the person, time and a before/after diff.
- **Cleanup:** finds flags that have been off or unchanged for over 30 days.

## How a decision is made

`POST /evaluate` checks rules in this order and stops at the first match:

1. Flag switched off → default value (`FLAG_DISABLED`)
2. User on the named list (`USER_WHITELIST_MATCH`)
3. User in a targeted group (`GROUP_TARGETING_MATCH`)
4. User inside the rollout percentage (`PERCENTAGE_ROLLOUT_MATCH`)
5. Environment override (`ENVIRONMENT_OVERRIDE`)
6. Otherwise the default value (`DEFAULT_FALLBACK`)

```bash
curl -X POST https://web-utility-featureflags.onrender.com/evaluate \
  -H 'Content-Type: application/json' \
  -d '{"flag_key":"checkout_v2_flow","environment":"production","user_context":{"user_id":"user_101"}}'
```

`/evaluate` and `/health` are public so your apps can call them. Everything else needs a login.

## Stack

FastAPI, SQLAlchemy, SQLite, Pydantic v2, JWT (python-jose) and bcrypt on the backend. React 18, Vite, React Router, Recharts and Lucide icons on the frontend. Redis is optional; without it the app uses an in-memory cache.

## Run it locally

```bash
# 1. API  (http://localhost:8000, docs at /docs)
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 2. Website  (http://localhost:3000)
cd frontend
npm install
npm run dev
```

The first start creates three environments, four example flags and a `demo` user (password `demo1234`). Copy `backend/.env.example` and `frontend/.env.example` to change settings.

## Tests

```bash
cd backend && pip install pytest httpx && pytest      # 36 API, safety and engine tests, throwaway database

# Browser smoke test: sign-up, login, toggle, rollout, sandbox, analytics, audit, phone menu
cd frontend && npm i -D playwright && npx playwright install chromium && node e2e/smoke.mjs && node e2e/create-flag.mjs
```

## Safety

- Keys must be lowercase letters, digits and `_ - .`, so they are safe in URLs, caches and analytics. A flag's default value must match its type, and rule values are checked.
- Login, sign-up and `/evaluate` are rate limited per client address.
- Unknown flags are never counted or cached, so nobody can fill memory with made-up names.
- Analytics show only real evaluations. Nothing is ever invented.
- A ready-made GitHub Actions workflow is in `docs/github-actions-ci.yml`. To switch it on, move it to `.github/workflows/ci.yml` (pushing a workflow file needs a token or login with workflow permission).

## Deploying

- **Backend (Render):** `render.yaml` sets it up. It generates `JWT_SECRET_KEY` and limits browser access with `CORS_ORIGINS`. Add your site's address there.
- **Frontend:** `npm run build` then upload `frontend/dist`. Set `VITE_API_URL` to the API address when building. If the site lives under a path, also set `VITE_BASE_PATH`, and make sure the host sends unknown paths under it to `index.html`.
- SQLite on Render's free plan is wiped when the service restarts. The example data and the demo user are recreated at start-up, but accounts you registered are not. Use a PostgreSQL `DATABASE_URL` to keep them.

## Project layout

```
backend/app/
  core/       settings, database, login tokens, Redis wrapper
  models/     database tables
  routers/    HTTP endpoints (flags, targeting, evaluate, audit, ...)
  services/   the decision engine, audit, cache, analytics, cleanup
backend/tests/
frontend/src/
  pages/      one file per screen
  components/ sidebar, top bar, login layout
  api.js      every call to the API
  lib.js      small shared helpers
frontend/e2e/ browser smoke test
```

*Built as part of an Infosys internship project, 2026.*

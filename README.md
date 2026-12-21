# 🚩 FlagSphere — Feature Flag Management & Release Governance System

## 🌐 Live Demo

| Service | URL |
|---|---|
| **🖥️ Frontend (Live)** | https://frontend-rho-six-lg1cvha1z0.vercel.app |
| **⚙️ Backend API** | https://web-utility-featureflags.onrender.com |
| **📖 API Docs (Swagger)** | https://web-utility-featureflags.onrender.com/docs |
| **📦 GitHub Repo** | https://github.com/tthejaswini/web-utility-featureflags |

> ⚠️ **Note:** Backend runs on Render's free tier — it may take **~30 seconds** to wake up after inactivity. Wait a moment and try again if login is slow.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Backend** | FastAPI, SQLAlchemy ORM, SQLite, Pydantic V2 |
| **Auth** | JWT Bearer Tokens, bcrypt password hashing |
| **Frontend** | React.js (Vite), React Router v6, Recharts, Lucide Icons |
| **Caching** | Redis (falls back to in-memory if unavailable) |
| **Deployment** | Vercel (frontend) + Render (backend) |

---

## 🚀 Quick Start (Local Development)

### 1. Clone the repo
```bash
git clone https://github.com/tthejaswini/web-utility-featureflags.git
cd web-utility-featureflags
```

### 2. Start Backend
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
- API: `http://localhost:8000`
- Swagger Docs: `http://localhost:8000/docs`

### 3. Start Frontend
```bash
cd frontend
npm install
npm run dev
```
- App: `http://localhost:3000`

---

## ⚡ Core Features

- 🚩 **Feature Flag Management** — Create/toggle boolean, string, number, JSON flags instantly
- 🎯 **Smart User Targeting** — Whitelist specific users or groups (beta testers, premium users)
- 📈 **Gradual Rollouts** — Deterministic % rollouts using SHA-256 hash (no flickering)
- 🌐 **Multi-Environment** — Dev / Staging / Production with independent overrides
- 📋 **Full Audit Trail** — Every change logged with actor, timestamp, and JSON diff
- 📊 **Usage Analytics** — Flag evaluation counts and environment distribution charts
- 🧹 **Tech Debt Cleanup** — Surface stale/fully-rolled-out flags automatically
- 🔐 **Auth System** — Register/Login with JWT, change password, profile settings

---

## ⚙️ Evaluation Priority Engine

When calling `POST /evaluate`, rules fire in this order:

1. `FLAG_DISABLED` — returns default if flag is off
2. `USER_WHITELIST_MATCH` — explicit user ID match
3. `GROUP_TARGETING_MATCH` — group membership match
4. `PERCENTAGE_ROLLOUT_MATCH` — deterministic SHA-256 bucket
5. `ENVIRONMENT_OVERRIDE` — per-environment override value
6. `DEFAULT_FALLBACK` — flag's default value

---

## 📁 Project Structure

```
web-utility-featureflags/
├── backend/
│   ├── app/
│   │   ├── core/        # DB, auth, config
│   │   ├── models/      # SQLAlchemy models
│   │   ├── routers/     # API route handlers
│   │   ├── schemas/     # Pydantic schemas
│   │   └── services/    # Business logic + SDK
│   ├── tests/
│   ├── requirements.txt
│   └── Procfile
├── frontend/
│   ├── src/
│   │   ├── components/  # Navbar, Sidebar
│   │   ├── pages/       # All page components
│   │   └── api.js       # API client
│   └── vercel.json
├── render.yaml
└── README.md
```

---

## 🔑 Getting Started on the Live Site

1. Open **https://frontend-rho-six-lg1cvha1z0.vercel.app**
2. Click **"Create Account"** — register with any username, email & password
3. Sign in → access the full dashboard
4. Create feature flags, set targeting rules, view analytics & audit logs

---

*Built as part of Infosys Internship Project · 2026*

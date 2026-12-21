# Learning guide: how FlagSphere works

Read this with the code open. Each section says which file to look at and what to look for. Try each idea in the running app first, then read the code that does it.

## 1. The big idea

Companies don't ship a new feature to everyone at once. They hide it behind a **flag**, an on/off switch stored in a database, and the app asks the server "is this feature on for this user?" every time.

That gives three powers:

1. **Switch off fast.** If a release breaks something, flip the flag. No new deployment.
2. **Roll out slowly.** Give it to 5% of users, watch, then 50%, then everyone.
3. **Test in production.** Show it to staff or beta testers first.

FlagSphere is the control room for this: you manage flags, and your apps call `POST /evaluate` to get an answer.

## 2. The map

```
Browser (React)  ──fetch──▶  FastAPI  ──SQLAlchemy──▶  SQLite
 frontend/src                backend/app                 feature_flags.db
```

- The browser never touches the database. It only talks to the API in `frontend/src/api.js`.
- The API checks the login, runs the logic, reads or writes the database and answers with JSON.

## 3. The database (`backend/app/models/models.py`)

| Table | What a row is |
|---|---|
| `Environment` | development, staging or production |
| `Flag` | a feature switch: key, type, default value, on/off, owner |
| `TargetingRule` | "for this flag, in this environment, do X" (named users, groups, a percentage) |
| `AuditLog` | one change: who, when, what, before and after |
| `User` | an account (password stored as a bcrypt hash, never the password) |
| `EvaluationAnalytics` | how many times a flag was asked for, per hour |

A rule belongs to one flag **and** one environment. That is why a flag can be at 75% in development and 35% in production.

## 4. The decision engine (`backend/app/services/evaluation.py`)

This is the heart of the project, about 100 lines. Read `evaluate_flag` top to bottom. It checks, in order, and stops at the first answer:

1. Flag off → default value
2. User on the named list
3. User in a targeted group
4. User inside the rollout percentage
5. Environment override
6. Default value

**The rollout trick** is `calculate_rollout_bucket`. It hashes `"user_id:flag_key"` with SHA-256 and takes the result modulo 100, giving a number from 0 to 99. A user is "in" a 30% rollout when their number is below 30.

Why a hash and not a random number?

- The same user always gets the same bucket, so the feature doesn't flicker on and off between visits.
- When you raise 30% to 50%, everyone who already had it keeps it. People are only added.
- Different flags use different buckets, so the same unlucky users aren't always first.

Try it: the landing page slider and the Sandbox's "Try 50 users" button show exactly this.

## 5. The API (`backend/app/routers/`)

One file per topic. Each function is an HTTP endpoint:

```python
@router.post("/{key}/toggle")
def toggle_flag(key: str, current_user = Depends(get_current_user), db = Depends(get_db)):
```

- `Depends(get_db)` hands the function a database session and closes it afterwards.
- `Depends(get_current_user)` rejects the request with 401 unless it carries a valid login token.
- In `main.py`, `/evaluate`, `/health` and `/auth/*` are public and every other router is wrapped with the login requirement. One line protects them all.

Open http://localhost:8000/docs to try every endpoint from a web page. FastAPI builds that page from your code.

## 6. Login (`backend/app/core/auth.py`)

1. **Register:** the password goes through `bcrypt`, which is slow on purpose and salted, and only the hash is saved.
2. **Login:** the server checks the password against the hash and returns a **JWT**, a signed string like `xxxxx.yyyyy.zzzzz` that says "this is user demo, valid until 6 pm".
3. **Every later request** sends `Authorization: Bearer <token>`. The server checks the signature with `SECRET_KEY`. Nobody can forge a token without that key.

The frontend keeps the token in `localStorage` and `api.js` attaches it to every call. If the server answers 401 (expired, or the server restarted with a new key), `api.js` clears it and sends you to the login page.

**Audit honesty:** the audit log records the actor from the login token, never from a value in the URL. A test (`test_actor_cannot_be_spoofed_from_the_url`) checks this. Earlier versions let the caller type any name.

## 7. The frontend (`frontend/src/`)

- `App.jsx` decides what you see: no token → landing, login, register. A token → the app shell (sidebar, top bar, and the page for the current address).
- `pages/` has one file per screen. Each uses `useState` for what it shows and `useEffect` to load data when it opens.
- `components/Sidebar.jsx` is a fixed column on desktop and a sliding drawer on phones. The switch is one CSS media query in `index.css` (`@media (max-width: 860px)`).
- `index.css` holds the colours as CSS variables (`--bg-card`, `--accent`). Dark mode is just a second set of values under `[data-theme="dark"]`, so no component needs to know about it.
- **Optimistic update:** when you click a switch, `FlagsPage.handleToggle` flips it on screen first, then tells the server, and re-loads only if the server fails. That is why it feels instant.

## 8. Tests

`backend/tests/` has 36 tests. `conftest.py` points the app at a throwaway database before it starts, so tests never touch real data.

Two real bugs were found by writing tests:

- The rollout endpoint stored `"true"` (text) instead of `true`, so a 100% rollout didn't serve everyone. Fixed with `_parse_value` in `targeting.py`.
- The analytics button crashed whenever Redis wasn't running, which is always on the free host.

`frontend/e2e/smoke.mjs` drives a real browser through sign-up, login, a toggle, a rollout, the sandbox, analytics, the audit log and the phone menu.

**Making it safe to expose.** `/evaluate` has to be public so apps can call it, which means strangers can too. Three small defences:

1. **Validation** (`schemas/schemas.py`): reject keys like `a:b` or `a/b` that would confuse URLs and caches, and check each rule's value. Bad input becomes a clear 422 instead of corrupt data.
2. **Rate limiting** (`core/ratelimit.py`): at most N requests per minute per address, so passwords can't be guessed quickly.
3. **No unbounded memory:** answers for flags that don't exist aren't cached or counted. Otherwise a script could invent a million flag names.

Writing the test for point 3 uncovered another bug: the analytics endpoint used to invent sample numbers when a flag had no data. Never show made-up data as if it were real.

## 9. Exercises

1. Add a flag type `"string"` rollout: serve `"blue"` or `"green"` by bucket. Start in `evaluation.py`.
2. Add an endpoint that lists the 10 most recent audit entries. Copy the pattern in `routers/audit.py`.
3. Make the Overview show the flags that changed this week. All the data is already loaded in `DashboardPage.jsx`.
4. Add a test that a disabled flag ignores its whitelist. Copy `test_whitelist_rule_and_delete`.
5. Move the database to PostgreSQL by changing only `DATABASE_URL`. What breaks?

## 10. Words to know

| Word | Meaning |
|---|---|
| Feature flag | A switch in the database that controls a feature |
| Rollout | Releasing to a growing share of users |
| Environment | A separate copy of the setup: development, staging, production |
| Evaluation | Asking "what does this user get for this flag?" |
| Audit log | A permanent record of who changed what |
| JWT | A signed login token |
| ORM | SQLAlchemy: use Python classes instead of writing SQL |
| CORS | The browser rule about which websites may call which API |
| Optimistic update | Show the result first, confirm with the server after |

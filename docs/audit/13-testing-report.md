# 13 — Testing & Quality Report

**Environment:** Node.js / Linux container, no live MongoDB server running.  
**Every result below was directly executed and observed — nothing is assumed.**

---

## 1. Test Execution Summary

| Check | Command | Exit / Result | Details |
|---|---|---|---|
| **Frontend production build** | `compile_applet` (`npm run build --workspace=@aroha/client`) | **PASS** | Vite built `client/dist/` cleanly. |
| **Frontend lint** | `npm run lint:client` | **PASS** | 0 errors, 0 warnings (notice: React version not set in `eslint-plugin-react` settings). |
| **Frontend unit tests** | `npm --workspace=@aroha/client run test` | **PASS (39/39)** | 8 test files passed in 13.71s. Minor `act(...)` warnings emitted by `Student360.test.jsx`. |
| **Backend lint** | `npm run lint:server` | **FAIL (21 errors)** | Pre-existing `no-unused-vars` (20) and `no-inner-declarations` (1) across 11 files (`academic-catalogue/service.js`, `content-gaps/service.js`, and 9 test files). |
| **Backend unit/integration tests** | `npm --workspace=@aroha/server run test` | **FAIL (588 passed, 17 failed / 605)** | 45 passed test files, 4 failed test files (19.35s). See exact breakdown below. |
| **Backend module load & HTTP smoke test** | One-shot `node` script mounting `createApp()` | **PASS** | `/`, `/login` → `200 text/html`; `/health`, `/api/v1/health` → `200` (`database.connected: false`); `/api/v1/auth/me` → `401`; `/api/v1/catalogue/Subject` → `401`. |
| **Dependency security audit** | `npm audit --json` | **UNAVAILABLE** | Returned `ENOLOCK` because no `package-lock.json` exists. |
| **Live DB / E2E / Seed scripts** | `server/scripts/seed.js`, Playwright | **NOT EXECUTED** | No MongoDB instance available in container; no Playwright suite configured. |

---

## 2. Exact Server Test Failures (4 Files, 17 Tests)

1. **`tests/db.test.js` (1 failure):**
   - `calls mongoose.connect with the URI and options` — caused by our migration wrapper or mock call state inside `connectDB` (`server/src/config/db.js`). Needs review so `db.test.js` stays green while preserving offline safety.
2. **`tests/errorHandler.test.js` (3 failures):**
   - Expected `422`, `500`, `404` — received `200`.
   - **Root cause:** `server/src/app.js` mounts the `client/dist` `app.get('*', ...)` SPA fallback **inside** `createApp()` (added during migration). Because `errorHandler.test.js` attaches `/test-error` and `/test-unexpected` *after* `createApp()`, the catch-all intercepts them and serves `index.html` (`200`).
   - **Fix:** Move static/SPA fallback mounting out of `createApp()` into `server/src/server.js`.
3. **`tests/security/idor.test.js` (collection error — failed to load):**
   - `Error: Failed to load url bcrypt (resolved id: bcrypt)` — test imports `bcrypt` directly, which was swapped to `bcryptjs` in `server/package.json` during migration.
4. **`tests/security/csrf-cors-cookie.test.js` (13 failures):**
   - Cookie security, CORS, CSRF, and Helmet header tests all failed. Likely caused by `bcrypt` import resolution or test setup interacting with Helmet/CORS changes in `app.js`. Needs individual inspection once `bcrypt` → `bcryptjs` is updated across test files.

---

## 3. Why Client Tests Passed Despite Major Bugs

All 8 client test files (`HomePage.test.jsx`, `StudentTopicReader.test.jsx`, `Student360.test.jsx`, `analytics.test.jsx`, `ChapterTopicBrowser.test.jsx`, `TheoryBlock.test.jsx`, `SubjectCatalogue.test.jsx`, `ContentGaps.test.jsx`) mock `api.js` responses directly. As a result, they never caught:
- Missing `Authorization: Bearer` header in `api.js` / `AuthContext.jsx`.
- Missing `/super-admin` parent route in `App.jsx`.
- Unpopulated `assignment.subjectId` in `OperatorDashboard.jsx`.
- Missing `requireAuth` middleware on `/api/v1/catalogue`.
- Real Zod validation errors in `PyqLibraryPage.jsx` and `TopicEditor.jsx`.

---

## 4. Cleanup Needed

- Remove 5 leftover `.bak` files in `server/tests/security/`.
- Fix ESLint errors (21) in `server/` and set React version in `client/.eslintrc.cjs`.
- Generate and commit a lockfile for reproducible builds and `npm audit`.

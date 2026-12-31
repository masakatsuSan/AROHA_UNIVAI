# 01 — Repository Inventory

**Project:** AROHA (topic-first academic learning platform, MAKAUT engineering pilot)  
**Architecture:** JavaScript MERN modular monolith (`client/` React + Vite SPA, `server/` Express + Mongoose API), configured as npm workspaces in root `package.json`.  
**Inspection scope:** Full repository tree (`find`), root/client/server manifests, all 5 server modules, shared server utilities, client routing/context/components, all 41 client page files, key specification docs, and test execution outputs.

---

## 1. Root & Configuration

| Path | Responsibility | Status | Notes |
|---|---|---|---|
| `/package.json` | npm workspaces root (`client`, `server`) and unified scripts (`dev`, `build`, `start`, `lint`, `test:server`) | Working (migrated) | Single-process build + Express serve on port 3000 (`0.0.0.0`). |
| `/.env.example` | Documents all server `process.env.*` keys | Created during migration | No `.env` file present in repo. |
| `/AGENTS.md` | Engineering and product rules for AI coding agents | Authoritative | Locks MERN/JS, topic-first path, immutable published versions, server-side scope checks. |
| `/AROHA_ENGINEERING_MASTER_SPEC.md` | Broad baseline master specification | Present (not fully read line-by-line) | Split into `docs/` contracts. |
| `/FILE_INDEX.md` | Repository file index | Present (not audited line-by-line) | Needs check against added `docs/audit/` files. |
| `/scripts/` | `backup.sh`, `restore.sh`, `load-test.js`, `monitoring.js` | Present (not executed) | External infra/DB tools; untested in sandbox. |

---

## 2. Backend (`server/`)

| Path | Responsibility | Dependencies / Imports | API / DB Interactions | Status | Problems Found |
|---|---|---|---|---|---|
| `server/src/server.js` | Process entry, env defaults, DB connect, HTTP listen on `0.0.0.0:3000`, graceful shutdown | `dotenv`, `crypto`, `app.js`, `config/db.js`, `config/index.js` | Connects MongoDB in background | Working (migrated) | Generates ephemeral JWT/session secrets when `.env` unset (sessions reset on restart). |
| `server/src/app.js` | Express app factory, middleware stack, route mounting, static `client/dist` serving | `express`, `cors`, `helmet`, `cookie-parser`, `pino-http`, all 5 module routers | Mounts `/health`, `/api/v1/health`, `/api/v1/{catalogue,auth,analytics,student360,content-gaps}` | Broken (auth wiring) + SPA fallback ordering | Does NOT mount `auth/policies.js#requireAuth` on `/api/v1/catalogue`. SPA fallback inside `createApp()` intercepts test routes registered after `createApp()`. |
| `server/src/config/index.js` | Zod env schema (`MONGODB_URI`, `JWT_*`, `SESSION_SECRET`, `PORT`, `CLIENT_ORIGIN`) | `zod` | None | Working | `server.js` supplies defaults before loading; `index.js` remains strict. |
| `server/src/config/db.js` | Mongoose connect/disconnect/health helpers | `mongoose` | `mongoose.connect` with `bufferCommands: false` | Working (offline-safe) | `catch` swallows connection failure (breaks `db.test.js` expectation if test checks rejection). |
| `server/src/middleware/errorHandler.js` | Request ID, structured JSON error response, 404 handler, offline DB fallback | None | None | Working | Returns `401` on `/api/v1/auth/me`, empty array/object on offline GETs, `503` on offline writes. |
| `server/src/middleware/securityHeaders.js` | `Permissions-Policy` header | None | None | Working | Duplicates Helmet `permissionsPolicy` config. |
| `server/src/shared/errors/AppError.js` | Operational error class | None | None | Working | Several services throw plain `new Error()` with `.statusCode` instead of `AppError`. |
| `server/src/shared/modelConventions.js` | `STATUS_ENUMS`, `baseSchemaFields`, `statusField`, `updatedAtMiddleware` | `mongoose` | Schema helper | Partially used | `updatedAtMiddleware` is defined but rarely attached to schemas. |
| `server/src/shared/storage/storage.js` | Local filesystem upload storage + in-memory signed URL store | `crypto`, `fs/promises`, `path` | Local disk (`storage/uploads`) | Fragile / Security risk | Missing path-traversal boundary check; allows `image/svg+xml`; in-memory `Map` loses tokens on restart. |
| `server/src/shared/cache/cache.js` | In-memory cache helper | None | Used by `academic-catalogue/service.js` | Partially used | `CACHE_TTL_MS` unused in `academic-catalogue/service.js`. |
| `server/scripts/seed.js` | Idempotent catalogue seeder | `config/db.js`, catalogue models | Upserts 8 catalogue entities | Untested (no MongoDB) | Requires `seed.example.json` input and live MongoDB. |
| `server/scripts/validate.js` / `db-check.mjs` | Seed validation and DB check scripts | — | — | Untested | Not run against live DB. |

### Backend Feature Modules (`server/src/modules/`)

| Module | Files | Responsibility | Status | Key Issues |
|---|---|---|---|---|
| `auth/` | `index, routes, controller, service (792L), models (269L), policies (113L), validators (115L)` | Registration, login, JWT/refresh sessions, email verification, password reset, operator invitations, subject assignments, audit logs, student onboarding profile | **Broken / Critical security flaws** | Public `role` escalation; `getCurrentUser` `.lean().toSafeObject()` crash; refresh route requires valid access token; raw tokens returned in API JSON; `createAssignment` uses `req.user.id` instead of target operator; duplicate Mongoose indexes. |
| `academic-catalogue/` | `index, routes (164L), controller (961L), service (2622L), models (654L), policies (34L), validators (492L)` | 18 Mongoose models covering institution hierarchy, offerings, units/chapters/topics, versioned theory, PYQs, mappings, uploads, progress, bookmarks, content reports, search | **Broken (route auth) + Schema bugs** | `policies.js#requireAuth` never verifies JWT (all ~50 routes return 401); `unitSchema` lacks `slug`; `subjectOfferingSchema` lacks `status`; `pyqSchema` lacks `subjectId`; dual PYQ mapping (`topicMappings` array + `PYQTopicMapping` model); N+1 queries; `containsUnsafeHtml` math-strip XSS bypass; monolithic 2,622-line `service.js`. |
| `analytics/` | `index, routes (18L), controller (77L), service (75L), models (70L), validators` | Event ingestion, event listing, aggregate summary | Implemented (client mismatch) | Client sends `route_changed` (not in `ANALYTIC_EVENTS` enum) without `Authorization: Bearer`. |
| `student360/` | `index, routes (25L), controller (72L), service (176L), models (36L), validators` | Audited super-admin inspection of individual student profile/progress/events/bookmarks/reports | **Broken (crash)** | `service.js:42,85` calls `.toSafeObject()` on `.lean()` result → runtime `TypeError`. |
| `content-gaps/` | `index, routes (65L), controller (212L), service (393L), models (6L), validators` | Computed reports for missing theory, missing PYQs, unverified PYQs, broken mappings, no-result searches, feedback, operator quality | **Partially broken** | Wrong pagination (`total: items.length` after in-memory filter); queries non-existent `PYQ.subjectId`; `getGapSummary` drops `actor` on nested calls; routes lack `requireRole` middleware. |

---

## 3. Frontend (`client/`)

### Core Shell, Context & Utilities

| Path | Responsibility | Status | Issues |
|---|---|---|---|
| `client/src/main.jsx` | React root mount + `AuthProvider` | Working | — |
| `client/src/App.jsx` | All React Router routes (public, student, ops, super-admin) | **Broken routing** | Super-admin routes lack parent `path="/super-admin"` prefix (`/super-admin` 404s; child routes collide with `/` and `/subjects`). Missing `/app/onboarding`, `/ops/topics/new`, `/super-admin/subjects/:code`, `/forgot-password`, `/reset-password`. |
| `client/src/api.js` | Fetch wrapper for `/api/v1/*` | **Broken auth** | Never attaches `Authorization: Bearer <token>`; only sends `credentials: 'include'`. |
| `client/src/contexts/AuthContext.jsx` | Auth state (`user`, `loading`, `login`, `register`, `logout`, `refresh`) | **Broken auth** | Discards `accessToken` returned by `/auth/login` and `/auth/refresh`; never sends Bearer header. |
| `client/src/analytics.js` | Client analytics tracker + engagement flush | **Broken auth & event** | Sends cookie-only POSTs (no Bearer token) and fires invalid `route_changed` event. |
| `client/src/components/ProtectedRoute.jsx` | `useSession`, `ProtectedRoute`, `PublicRoute`, `RoleRoute`, `OperatorGuard` | Broken interaction | `useSession` triggers `POST /auth/refresh` even for unauthenticated visitors on `/login` and `/register`. |
| `client/src/components/LayoutRoutes.jsx` | `StudentLayout` shell with sticky header + mobile nav | Broken active state | `navLinkClass(isActive)` receives `{ isActive }` object → every nav link permanently highlighted active. |
| `client/src/components/StudentShell.jsx` | Alternative student sidebar shell | **Orphan / Duplicate** | Never imported in `App.jsx`. |
| `client/src/components/TheoryBlock.jsx` | Renders structured theory blocks (`objectives`, `concept`, `formula`, etc.) | Incomplete | Strips math delimiters and renders raw LaTeX in `<code>` instead of KaTeX; `figure` block renders empty dashed box. |

### Pages (`client/src/pages/` — 41 files excluding tests)

- **Public / Auth (6):** `LandingPage.jsx` (static marketing), `LoginPage.jsx` (uses `useAuth().login`), `RegisterPage.jsx` (uses `useAuth().register`), `VerifyEmailPage.jsx` (`api.verifyEmail`), `PrivacyPage.jsx`, `TermsPage.jsx`, `NotFound.jsx`.
- **Student (11):** `HomePage.jsx` (404s `Promise.all` for un-onboarded students; links to `/subjects` for onboarding), `SubjectCatalogue.jsx`, `StudentSubjectOverview.jsx`, `UnitOverviewPage.jsx`, `ChapterTopicBrowser.jsx`, `StudentTopicReader.jsx` (stale `blocks.length`, no mark-complete / bookmark / PYQ link), `TopicPyqsPage.jsx`, `PyqLibraryPage.jsx` (sends empty `q: ''` → 400 validation error), `ProgressPage.jsx` (links to missing `/app/onboarding`), `BookmarksPage.jsx` (links to wrong `/app/subjects`), `ProfilePage.jsx` (fake form submit showing "Profile updated successfully").
- **Operator / Ops (6):** `OperatorDashboard.jsx` (crashes/broken URL `/ops/subjects/undefined` due to unpopulated `subjectId`), `SubjectWorkspace.jsx` (links to missing `/ops/topics/new`, no edit/PYQ/theory actions), `UnitEditor.jsx`, `ChapterEditor.jsx` (wrong redirect IDs), `TopicEditor.jsx` (missing theory block editor; missing `subjectId`/`displayOrder`; wrong redirects), `ContentGaps.jsx`.
- **Super Admin (11):** `SuperAdminDashboard.jsx` (broken `navClass(isActive)`, no mobile menu), `SuperAdminOverview.jsx` (static links only), `SuperAdminStudents.jsx` (stub notice), `SuperAdminOperators.jsx` (stub notice), `SuperAdminSubjects.jsx` (hardcoded fake table, dead links), `SuperAdminAnalytics.jsx` (hardcoded fake metrics), `SuperAdminContentGaps.jsx` (hardcoded fake numbers + emoji icons), `SuperAdminPermissions.jsx` (static roles + stub notice), `SuperAdminAuditLogs.jsx` (hardcoded fake logs + dead pagination/filters), `SuperAdminSettings.jsx` (static form + dead buttons), `Student360.jsx` (wired to API, fails due to backend `.lean().toSafeObject()` crash).
- **Orphan / Unused (2):** `ChapterOverviewPage.jsx` (never mounted in `App.jsx`; links to `/subjects/:id/units/:slug`), `PagePlaceholder.jsx` (never imported).

---

## 4. Tests & Leftover Files

- **Client tests:** 8 files in `client/src/**/*.test.jsx` (39 tests, all passing via Vitest).
- **Server tests:** 49 files in `server/tests/**/*.test.js` (605 tests: 588 passing, 17 failing — detailed in `13-testing-report.md`).
- **Leftover backup files:** 5 `.bak` files inside `server/tests/security/` (`audit-sensitive-data.test.js.bak`, `csrf-cors-cookie.test.js.bak`, `file-validation.test.js.bak`, `idor.test.js.bak`, `injection-xss.test.js.bak`).

---

## 5. High-Level Dependency Map

```text
Browser SPA (client/src/)
  ├── main.jsx → AuthContext.jsx (cookie-only; drops accessToken!)
  ├── App.jsx → StudentLayout (LayoutRoutes.jsx) | OperatorGuard | SuperAdminDashboard
  ├── api.js (cookie-only; no Bearer header!) ──▶ /api/v1/*
  └── analytics.js (cookie-only; invalid event) ──▶ /api/v1/analytics/events

Express API (server/src/app.js)
  ├── /health, /api/v1/health
  ├── /api/v1/auth          ──▶ auth/{routes,controller,service,models,policies}
  │                               └── imports catalogue models (Institution/College/Programme/Discipline/Batch/Curriculum)
  ├── /api/v1/catalogue     ──▶ academic-catalogue/{routes,controller,service,models,policies} [MISSING JWT verify middleware!]
  │                               └── dynamic await import('../auth/service.js') ×10 (circular dependency workaround)
  ├── /api/v1/analytics     ──▶ analytics/{routes,controller,service,models} (uses auth requireAuth)
  ├── /api/v1/student360    ──▶ student360/{routes,controller,service,models} (imports auth + catalogue + analytics models)
  ├── /api/v1/content-gaps  ──▶ content-gaps/{routes,controller,service} (imports catalogue + analytics + auth models)
  └── /* (SPA fallback)     ──▶ client/dist/index.html
```

## 6. What Could Not Be Inspected / Verified

- Live MongoDB database (none running in this environment; all DB-dependent runtime flows and `server/scripts/seed.js` could not be executed end-to-end).
- Every individual task ticket `docs/execution/tasks/AROHA-001.md` through `AROHA-030.md`, `docs/app-blocks/*.md`, and all 650+ lines of `server/src/modules/academic-catalogue/service.js` beyond function index and targeted inspections.
- Full line-by-line review of `AROHA_ENGINEERING_MASTER_SPEC.md` and `scripts/{backup,restore,load-test,monitoring}.*`.
- Browser-level visual verification against populated MAKAUT data.

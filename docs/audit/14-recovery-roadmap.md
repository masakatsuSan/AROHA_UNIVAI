# 14 — Prioritized Recovery Roadmap

**Status:** Audit complete. No destructive or major architectural changes have been applied.  
**Rule:** Changes touching authentication redesign, authorization boundaries, database schemas/migrations, or API breaking contracts require explicit owner approval before execution.

---

## Milestone 1 — Security & Auth Foundations (P0 — Requires Approval)

| ID | Priority | Task | Affected Files | Deps | Risk | Expected Result | Verification |
|---|---|---|---|---|---|---|---|
| REC-01 | **P0** | Lock public `/auth/register` to `role: 'student'` only (remove `role` from `registerSchema`). | `auth/validators.js`, `auth/service.js` | None | Low | Eliminates self-assigned `super_admin` escalation. | Auth regression test asserting `role: 'super_admin'` is ignored/rejected. |
| REC-02 | **P0** | Stop returning plaintext `verificationToken`, `resetToken`, and invitation `token` in HTTP JSON responses (gate behind test-only flag until email provider exists); add `.select('-token')` to `listInvitations`. | `auth/service.js` | None | Medium (manual dev flow needs console log or email stub) | Prevents account takeover via `/forgot-password`. | API test confirming tokens absent from JSON in dev/prod. |
| REC-03 | **P0** | Fix `.lean().toSafeObject()` crashes in `getCurrentUser` and `recordStudent360Access`. | `auth/service.js:320`, `student360/service.js:42,85` | None | Low | `/api/v1/auth/me` and `/api/v1/student360/access` return sanitized user JSON instead of 500. | Unit + route tests without mocks returning plain objects. |
| REC-04 | **P0** | Align client ↔ server auth token transport: keep `accessToken` in React memory (never `localStorage`), attach `Authorization: Bearer <token>` in `api.js`, `AuthContext.jsx`, and `analytics.js`; remove `requireAuth` from `POST /auth/refresh` (cookie-only refresh with Origin/CSRF check). | `auth/routes.js`, `client/src/api.js`, `client/src/contexts/AuthContext.jsx`, `client/src/analytics.js`, `client/src/components/ProtectedRoute.jsx` | Approval | Medium | Login, `/auth/me`, refresh, logout, and all authenticated API calls succeed. | End-to-end auth flow test + `curl`/Supertest test. |
| REC-05 | **P0** | Mount `auth/policies.js#requireAuth` on `/api/v1/catalogue` and enforce service-layer `checkScope()` on all operator write operations (`createEntity`, `updateEntity`, `reorderEntities`, theory writes). | `server/src/app.js`, `academic-catalogue/routes.js`, `academic-catalogue/service.js` | REC-04, Approval | Medium | Valid tokens access permitted routes; operators restricted strictly to assigned subjects. | Authorization regression tests across student, operator (own vs other subject), super_admin. |

---

## Milestone 2 — Routing, Test Baseline & Backend Correctness (P1)

| ID | Priority | Task | Affected Files | Deps | Risk | Expected Result | Verification |
|---|---|---|---|---|---|---|---|
| REC-06 | **P1** | Move `client/dist` static & SPA fallback from `createApp()` into `server/src/server.js`; update `bcrypt` → `bcryptjs` in `server/tests/security/*`; investigate `db.test.js` and `csrf-cors-cookie.test.js`; remove `.bak` files. | `server/src/app.js`, `server/src/server.js`, `server/tests/*` | None | Low | All 49/49 server test suites pass cleanly. | `npm --workspace=@aroha/server run test` passes 100%. |
| REC-07 | **P1** | Fix `errorHandler.js` `err.errorCode` vs `err.code` mismatch (or migrate services to `AppError`). | `server/src/middleware/errorHandler.js`, services | None | Low | Structured error codes preserved in JSON responses. | Test asserting `PROFILE_NOT_FOUND`, `INVALID_CREDENTIALS`, etc. |
| REC-08 | **P1** | Fix `SuperAdmin` route prefix (`path="/super-admin"`), `navLinkClass({ isActive })` in both shells, broken links (`/app/subjects`, `/app/onboarding`, `/ops/topics/new`, `/units/`), and add mobile drawer to `SuperAdminDashboard`. | `client/src/App.jsx`, `LayoutRoutes.jsx`, `SuperAdminDashboard.jsx`, `BookmarksPage.jsx`, `ProgressPage.jsx`, `ChapterOverviewPage.jsx` | None | Low | Zero 404 navigation links; accurate active nav states; mobile-usable Super Admin shell. | Route audit + responsive viewport check. |
| REC-09 | **P1** | Fix operator assignment endpoints (`createAssignment`/`revokeAssignment` take target `operatorId`; `listAssignments` populates `subjectId` and returns offering links) + fix `OperatorDashboard.jsx`, `TopicEditor.jsx`, `ChapterEditor.jsx` redirects and payloads. | `auth/controller.js`, `auth/service.js`, `OperatorDashboard.jsx`, `SubjectWorkspace.jsx`, `TopicEditor.jsx`, `ChapterEditor.jsx` | REC-05 | Medium | Operators see assigned subjects and can navigate/create/edit units, chapters, topics cleanly. | Integration test + manual workflow check. |
| REC-10 | **P1** | Harden `storage.js` (path-traversal boundary check, remove/sanitize `image/svg+xml`), restrict CORS when `CLIENT_ORIGIN` configured, add rate limit to `/invitations/accept`, revoke sessions on password reset, fix `containsUnsafeHtml` math-strip bypass. | `shared/storage/storage.js`, `app.js`, `auth/routes.js`, `auth/service.js`, `academic-catalogue/validators.js` | None | Low | Closes all remaining P1/P2 security findings. | Security unit tests. |
| REC-11 | **P1** | Fix `content-gaps/service.js` (`actor` passed in `getGapSummary`, server-side pagination before filter, fix `PYQ.subjectId` query) and add `requireRole` middleware on routes. | `content-gaps/{routes,service}.js` | REC-05 | Low | Operators cannot read global feedback/searches; pagination counts match reality. | `content-gaps` test suite expanded. |

---

## Milestone 3 — Database Schema Fixes (P1/P2 — Requires Approval)

| ID | Priority | Task | Affected Files | Deps | Risk | Expected Result | Verification |
|---|---|---|---|---|---|---|---|
| REC-12 | **P1** | Add `slug` + compound unique index to `Unit`; add `subjectId` to `PYQ` (or align query/index); fix `SubjectOffering` `status` indexes; fix `Bookmark` `refPath` casing; remove duplicate indexes & bogus `_modelType` index; make `OperatorInvitation` email index partial unique (`status: 'pending'`). | `academic-catalogue/models.js`, `auth/models.js` | Approval | Medium (index rebuild on live DB) | Schema invariants match queries and validators. | Schema tests + live MongoDB index check. |
| REC-13 | **P2** | Consolidate dual PYQ mapping (`PYQ.topicMappings[]` vs `PYQTopicMapping`) to single source of truth; standardize `timestamps` / `updatedAtMiddleware`. | `academic-catalogue/{models,service}.js` | Approval, REC-12 | High (data migration if existing records) | Eliminates mapping drift and deduplication bugs. | PYQ mapping test suite. |
| REC-14 | **P2** | Fix `HomePage` 404 handling for un-onboarded students, `PyqLibraryPage` empty-query validation error, `analytics.js` `route_changed` event, and `StudentTopicReader` stale `blocks.length` + link to PYQs + mark-complete + bookmark. | `HomePage.jsx`, `PyqLibraryPage.jsx`, `StudentTopicReader.jsx`, `analytics.js`, `analytics/models.js` | REC-04 | Low | Complete student learning loop works seamlessly. | Client tests + live journey test. |

---

## Milestone 4 — Missing Core Workflows & Honest Admin Console (P1/P2)

| ID | Priority | Task | Affected Files | Deps | Risk | Expected Result | Verification |
|---|---|---|---|---|---|---|---|
| REC-15 | **P1** | Build Student Onboarding wizard (`/app/onboarding`) calling `submitOnboarding` / `updateOnboarding` with cascading catalogue selectors. | New `OnboardingPage.jsx`, `App.jsx` | REC-04, REC-05 | Low | New students can complete academic profile end-to-end. | UI + API test. |
| REC-16 | **P1** | Build Operator Theory Block Editor (`/ops/topics/:topicId/content`), PYQ CRUD & topic mapper, and Review Queue UI. | New editor pages, `App.jsx`, `SubjectWorkspace.jsx` | REC-09 | Medium | Operators can author, version, review, and publish verified content. | Full CMS workflow test. |
| REC-17 | **P2** | Add admin user/operator list APIs and replace all hardcoded mock data in `SuperAdmin{Students,Operators,Subjects,Analytics,ContentGaps,Permissions,AuditLogs,Settings}.jsx` with live APIs or honest empty states; remove fake `ProfilePage` submit. | `auth/{routes,controller,service}.js`, `SuperAdmin*.jsx`, `ProfilePage.jsx` | REC-04, REC-11 | Low | Zero fabricated numbers or dead controls anywhere in the app. | API + UI verification. |
| REC-18 | **P2** | Install and wire `katex` in `TheoryBlock.jsx` + real figure image rendering using verified uploads. | `client/package.json`, `TheoryBlock.jsx` | Approval (new dep) | Low | Engineering formulas render as properly typeset math. | Visual & component test. |

---

## Milestone 5 — Design Recovery & Polish (P2/P3)

| ID | Priority | Task | Affected Files | Deps | Risk | Expected Result | Verification |
|---|---|---|---|---|---|---|---|
| REC-19 | **P2** | Reconcile `docs/modules/DESIGN_SYSTEM.md` with approved editorial direction (pale blue-white + electric blue + serif display/sans UI, no gratuitous 3D) and implement CSS tokens & fonts. | `DESIGN_SYSTEM.md`, `client/index.html`, `client/src/index.css`, `tailwind.config.js` | Approval | Low | Unified, calm editorial design system. | Cross-viewport visual QA. |
| REC-20 | **P2** | Apply `11-design-recovery-plan.md`: remove orphan `StudentShell.jsx` & `PagePlaceholder.jsx`, fix `TheoryBlock` visual density, redesign Student Reader, Operator CMS, Super Admin tables, and Landing Page. | `client/src/**` | REC-14–19 | Low | Cohesive, non-generic academic product UI. | Mobile (360–390px) & desktop QA. |
| REC-21 | **P3** | Fix remaining 21 ESLint errors in `server/`, refactor monolithic `academic-catalogue/service.js` into focused sub-services, eliminate N+1 queries and circular dynamic imports, remove `act(...)` warnings in `Student360.test.jsx`, add `package-lock.json`. | `server/src/**`, `server/tests/**`, `client/src/**` | REC-06–20 | Low | Clean lint, maintainable modules, fast queries. | `npm run lint`, full test suite, build. |

---

## Recommended Immediate Next Step (Requesting Approval)

Before executing any code changes, please confirm approval to proceed with:
1. **Batch 1 (Milestone 1 — REC-01 to REC-05):** Security & auth fixes (locking `/auth/register` role, stopping raw token leaks, fixing `.lean().toSafeObject()` crashes, aligning in-memory Bearer token + cookie refresh flow, mounting `requireAuth` on `/api/v1/catalogue` with service-layer scope checks).
2. **Design & Schema decisions (`04-source-of-truth.md`):**
   - Confirm keeping **editorial pale blue-white + electric blue + serif/sans** (no gratuitous 3D) as superseding `DESIGN_SYSTEM.md`.
   - Confirm consolidating PYQ mapping onto **`PYQTopicMapping`** (deprecating `PYQ.topicMappings[]`).
   - Confirm auth transport (**in-memory Bearer access token + httpOnly refresh cookie**).

# 12 — User Journey Audit

**Verification basis:** Static end-to-end trace of routes, components, API client calls, server routes, controllers, services, and schemas + live HTTP smoke test against Express (no MongoDB running in sandbox). **No DB-backed journey is claimed as runtime-verified.**

---

## 1. Student Journey

| Step | Action | Status | Evidence / Blocker |
|---|---|---|---|
| 1 | Open `/` | **Works (static)** | Returns `200 text/html`; `LandingPage.jsx` renders cleanly. |
| 2 | Register or log in (`/register`, `/login`) | **Broken** | Login succeeds on backend (when DB online) and returns `accessToken` + refresh cookie, **but `AuthContext.jsx` drops `accessToken`**, so subsequent `/auth/me` fails with 401. Public `register` also allows `role` escalation (SEC-01) and leaks `verificationToken` (SEC-02). |
| 3 | Complete academic onboarding | **Missing UI / Broken** | No onboarding page exists. `HomePage.jsx:80` sends students to `/subjects`; `ProgressPage.jsx:75` sends them to 404 `/app/onboarding`. `HomePage.jsx:19` `Promise.all` fails on 404 `getOnboardingProfile`. |
| 4 | Access student dashboard (`/app`) | **Broken** | Blocked by 401 on `/auth/me`, 401 on `/catalogue/subject-offerings/applicable`, 401 on `/catalogue/resume`, and 404 on un-onboarded profile. |
| 5 | Navigate to subjects (`/subjects`) | **Broken** | `/api/v1/catalogue` lacks JWT auth middleware (100% 401). Also `BookmarksPage.jsx:106` links to 404 `/app/subjects`. |
| 6 | Open subject → unit → chapter | **Broken** | Blocked by catalogue 401. `Unit` schema lacks `slug` so slug-based resolution fails. Orphan `ChapterOverviewPage.jsx` uses wrong `/units/` path. |
| 7 | Open topic & study theory | **Broken / Incomplete** | Blocked by catalogue 401. `TheoryBlock.jsx` renders raw LaTeX in `<code>` (no KaTeX) and empty dashed box for figures. Stale `blocks.length` analytics bug. |
| 8 | Open topic-specific PYQs | **Broken / Unreachable from reader** | `StudentTopicReader.jsx` never links to `/pyqs` sub-route (`TopicPyqsPage.jsx`). `PyqLibraryPage.jsx` sends empty `q: ''` causing 400 validation error. |
| 9 | Navigate to prev/next topic | **Works (code trace)** | `StudentTopicReader.jsx:116-196` computes `prevTopic`/`nextTopic` from chapter catalog (blocked by catalogue 401). |
| 10 | Check learning progress & resume | **Incomplete / Broken** | `api.saveProgress()` is never called anywhere in the frontend, so progress never updates during study! |
| 11 | Bookmarks | **Broken** | Empty state links to 404 `/app/subjects`; `Bookmark` schema `refPath` casing mismatch. |

---

## 2. Operator (Admin) Journey

| Step | Action | Status | Evidence / Blocker |
|---|---|---|---|
| 1 | Log in as operator | **Broken** | Same Bearer token drop + `/auth/me` `.lean().toSafeObject()` crash. |
| 2 | Access operator dashboard (`/ops`) | **Broken** | `OperatorDashboard.jsx` calls `api.listAssignments()`, which returns unpopulated `subjectId` strings; link renders as `/ops/subjects/undefined` (`OperatorDashboard.jsx:67`). |
| 3 | Open subject workspace (`/ops/subjects/:subjectOfferingId`) | **Broken** | Receives `subjectId` instead of `subjectOfferingId` (and `undefined` from dashboard). |
| 4 | Manage units, chapters, topics | **Broken** | Links to missing `/ops/topics/new`. `TopicEditor.jsx` omits `subjectId`/`displayOrder` and redirects to `undefined`/`chapterId`. `ChapterEditor.jsx` redirects to `unitId`. Server lacks `checkScope` in generic CRUD write services. |
| 5 | Add / edit structured theory | **Missing UI** | `/ops/topics/:topicId/content` renders `TopicEditor.jsx` (metadata form only). No block editor exists. |
| 6 | Add / edit / map PYQs | **Missing UI** | Backend APIs exist; zero operator UI exists. |
| 7 | Submit / review / publish content | **Missing UI** | Backend workflow APIs exist; zero operator/admin review queue UI exists. |
| 8 | Verify students see published content | **Untestable / Blocked** | End-to-end blocked by auth, catalogue 401, missing editors, and no live MongoDB. |

---

## 3. Super Admin Journey

| Step | Action | Status | Evidence / Blocker |
|---|---|---|---|
| 1 | Log in as super_admin | **Broken** | Same auth token drop + `/auth/me` crash; redirects to `/super-admin` which is a **404**! |
| 2 | Access `/super-admin` dashboard | **Broken (404)** | `App.jsx:123` is missing parent `path="/super-admin"`. `SuperAdminDashboard.jsx` has no mobile nav and permanently active nav links (`navClass(isActive)` bug). |
| 3 | View students & operators | **Missing UI + API** | `SuperAdminStudents.jsx` and `SuperAdminOperators.jsx` are static stub notices; no list-users/operators endpoints exist; `createAssignment`/`revokeAssignment` wrongly pass `req.user.id` as `operatorId`. |
| 4 | Review platform activity / audit logs | **Fake UI** | `SuperAdminAuditLogs.jsx` renders hardcoded 2024 mock rows with dead filters/pagination instead of calling `api.listAuditLogs()`. |
| 5 | Review learning analytics & content gaps | **Fake UI** | `SuperAdminAnalytics.jsx` and `SuperAdminContentGaps.jsx` render hardcoded fake KPIs instead of real endpoints. `content-gaps` `/summary` also leaks unscoped data to operators. |
| 6 | Inspect Student 360 | **Broken (500 crash)** | `Student360.jsx` calls real API, but backend `student360/service.js:85` crashes with `targetStudent.toSafeObject is not a function` on `.lean()` result. |
| 7 | Configure system settings | **Static mockup** | `SuperAdminSettings.jsx` has dead inputs and buttons; no backend settings API/model. |

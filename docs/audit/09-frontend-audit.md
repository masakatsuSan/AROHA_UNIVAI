# 09 — Frontend Audit

**Scope:** `client/src/` (routing, auth context, API client, analytics, components, and all 41 pages).

---

## 1. Critical Architectural & Runtime Defects

1. **Auth Transport Disconnected (`client/src/api.js`, `AuthContext.jsx`, `analytics.js`):**
   - `AuthContext.jsx` calls `fetch('/api/v1/auth/login')` and discards `data.data.accessToken`.
   - `api.js` and `analytics.js` send `credentials: 'include'` with no `Authorization: Bearer` header.
   - Result: every protected API call fails with `401`.
2. **Broken Super Admin Route Tree (`client/src/App.jsx:123-136`):**
   - Parent `<Route element={<RoleRoute allowedRoles={['super_admin']}><SuperAdminDashboard /></RoleRoute>}>` is missing `path="/super-admin"`.
   - Redirects from `DashboardRedirect` (`App.jsx:64`) and `RoleHome` (`LayoutRoutes.jsx:27`) go to `/super-admin`, which hits `<NotFound />` (404).
   - Child `<Route index>` collides with `/`, and `subjects` collides with student `/subjects`!
3. **Broken `NavLink` Active-State Function (`LayoutRoutes.jsx:7-11` & `SuperAdminDashboard.jsx:17-21`):**
   - Both write `function navLinkClass(isActive)` instead of `({ isActive })`. Because React Router passes an object `{ isActive: boolean }`, every link is always truthy/active!
4. **Refresh Loop on Public Routes (`ProtectedRoute.jsx:21-56`):**
   - `PublicRoute` calls `useSession()`, which fires `POST /api/v1/auth/refresh` on every unauthenticated visit to `/login`, `/register`, `/privacy`, `/terms`.
5. **Broken Internal Links (404s):**
   - `BookmarksPage.jsx:106` → `/app/subjects` (should be `/subjects`).
   - `ProgressPage.jsx:75` → `/app/onboarding` (route does not exist).
   - `HomePage.jsx:80` → `/subjects` for onboarding (no onboarding flow exists).
   - `ChapterOverviewPage.jsx:68` → `/subjects/:offeringId/units/:unitSlug` (plural `units`; route is singular `unit`).
   - `SubjectWorkspace.jsx:143` → `/ops/topics/new?chapterId=...` (route does not exist).
   - `SuperAdminSubjects.jsx:36,54` → `/super-admin/subjects/:code` (route does not exist).
   - `OperatorDashboard.jsx:67` → `/ops/subjects/${subj._id}` (evaluates to `/ops/subjects/undefined` when `subjectId` is unpopulated).
   - `TopicEditor.jsx:91,93,114,229` & `ChapterEditor.jsx:87,89,110,177` → redirect using wrong IDs (`undefined`, `chapterId`, `unitId`) instead of `subjectOfferingId`.
6. **Hardcoded Mock Data & Dead Controls (`SuperAdmin*.jsx` & `ProfilePage.jsx`):**
   - `SuperAdminAnalytics.jsx`: fake DAU/WAU/MAU (`1,234`, `4,567`, `12,345`) and fake navigation percentages.
   - `SuperAdminContentGaps.jsx`: fake gap counts (`23`, `67`, `12`, `5`), emoji icons, fake dept table, inline width style.
   - `SuperAdminAuditLogs.jsx`: fake 2024 audit logs, dead dropdown/date filter, dead Next button (`Page 1 of 12`).
   - `SuperAdminSubjects.jsx`: hardcoded 7-row MAKAUT table with `'active'` status (not matching backend enum) and dead links.
   - `SuperAdminSettings.jsx`: static checkboxes/inputs with dead `Cancel`/`Save Settings` buttons.
   - `ProfilePage.jsx:45-57`: fake `handleSubmit` displaying `"Profile updated successfully"` without any API call.
7. **Broken Data Flows:**
   - `HomePage.jsx:19-23`: `Promise.all` fails completely if `getOnboardingProfile()` returns 404 for a new student.
   - `PyqLibraryPage.jsx:41-51`: fires `searchPyqs` with `q: ''` and `subjectOfferingId: ''` on mount → 400 validation error.
   - `StudentTopicReader.jsx:46-50`: logs stale `blocks.length` (0) in analytics event; has no "Mark complete" button, no bookmark button, and no link to `TopicPyqsPage` (`/pyqs` sub-route).
   - `api.saveProgress()`, `api.submitOnboarding()`, `api.updateOnboarding()`, `api.createTheoryContent()`, `api.autosaveTheoryContent()`, `api.publishTheoryContent()`, `api.createContentReport()` are defined in `api.js` but **never called anywhere in the UI**.

---

## 2. Duplicate, Orphan & Incomplete Components

- **Orphan / Duplicate shell:** `client/src/components/StudentShell.jsx` duplicates `StudentLayout` in `LayoutRoutes.jsx` and is never imported.
- **Orphan pages:** `client/src/pages/ChapterOverviewPage.jsx` and `client/src/pages/PagePlaceholder.jsx` are never referenced in `App.jsx`.
- **Incomplete component:** `client/src/components/TheoryBlock.jsx` renders equations as monospace `<code>` strings instead of KaTeX, and renders `figure` blocks as a dashed placeholder box.
- **Missing route pages:** Student onboarding wizard, Operator theory block editor, Operator PYQ CRUD/mapping editor, review queue page, forgot/reset password pages, Super Admin subject detail page.

---

## 3. Responsive, Accessibility & Test Quality

- **Mobile navigation missing in Super Admin:** `SuperAdminDashboard.jsx:28` hides the sidebar (`hidden md:flex`) with no mobile drawer or toggle button — unusable on narrow Android viewports.
- **Missing `<main>` landmarks / consistent shells in Operator pages:** `OperatorDashboard.jsx`, `SubjectWorkspace.jsx`, `UnitEditor.jsx`, `ChapterEditor.jsx`, `TopicEditor.jsx` each repeat their own `<header>` chrome instead of sharing an `OperatorLayout`.
- **Palette & spacing drift:** Half the pages use `slate-*` (`LandingPage`, `LayoutRoutes`, `SuperAdminOverview`, `SuperAdminOperators`, `SuperAdminStudents`, `SuperAdminPermissions`), while the other half use `gray-*` (`HomePage`, `StudentTopicReader`, `OperatorDashboard`, `SuperAdminAnalytics`, `SuperAdminAuditLogs`, `SuperAdminContentGaps`, `SuperAdminSubjects`, `SuperAdminSettings`).
- **Accessibility:** `StudentLayout` has good `aria-label`, `aria-expanded`, `aria-controls`; `TheoryBlock` has `aria-label`; `SuperAdminSettings` toggle switches lack `aria-label`/associated label `htmlFor`.
- **Client tests:** All 8 test files (39 tests) pass, though `Student360.test.jsx` emits React `act(...)` warnings. Tests mock `api.js`, which masked the real Bearer-token and routing bugs!

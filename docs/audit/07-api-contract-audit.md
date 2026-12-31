# 07 — API Contract Audit

**Base path:** `/api/v1` (plus `/health`).  
**Standard envelope:** `{ success: true, data, message }` / `{ success: false, error: { code, message, requestId, details } }`.

---

## 1. Cross-Cutting Contract Bugs

1. **Auth header mismatch (ALL protected routes):** Backend `auth/policies.js#requireAuth` requires `Authorization: Bearer <token>`. Client `api.js`, `AuthContext.jsx`, and `analytics.js` ONLY send cookies (`credentials: 'include'`), never attaching `Authorization`.
2. **Error code drop (`errorHandler.js:32`):** Middleware reads `err.errorCode`, whereas `auth/service.js`, `academic-catalogue/service.js`, `student360/service.js`, and `content-gaps/service.js` set `err.code`. Every custom code (e.g., `INVALID_CREDENTIALS`, `PROFILE_NOT_FOUND`, `DUPLICATE_RECORD`) is overwritten with generic `'ERROR'`.
3. **Catalogue auth middleware missing (`server/src/app.js:62`):** `/api/v1/catalogue` never invokes `auth/policies.js#requireAuth`, so `req.user` is always `undefined` (100% 401 on ~50 endpoints).

---

## 2. Backend Endpoint Inventory

### Health
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/health`, `/api/v1/health` | Public | Returns `{ status: 'ok', service: 'aroha-api', database: { status, connected } }`. Working. |

### Auth (`/api/v1/auth`)
| Method | Endpoint | Route Auth | Service / Contract Issue |
|---|---|---|---|
| POST | `/register` | Public (rate-limited) | Accepts `role` (P0 escalation); returns plaintext `verificationToken`. |
| POST | `/login` | Public (rate-limited) | Sets `refresh_token` httpOnly cookie + returns `accessToken` in body; skips `emailVerified` check. |
| POST | `/verify-email` | Public | Working contract. |
| POST | `/resend-verification` | Public (rate-limited) | Returns plaintext `verificationToken`; leaks existence via 400 `'Email already verified'`. |
| POST | `/forgot-password` | Public (rate-limited) | Returns plaintext `resetToken` (P0 takeover!). |
| POST | `/reset-password` | Public (rate-limited) | Working contract (doesn't revoke existing sessions after reset!). |
| POST | `/logout` | `requireAuth` | Blocks logout if access token expired. |
| POST | `/refresh` | `requireAuth` | **Broken:** blocks refresh if access token expired! |
| GET | `/me` | `requireAuth` | **Broken:** crashes with `.lean().toSafeObject()` TypeError. |
| POST/GET/PATCH | `/onboarding`, `/profile` | `requireAuth` + `requireStudent` | OK (requires Bearer fix); frontend never calls `POST /onboarding` or `PATCH /profile`. |
| GET/DELETE | `/sessions`, `/sessions/:sessionId` | `requireAuth` | OK; no frontend UI calls them. |
| POST/GET/DELETE | `/assignments`, `/assignments/:subjectId`, `/assignments/subject/:subjectId` | `requireAuth` + role | **Broken:** `createAssignment` & `revokeAssignment` use `req.user.id` instead of target `operatorId`; `listAssignments` doesn't populate `subjectId`. |
| POST/GET/DELETE | `/invitations`, `/invitations/:invitationId` | `requireAuth` + `super_admin` | `createInvitation` returns raw `token`; `listInvitations` leaks `token` hash via `.lean()`. |
| POST | `/invitations/accept` | Public | OK; no rate limiter! |
| POST | `/operators/:operatorId/suspend`, `/reactivate` | `requireAuth` + `super_admin` | OK; no frontend UI calls them. |
| GET | `/audit-logs` | `requireAuth` + `super_admin` | OK; `SuperAdminAuditLogs.jsx` ignores it and renders fake logs! |

### Academic Catalogue (`/api/v1/catalogue`) — **ALL blocked by missing `requireAuth` middleware**
| Group | Endpoints | Notes / Issues |
|---|---|---|
| Generic CRUD | `POST/GET /:modelName`, `GET/PATCH /:modelName/:id`, `POST /:modelName/:id/reorder` | `PATCH` validates with full `*CreateSchema`; no operator scope check in service. |
| Unit Tree | `GET /units/tree/:subjectOfferingId` | N+1 queries; returns `units[].chapters[].topics[]`. |
| Theory Content | `GET /theory/review-queue`, `POST/GET /theory/:topicId`, `/preview`, `/versions`, `/publish`, `/version/:versionId/{submit,request-changes,approve,archive,reuse}`, `PATCH /version/:versionId`, `GET /compare/:otherVersionId` | No operator scope check in write services; no editor/review UI in frontend. |
| PYQs & Mappings | `POST/GET/PATCH /pyqs`, `/pyqs/:id/archive`, `POST/DELETE /pyqs/:pyqId/topics/:topicId`, `POST/GET/PATCH/DELETE /pyq-mappings`, `/pyqs/:pyqId/mappings`, `/topics/:topicId/mappings`, `GET /{topics,chapters,units,subjects}/:id/pyqs` | Dual mapping model (`topicMappings[]` + `PYQTopicMapping`). |
| Uploads | `POST /uploads/initiate`, `POST /uploads/:id/complete`, `GET /uploads`, `GET /uploads/:id`, `GET /uploads/:id/download` (`optionalAuth`), `POST /uploads/:id/archive`, `DELETE /uploads/:id` | Local disk storage; path-traversal gap; allows SVG. |
| Student Catalogue | `GET /subject-offerings/applicable`, `GET /student/catalog/:subjectOfferingId`, `GET /resolve` | `resolve` fails on units because `unitSchema` lacks `slug`. |
| Progress & Resume | `GET/PUT /progress/:subjectOfferingId`, `GET /resume` | `PUT /progress/:id` is never called by the client. |
| Bookmarks | `POST/GET /bookmarks`, `DELETE /bookmarks/:id` | `refPath` casing bug in `Bookmark` schema. |
| Content Reports | `POST/GET /content-reports`, `GET /content-reports/:id`, `PATCH /content-reports/:id/review` | No frontend UI exists. |
| Search | `GET /search` | Requires `q` (min 1) and rejects empty `subjectOfferingId`; ignores `year`, `marks`, `difficulty`. |

### Analytics (`/api/v1/analytics`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/events` | `requireAuth` | Client sends `route_changed` (not in enum) without Bearer token. |
| GET | `/events` | `requireAuth` | Students scoped to own `userId`. |
| GET | `/summary` | `requireAuth` + operator/super_admin | Operators see global summary (not subject-scoped). |

### Student 360 (`/api/v1/student360`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/access` | `requireAuth` + `super_admin` | **Crashes** on `targetStudent.toSafeObject()` after `.lean()`. |
| GET | `/access-logs` | `requireAuth` + `super_admin` | Working once auth token attached. |

### Content Gaps (`/api/v1/content-gaps`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/summary`, `/missing-theory`, `/missing-pyq`, `/unverified-pyq`, `/broken-mapping`, `/no-result-search`, `/content-feedback`, `/operator-quality` | `requireAuth` (no `requireRole` middleware) | `/summary` drops `actor` on nested calls (data leak to operators); `/unverified-pyq` filters non-existent `PYQ.subjectId`; broken pagination on `missing-theory` / `missing-pyq`. |

---

## 3. Frontend ↔ Backend Mismatches (`client/src/api.js` & Pages)

| Frontend Location | Call / Expectation | Backend Reality | Impact |
|---|---|---|---|
| `client/src/api.js:3-21` | Sends cookie only | Requires `Authorization: Bearer` | 100% 401 on authenticated API calls. |
| `client/src/contexts/AuthContext.jsx` | Reads `data.data.user` only | Login/refresh return `{ user, accessToken }` | `accessToken` discarded; session broken immediately after login. |
| `client/src/pages/PyqLibraryPage.jsx:41-51` | Calls `GET /catalogue/search?q=&subjectOfferingId=&year=&marks=&difficulty=...` | `q` min(1) required; `subjectOfferingId` must be 24-hex ObjectId if present; `year`/`marks`/`difficulty` ignored | Immediate `400 Validation failed` on page load. |
| `client/src/pages/OperatorDashboard.jsx:64-67` | Expects populated `assignment.subjectId._id` and `.title`, links to `/ops/subjects/${subj._id}` | Backend returns unpopulated ObjectId string; `SubjectWorkspace` expects `subjectOfferingId` | Broken link `/ops/subjects/undefined`. |
| `client/src/pages/TopicEditor.jsx:82-88` | Sends `PATCH/POST` without `subjectId` / `displayOrder` | `topicCreateSchema` requires `subjectId` & `chapterId`; `PATCH` uses `topicCreateSchema` | Topic create and update both fail with 400 validation error! |
| `client/src/pages/HomePage.jsx:19-23` | `Promise.all([getOnboardingProfile, listApplicableSubjectOfferings, getResume])` | New students get `404 PROFILE_NOT_FOUND` on `getOnboardingProfile` | Entire dashboard fails with error screen instead of showing onboarding prompt. |
| `client/src/pages/ProfilePage.jsx:45-57` | Fake submit handler | No user update endpoint | Misleadingly displays "Profile updated successfully". |
| `client/src/analytics.js:52` | Tracks `route_changed` | Not in `ANALYTIC_EVENTS` enum | Rejected by backend validation. |
| `client/src/pages/SuperAdmin{Students,Operators,Subjects,Analytics,ContentGaps,Permissions,AuditLogs,Settings}.jsx` | Hardcoded / stubbed | `listAuditLogs`, `listSubjects`, `analytics/summary`, `content-gaps/*` exist; `listUsers`/`listOperators`/settings APIs missing | Fake data displayed instead of live state. |

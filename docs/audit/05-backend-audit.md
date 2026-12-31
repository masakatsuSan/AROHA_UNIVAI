# 05 — Backend Audit

**Scope:** `server/src/` (all 5 modules, config, middleware, shared utilities, and app entry).

---

## 1. Boot, Configuration & Express Pipeline

- **`server/src/server.js`**: Clean shutdown hooks and background DB connection. After migration, defaults `PORT` to `3000`, binds `0.0.0.0`, and generates ephemeral 32-byte hex secrets if `.env` is missing (note: sessions invalidate across restarts until persistent env secrets are configured).
- **`server/src/app.js`**:
  - **CRITICAL (P0):** `app.use('/api/v1/catalogue', catalogueRouter)` mounts NO JWT verification middleware. Because `academic-catalogue/policies.js` only inspects `req.user` (never parsing `Authorization`), **every single route under `/api/v1/catalogue/*` (except `/uploads/:id/download`) returns 401 unconditionally**.
  - **HIGH (P1):** Express static + `app.get('*')` SPA fallback is mounted inside `createApp()`. This breaks `server/tests/errorHandler.test.js` (which mounts test routes after `createApp()`), and prevents `notFound` from running on unknown non-`/api/` paths. Consider mounting the SPA fallback in `server.js` (after `createApp()`) or excluding `/test-*` only when appropriate — cleanly separating API factory from static hosting.
  - **LOW (P3):** `permissionsPolicy` middleware duplicates Helmet's `permissionsPolicy` option (and Helmet v7 does not actually support `permissionsPolicy` option natively — it silently ignores it, so the custom middleware is the one setting the header).
  - **MEDIUM (P2):** `cors({ origin: process.env.CLIENT_ORIGIN || true, credentials: true })` reflects **any** `Origin` with `credentials: true` when `CLIENT_ORIGIN` is unset.

---

## 2. Module-by-Module Findings

### `auth` (`server/src/modules/auth/`)
1. **P0 — Privilege escalation (`validators.js:12-16`, `service.js:100-118`):** `registerSchema` accepts optional `role` enum including `'super_admin'` and `'operator'`, and `register()` persists it directly.
2. **P0 — Runtime crash in `getCurrentUser` (`service.js:320-327`):** `User.findById(userId).lean()` returns a plain object, then line 327 calls `user.toSafeObject()`, throwing `TypeError` on every `GET /api/v1/auth/me`.
3. **P0 — Secret token disclosure (`service.js:122, 272, 290, 488`):** `register`, `resendVerification`, `forgotPassword`, and `createInvitation` return plaintext `verificationToken`, `resetToken`, and invitation `token` in the JSON response body.
4. **P1 — Broken refresh endpoint (`routes.js:40`):** `POST /api/v1/auth/refresh` requires `requireAuth` (a valid, non-expired access token), making it impossible to refresh an expired session.
5. **P1 — Broken operator assignment endpoints (`controller.js:230-274`):** `createAssignmentHandler` calls `createAssignment(req.user.id, subjectId, req.user.id)` — assigning the **super_admin** to the subject instead of an `operatorId` from `req.body`! `revokeAssignmentHandler` similarly passes `req.user.id` instead of `:operatorId`. `listAssignmentsHandler` only returns assignments for `req.user.id`, not all assignments for super_admin, and does NOT `.populate('subjectId')`.
6. **P1 — Unverified accounts can log in (`service.js:126-152`):** `login()` checks `status === 'suspended'` but never checks `emailVerified` or `status === 'pending_verification'`.
7. **P1 — Missing admin directory endpoints:** No `GET /auth/users` or `GET /auth/operators` or `GET /auth/students` endpoints exist to power `SuperAdminStudents.jsx` and `SuperAdminOperators.jsx`.
8. **P2 — Raw `token` hash returned in `listInvitations` (`service.js:492-496`):** Uses `.lean()`, bypassing `toSafeObject()` which strips `token`.
9. **P2 — `createLogin` / `createRefresh` cookie config:** Uses `sameSite: 'lax'` and `secure: process.env.COOKIE_SECURE === 'true'`; inside cross-origin HTTPS preview iframes, `SameSite=Lax` blocks cookie sending.
10. **P2 — Validation / error consistency:** `service.js` throws plain `new Error(...)` with ad-hoc `.statusCode`/`.code` instead of `AppError` (note `errorHandler.js:32` reads `err.errorCode`, NOT `err.code`, so custom error codes are lost and emitted as `'ERROR'`!).
11. **P3 — No email delivery integration:** Only comments mentioning email sending.

### `academic-catalogue` (`server/src/modules/academic-catalogue/`)
1. **P0 — Missing JWT auth middleware (`routes.js`, `policies.js`):** All routes depend on `req.user`, which is never populated.
2. **P1 — Missing service-layer operator scope checks:** `createEntity`, `updateEntity`, `reorderEntities`, `createTheoryContent`, `autosaveTheoryContent`, `submitForReview`, `requestChanges`, `approveVersion`, `publishVersion`, `archiveVersion`, `createDraftFromVersion` do NOT call `checkScope()`! Even once JWT auth is mounted, any operator could modify any subject/topic.
3. **P1 — Generic `update` uses full `CreateSchema` (`controller.js:166-171`):** `PATCH /catalogue/:modelName/:id` validates with `*CreateSchema` instead of a `.partial()` update schema, forcing clients to send every required field on PATCH.
4. **P1 — `errorHandler` field mismatch:** Same `err.code` vs `err.errorCode` mismatch throughout `service.js`.
5. **P2 — Monolithic service & circular imports:** `service.js` is 2,622 lines (mixes catalogue CRUD, offerings, progress, resume, theory versioning, PYQs, mappings, file uploads, bookmarks, content reports, and search) and uses `await import('../auth/service.js')` **10 times** to avoid circular module imports.
6. **P2 — N+1 query patterns:**
   - `getUnitTree` (`service.js:408-436`): queries chapters per unit and topics per chapter inside nested loops.
   - `getPublishedStudentCatalog` (`service.js:438-473`): nested per-unit and per-chapter queries.
   - `listPyqs` (`service.js:1215-1225`): loads ALL PYQs matching filter into memory, then queries `Topic.findById` inside nested loops for operator scope filtering.
   - `getReviewQueue` (`service.js:1090-1105`): queries `Topic.findById` per theory version.
7. **P2 — Unescaped regex or slow search / unused cache constant:** `CACHE_TTL_MS` declared at line 32 and never used.
8. **P2 — `theoryContentSchema.methods.toSafeObject` (`models.js:353-357`):** Deletes `obj.blocks` (safe only because `.lean()` bypasses it, but confusing and dangerous if a document method is ever invoked!).

### `analytics` (`server/src/modules/analytics/`)
1. **P2 — Event enum mismatch:** Client `App.jsx:52` tracks `'route_changed'`, which is NOT in `ANALYTIC_EVENTS` (`analytics/models.js:4-28`), causing Mongoose validation errors on every route change.
2. **P2 — `listEvents` unused variable (`controller.js:35-38`):** Mutates `query.userId` then ignores `query` (line 45 correctly applies role check directly to `listEvents(...)`, so it is safe, just messy).
3. **P2 — `getEventSummary` scoping (`controller.js:60-64`):** Allows any `operator` to read platform-wide event summary across all subjects/users.

### `student360` (`server/src/modules/student360/`)
1. **P0 — Runtime crash (`service.js:42 & 85`):** Calls `targetStudent.toSafeObject()` on a `.lean()` query result → always throws 500 `TypeError`! Note: it also writes the `Student360Access` and `AuditLog` entries **before** crashing, leaving audit logs for failed requests.
2. **P3 — Swallowed errors in helper functions (`service.js:94-146`):** All 5 data fetchers silently catch and return `null`/`[]`, hiding DB errors from callers.

### `content-gaps` (`server/src/modules/content-gaps/`)
1. **P1 — Missing `requireRole` middleware on routes (`routes.js`):** Relies solely on service-layer checks.
2. **P1 — `getGapSummary` bypasses actor authorization on sub-queries (`service.js:363-371`):** Calls `getMissingTheoryTopics`, `getTopicsWithoutPyqs`, `getUnverifiedPyqs`, `getBrokenMappings`, `getNoResultSearches`, `getContentFeedback` WITHOUT passing `actor`! Any scoped operator calling `/summary?subjectId=<own>` receives platform-wide `no_result_search` and `content_feedback` (including `userId` and report descriptions!).
3. **P2 — Broken pagination (`service.js:60-95, 115-150`):** Applies `.skip().limit()` on ALL published topics *before* filtering out those that already have theory/PYQs, returning inaccurate `total`, `pages`, and incomplete pages.
4. **P2 — Queries non-existent `PYQ.subjectId` (`service.js:165`):** Returns empty/wrong results whenever `subjectId` is supplied.
5. **P3 — Unused `AppError` import and `total` variables** (reported by ESLint).

### Shared Storage (`server/src/shared/storage/storage.js`)
1. **P1 — Missing path-traversal confinement:** `storeFile`, `fileExists`, `readFile`, `deleteFile` use `path.join(STORAGE_DIR, storageKey)` without verifying `path.resolve(STORAGE_DIR, storageKey).startsWith(path.resolve(STORAGE_DIR) + path.sep)`.
2. **P2 — Allows `image/svg+xml`** in `ALLOWED_MIME_TYPES` (stored XSS vector if served inline).
3. **P2 — In-memory `signedUrlStore` `Map`:** Lost on server restart, unbounded growth without periodic cleanup.
4. **P2 — Ephemeral disk in container:** Local uploads won't persist across restarts; S3-compatible provider needed for production.

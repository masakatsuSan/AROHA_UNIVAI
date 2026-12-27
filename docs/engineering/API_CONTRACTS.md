## 12. API contract

### 12.1 API conventions

Base path: `/api/v1`.

- JSON request / response by default.
- ISO 8601 UTC timestamps.
- IDs represented as strings.
- Cursor pagination for large event and question lists; page pagination may be used for small admin tables.
- All writes validate using Zod or equivalent.
- All protected routes authenticate and authorize server-side.
- Use a consistent response and error envelope.

Success:

```json
{
  "success": true,
  "data": {},
  "message": "Completed"
}
```

Error:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The selected topic does not belong to this chapter.",
    "requestId": "req_...",
    "details": []
  }
}
```

### 12.2 HTTP status conventions

| Code | Meaning |
|---:|---|
| 200 | Successful read or update |
| 201 | Resource created |
| 204 | Successful operation with no response body |
| 400 | Malformed request |
| 401 | Not authenticated |
| 403 | Authenticated but not permitted |
| 404 | Resource not found or intentionally concealed |
| 409 | Duplicate or state conflict |
| 422 | Valid syntax but invalid business rule |
| 429 | Rate limit exceeded |
| 500 | Unexpected server error |
| 503 | Temporary dependency unavailability |

### 12.3 Authentication APIs

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public (rate-limited) | Create student account |
| POST | `/auth/login` | Public (rate-limited) | Authenticate; sets httpOnly refresh cookie |
| POST | `/auth/logout` | Authenticated | Revoke current session; clears refresh cookie |
| POST | `/auth/refresh` | Authenticated | Rotate access + refresh tokens |
| POST | `/auth/verify-email` | Public | Verify email verification token |
| POST | `/auth/resend-verification` | Public (rate-limited) | Resend verification email |
| GET | `/auth/me` | Authenticated | Current account |
| POST | `/auth/forgot-password` | Public (rate-limited) | Start password recovery |
| POST | `/auth/reset-password` | Public (rate-limited) | Complete password recovery |
| GET | `/auth/sessions` | Authenticated | List active sessions |
| DELETE | `/auth/sessions/:sessionId` | Authenticated | Revoke a specific session |
| DELETE | `/auth/sessions` | Authenticated | Revoke all sessions (logout everywhere) |

**Session management:**
- Sessions are tracked server-side with a `Session` model (token hash, expiry, revocation, device info, IP)
- Login creates a session; refresh rotates tokens (revokes old, creates new)
- Logout revokes the current session; `DELETE /auth/sessions` revokes all sessions for the user
- Expired sessions are automatically rejected on refresh
- Client cannot manufacture a logged-in identity: access tokens are validated server-side on every protected request

**Authentication model:**
- Access tokens: JWT, short-lived (15 min), sent in `Authorization: Bearer <token>` header
- Refresh tokens: JWT, long-lived (7 days), stored in httpOnly `refresh_token` cookie, scoped to `/api/v1/auth/refresh`
- Passwords: hashed with bcrypt (cost factor 12)
- Email verification and password reset tokens: SHA-256 hashed, stored with expiry, single-use
- Account statuses: `pending_verification`, `active`, `suspended`, `deletion_pending`
- Roles: `student`, `operator`, `super_admin`
- Registration creates accounts in `pending_verification` status; email verification activates them
- Email enumeration is not possible: register/login/reset/verify endpoints return generic responses for unknown emails

**Server-side authorization middleware:**
- `requireAuth` — validates Bearer access token, populates `req.user`
- `requireRole(...)` — role-based access control
- Unauthenticated access to protected routes returns `401`; insufficient role returns `403`

**Rate limiting:**
- Register: 10 requests per 15 minutes per IP
- Login: 10 requests per 15 minutes per IP
- Resend verification: 10 requests per 15 minutes per IP
- Forgot/reset password: 5 requests per hour per IP

### 12.4 Assignment and scope management

Mounted at `/api/v1/auth/assignments`. These endpoints allow Super Admin to assign operators to subjects, enforcing that operators can only manage subjects they are assigned to.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/assignments` | super_admin | Assign an operator to a subject |
| GET | `/auth/assignments` | super_admin / operator | List own assignments |
| DELETE | `/auth/assignments/:subjectId` | super_admin | Revoke an operator's assignment to a subject |
| GET | `/auth/assignments/subject/:subjectId` | super_admin | List all operators assigned to a subject |

**Scope-based authorization:**
- `super_admin` can access all subjects and manage all assignments
- `operator` can only access subjects they are assigned to (via `requireSubjectScope` middleware)
- `student` cannot access operator-scoped resources
- Scope checks are enforced server-side on every catalogue write operation; frontend hiding is not authorization

**Assignment lifecycle:**
- Assignments have status `active` or `revoked`
- Creating an assignment for an existing active operator-subject pair returns 409
- Revoking sets status to `revoked` with timestamp
- Re-creating a revoked assignment reactivates it

### 12.5 Operator invitations and management

Mounted at `/api/v1/auth`. These endpoints allow Super Admin to invite operators, manage assignments, suspend/reactivate operator access, and audit all privileged actions.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/invitations` | super_admin | Invite an operator by email |
| GET | `/auth/invitations` | super_admin | List all invitations |
| DELETE | `/auth/invitations/:invitationId` | super_admin | Revoke a pending invitation |
| POST | `/auth/invitations/accept` | Public | Accept an invitation (token + password) |
| POST | `/auth/operators/:operatorId/suspend` | super_admin | Suspend an operator account |
| POST | `/auth/operators/:operatorId/reactivate` | super_admin | Reactivate a suspended operator |
| GET | `/auth/audit-logs` | super_admin | List audit log entries |

**Invitation lifecycle:**
- Invitations have status `pending`, `accepted`, `revoked`, or `expired`
- Invitations expire after 7 days
- Accepting an invitation creates the operator account in `active` status with email verified
- Revoking sets status to `revoked`
- Email enumeration is not possible: invitation endpoints return generic responses

**Operator lifecycle:**
- Operator accounts have status `active`, `suspended`, or `deletion_pending`
- Suspending revokes all active sessions and sets status to `suspended`
- Suspended operators cannot log in or refresh tokens
- Reactivating restores status to `active`

**Audit logging:**
- Every privileged mutation (invitation create/accept/revoke, assignment create/revoke, operator suspend/reactivate) creates an audit log record
- Audit records include actor ID, action, target type/ID, details, IP address, and timestamp
- Audit logs are append-only and can be filtered by actor, action, or target type

### 12.6 Academic profile and catalogue APIs

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/institutions` | Public / authenticated | List institutions |
| GET | `/colleges` | Public / authenticated | Search colleges |
| GET | `/programmes` | Public / authenticated | List programmes |
| GET | `/disciplines` | Public / authenticated | List disciplines |
| POST | `/student-profile` | Student | Create academic profile |
| GET | `/student-profile/me` | Student | Get own profile |
| PATCH | `/student-profile/me` | Student | Update own academic profile |
| GET | `/subjects` | Student | Applicable subject list |
| GET | `/subjects/:subjectId` | Student | Subject overview |
| GET | `/subjects/:subjectId/units` | Student | Ordered units |
| GET | `/units/:unitId/chapters` | Student | Ordered chapters |
| GET | `/chapters/:chapterId/topics` | Student | Ordered topics |
| GET | `/topics/:topicId` | Student | Topic metadata |
| GET | `/topics/:topicId/content` | Student | Current published theory version |

### 12.7 PYQ APIs

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/topics/:topicId/pyqs` | Student | Exact topic-mapped PYQs |
| GET | `/units/:unitId/pyqs` | Student | Deduplicated unit questions |
| GET | `/subjects/:subjectId/pyqs` | Student | Subject PYQ list |
| GET | `/pyqs/:pyqId` | Student | Question detail |
| POST | `/pyqs/:pyqId/attempts` | Student | Submit own attempt |
| GET | `/pyqs/:pyqId/attempts/me` | Student | Own attempts |

Topic PYQ query example:

```http
GET /api/v1/topics/65.../pyqs?yearFrom=2020&yearTo=2026&sort=year_desc&limit=20&cursor=...
```

Response example:

```json
{
  "success": true,
  "data": {
    "topicId": "TOPIC_ID",
    "items": [
      {
        "id": "PYQ_ID",
        "questionNumber": "2(b)",
        "questionText": "Question text...",
        "examYear": 2025,
        "marks": 5,
        "mappingLevel": "topic",
        "solutionStatus": "verified"
      }
    ],
    "nextCursor": null
  }
}
```

### 12.8 Student progress APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/progress/overview` | Summary of own learning progress |
| GET | `/progress/subjects/:subjectOfferingId` | Subject progress |
| PUT | `/progress/topics/:topicId` | Idempotently update topic state |
| POST | `/progress/topics/:topicId/sections/:sectionId/complete` | Mark a theory section complete |
| GET | `/activity/recent` | Own recent academic activity |
| PUT | `/activity/resume-position` | Update last learning position |
| POST | `/bookmarks` | Add bookmark |
| DELETE | `/bookmarks/:bookmarkId` | Remove own bookmark |
| GET | `/bookmarks` | List own bookmarks |

### 12.9 Operator APIs

All routes require operator role plus explicit assignment/permission validation.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/ops/assignments/me` | Operator's current assignments |
| GET | `/ops/subjects` | Assigned subjects |
| POST | `/ops/subjects/:subjectId/units` | Create unit |
| PATCH | `/ops/units/:unitId` | Edit unit |
| POST | `/ops/units/:unitId/chapters` | Create chapter |
| PATCH | `/ops/chapters/:chapterId` | Edit chapter |
| POST | `/ops/chapters/:chapterId/topics` | Create topic |
| PATCH | `/ops/topics/:topicId` | Edit topic metadata |
| POST | `/ops/topics/:topicId/content-versions` | Create draft theory version |
| PATCH | `/ops/topic-content-versions/:versionId` | Edit draft version |
| POST | `/ops/topic-content-versions/:versionId/submit` | Submit for review |
| POST | `/ops/pyqs` | Create question |
| PATCH | `/ops/pyqs/:pyqId` | Edit question |
| POST | `/ops/pyqs/:pyqId/mappings` | Add topic / chapter / unit mapping |
| DELETE | `/ops/pyq-mappings/:mappingId` | Remove mapping subject to permissions |
| GET | `/ops/review-status` | Content status for assigned subjects |
| GET | `/ops/revisions` | Own relevant revision history |

### 12.10 Super Admin APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/super-admin/overview` | Global operational KPIs |
| GET | `/super-admin/users` | Search / filter users |
| GET | `/super-admin/users/:userId` | Student 360 profile |
| GET | `/super-admin/users/:userId/activity` | Audited activity timeline |
| POST | `/super-admin/users/:userId/suspend` | Suspend account |
| POST | `/super-admin/users/:userId/reactivate` | Reactivate account |
| POST | `/super-admin/operators/invite` | Invite operator |
| POST | `/super-admin/operators/:userId/assignments` | Create assignment |
| PATCH | `/super-admin/assignments/:assignmentId` | Change assignment |
| DELETE | `/super-admin/assignments/:assignmentId` | Revoke assignment |
| GET | `/super-admin/review-queue` | Global pending review list |
| POST | `/super-admin/content/:versionId/approve` | Approve version |
| POST | `/super-admin/content/:versionId/request-changes` | Return for changes |
| POST | `/super-admin/content/:versionId/publish` | Publish approved version |
| GET | `/super-admin/analytics/summary` | Aggregated product metrics |
| GET | `/super-admin/analytics/funnels` | Funnel report metadata / results |
| GET | `/super-admin/analytics/retention` | Cohort retention |
| GET | `/super-admin/analytics/content-gaps` | Search and content gap report |
| GET | `/super-admin/audit-logs` | Privileged action history |

### 12.11 Event tracking APIs

Preferred approach:
- Use the PostHog web SDK for non-authoritative behavioural events.
- Use the application backend for authoritative actions such as progress updates, PYQ submissions, publication and permission changes.
- Do not allow client events to determine official academic progress or marks.
- If reliable forwarding is required, write an outbox event with the domain change and forward asynchronously.

Optional first-party endpoint:

`POST /api/v1/events/batch`

Only accept an allowlisted event schema. Reject or strip unknown sensitive properties. Apply payload size and rate limits. Do not accept arbitrary event names from the client.

### 12.12 System

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Service health check |
| GET | `/api/v1/health` | Public | Service health check (versioned path) |

Response:

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "aroha-api",
    "database": { "status": "connected", "connected": true }
  },
  "requestId": "req_..."
}
```

The `database` field reports Mongoose connection state: `status` is one of `connected | connecting | disconnecting | disconnected`, and `connected` is a boolean.

### 12.13 Academic catalogue

Mounted at `/api/v1/catalogue`. `modelName` is one of: `Institution`, `College`, `Programme`, `Discipline`, `AcademicBatch`, `CurriculumVersion`, `Subject`, `SubjectOffering`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/catalogue/:modelName` | operator / super_admin | Create a catalogue record |
| GET | `/api/v1/catalogue/:modelName` | operator / super_admin / student | List catalogue records (paginated) |
| GET | `/api/v1/catalogue/:modelName/:id` | operator / super_admin / student | Get a catalogue record by ID |
| PATCH | `/api/v1/catalogue/:modelName/:id` | operator / super_admin | Update a catalogue record |

All write operations validate input with Zod and reject duplicate references (e.g. a `SubjectOffering` is unique per `subjectId` + `curriculumVersionId` + `semesterNumber`). All cross-references (programme, discipline, batch, curriculum version, college) must belong to the same `institutionId`, otherwise the request is rejected with `400`.

### 12.14 Seed and validation scripts

Two CLI scripts are provided under `server/scripts/`, runnable via npm scripts:

| Command | Script | Purpose |
|---|---|---|
| `npm run seed` | `server/scripts/seed.js` | Idempotently seed academic catalogue records from a JSON file |
| `npm run validate` | `server/scripts/validate.js` | Validate catalogue data integrity (parent refs, course codes, curriculum versions, duplicate offerings) |

#### Seed script

Usage: `npm run seed [path/to/seed.json]` (defaults to `seeds/seed.json`)

Seed data uses codes (not ObjectIds) for cross-references. The script resolves `institutionCode`, `programmeCode`, `disciplineCode`, `collegeCodes`, `academicBatchNames`, `curriculumVersion`, and `subjectCode` to ObjectIds before inserting. Records are upserted by their unique keys, so running the seed twice does not duplicate records.

Seed data format is defined in `seeds/seed.schema.json`. An example file is provided at `seeds/seed.example.json` (empty — no academic records are invented).

#### Validation script

Usage: `npm run validate`

Checks all catalogue records for:
- **Parent relationships**: every referenced parent (Institution, Programme, Discipline, CurriculumVersion, Subject, etc.) exists
- **Course codes**: match the pattern `^[A-Z0-9]+(-[A-Z0-9]+)*$` (e.g. `CS-101`)
- **Curriculum version dates**: `effectiveFrom` is on or before `effectiveTo`
- **Duplicate offerings**: no two `SubjectOffering` records share the same `subjectId` + `curriculumVersionId` + `semesterNumber`
- **Reference institution match**: all references on a `SubjectOffering` belong to the same `institutionId`

Errors are reported with entity type, record ID, field, value, and a suggested fix. Exit code is 1 if any issues are found, 0 otherwise.

### 12.15 Theory content APIs

Mounted at `/api/v1/catalogue/theory`. These endpoints manage structured theory content blocks per topic with an immutable review and publishing workflow.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/catalogue/theory/:topicId` | operator / super_admin | Create draft theory version |
| GET | `/catalogue/theory/:topicId` | operator / super_admin | Get draft + published theory content (draft-inclusive; operator/admin only) |
| GET | `/catalogue/theory/:topicId/preview` | operator / super_admin / student | Get published theory content only (the student reader endpoint; never returns drafts) |
| GET | `/catalogue/theory/:topicId/versions` | operator / super_admin / student | List all theory versions |
| POST | `/catalogue/theory/:topicId/publish` | super_admin | Publish an approved version |
| POST | `/catalogue/theory/:topicId/version/:versionId/submit` | operator / super_admin | Submit draft for review (draft → in_review) |
| POST | `/catalogue/theory/:topicId/version/:versionId/request-changes` | super_admin | Request changes (in_review → changes_requested) |
| POST | `/catalogue/theory/:topicId/version/:versionId/approve` | super_admin | Approve version (in_review → approved) |
| POST | `/catalogue/theory/:topicId/version/:versionId/archive` | super_admin | Archive version (published → archived) |
| GET | `/catalogue/theory/review-queue` | operator / super_admin | List items pending review |
| GET | `/catalogue/theory/:topicId/version/:versionId/compare/:otherVersionId` | operator / super_admin / student | Compare two versions |
| POST | `/catalogue/theory/:topicId/version/:versionId/reuse` | operator / super_admin | Create draft from published version |

**State machine:** `draft → in_review → changes_requested → draft → in_review → approved → published → archived`. Invalid transitions return `400 INVALID_TRANSITION`.

**Concurrency:** Autosave (PATCH) accepts an optional `expectedVersion` field matching the document's `__v`. If the stored `__v` differs, the request is rejected with `409 CONFLICT` to prevent lost updates.

**Immutability:** Published versions are never mutated. Editing creates a new draft version. Publication changes the active-version pointer, not the underlying published document. Rollback is a new audited publication of a previous version.

**Authorization:** Operators can submit drafts only for subjects they are assigned to. Review, approve, publish, and archive actions require `super_admin` role. All review/publish actions are audited with actor, target, action, reason, old/new version, and timestamp.

**Block schema:** each block is `{ type, content, order }` where `type` is one of `objectives | concept | definition | formula | derivation | workedExample | figure | mistake | examRelevance | revision`, `content` is a non-empty plain-text string (HTML/scripts/event handlers rejected by the validator), and `order` is a non-negative integer. Blocks are rendered client-side sorted by `order`.

**Student rendering contract:** the student topic reader consumes only `/catalogue/theory/:topicId/preview`, which returns the latest **published** version and never drafts. Supported blocks render with type-specific titles/styling; inline math delimited by `$…$`, `$$…$$`, `\(...\)`, or `\[…\]` is shown in a monospace equation span with an accessible `aria-label` (typesetting requires a math renderer and is out of scope for this build); `figure` renders its `content` as a caption. If a block has non-string/empty content or the published version has no blocks, a safe fallback is shown. No draft content is ever returned to or rendered for students.

---

### 12.16 PYQ (Previous Year Question) APIs

Mounted at `/api/v1/catalogue/pyqs`. These endpoints manage canonical PYQs that can be mapped to multiple topics. A PYQ is stored once and deduplicated across topic and unit queries.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/catalogue/pyqs` | operator / super_admin | Create a PYQ |
| GET | `/catalogue/pyqs` | operator / super_admin / student | List PYQs (students see verified + published only) |
| GET | `/catalogue/pyqs/:id` | operator / super_admin / student | Get a PYQ by ID |
| PATCH | `/catalogue/pyqs/:id` | operator / super_admin | Update a PYQ (optimistic concurrency via `__v`) |
| POST | `/catalogue/pyqs/:id/archive` | operator / super_admin | Archive a PYQ |
| POST | `/catalogue/pyqs/:pyqId/topics/:topicId` | operator / super_admin | Map a PYQ to a topic |
| DELETE | `/catalogue/pyqs/:pyqId/topics/:topicId` | operator / super_admin | Unmap a PYQ from a topic |
| GET | `/catalogue/topics/:topicId/pyqs` | operator / super_admin / student | Get PYQs for a topic (deduplicated) |

**PYQ fields:**
- `questionText` (required) — the question text
- `parts` (optional) — array of `{ text, marks }` for multi-part questions
- `options` (optional) — array of `{ text, isCorrect }` for MCQ questions
- `marks` (required) — total marks
- `year` (optional) — exam year; required when `verificationState` is `verified`
- `session` (optional) — exam session; required when `verificationState` is `verified`
- `sourceLocator` (optional) — source paper/page reference
- `figureRefs` (optional) — array of figure/diagram references
- `solution` (optional) — solution text
- `verificationState` (required, enum: `verified`, `pending`, `retired`) — verification status
- `status` (enum from content status) — draft, in_review, changes_requested, approved, published, archived
- `topicMappings` (array of ObjectId refs to Topic) — topics this PYQ is mapped to

**Rules:**
- PYQs with `verificationState !== 'verified'` or `status !== 'published'` are never visible to students
- `year` and `session` are mandatory when `verificationState` is `verified`
- A PYQ can be mapped to multiple topics; topic/unit queries deduplicate results
- Operators can only map/unmap PYQs for subjects they are assigned to
- Archive/PUT/DELETE require `super_admin` or operator with subject scope
- All modifications are audited

---

### 12.17 PYQ-Topic Mapping APIs

Mounted at `/api/v1/catalogue/pyq-mappings`. These endpoints manage the many-to-many mapping between PYQs and topics. Each mapping is a first-class entity with its own status, review history, and audit trail. Archiving or deleting a mapping does not remove the canonical PYQ question.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/catalogue/pyq-mappings` | operator / super_admin | Create a PYQ-topic mapping |
| GET | `/catalogue/pyq-mappings` | operator / super_admin / student | List mappings (with optional `pyqId`, `topicId`, `status` filters) |
| GET | `/catalogue/pyq-mappings/:id` | operator / super_admin / student | Get a mapping by ID |
| PATCH | `/catalogue/pyq-mappings/:id` | operator / super_admin | Update a mapping (status, reviewComment; optimistic concurrency via `__v`) |
| POST | `/catalogue/pyq-mappings/:id/archive` | operator / super_admin | Archive a mapping |
| DELETE | `/catalogue/pyq-mappings/:id` | operator / super_admin | Delete a mapping |
| GET | `/catalogue/pyqs/:pyqId/mappings` | operator / super_admin / student | Get all topic mappings for a PYQ |
| GET | `/catalogue/topics/:topicId/mappings` | operator / super_admin / student | Get all PYQ mappings for a topic |

**PYQTopicMapping fields:**
- `pyqId` (required) — ObjectId ref to PYQ
- `topicId` (required) — ObjectId ref to Topic
- `status` (required, enum: `pending`, `verified`, `archived`) — mapping review status; defaults to `pending`
- `mappedBy` (ref to User) — actor who created the mapping
- `mappedAt` (Date) — when the mapping was created
- `reviewComment` (optional) — reviewer's comment
- `reviewedBy` (ref to User) — actor who reviewed the mapping
- `reviewedAt` (Date) — when the mapping was reviewed

**Rules:**
- Duplicate active pair prevention: a `pyqId` + `topicId` pair can only have one non-archived mapping (unique index enforces this)
- Archived mappings do not block creating a new mapping for the same pair
- Deleting or archiving a mapping does not remove the canonical PYQ question
- Operators can only create/update/delete mappings for subjects they are assigned to (via `checkScope`)
- When a mapping status changes to `verified`, `reviewedBy` and `reviewedAt` are auto-set
- All mapping changes are audited via `AuditLog`
- Students only see mappings for verified + published PYQs

---

### 12.18 PYQ Query Engine APIs

Mounted at `/api/v1/catalogue`. These endpoints return published, verified PYQs aggregated at topic, chapter, unit, and subject levels. Results are deduplicated by canonical PYQ ID — a PYQ mapped to multiple topics within the same aggregate appears only once. Only verified + published PYQs are returned; students additionally see only PYQs from subjects with applicable curriculum offerings.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/catalogue/topics/:topicId/pyqs` | operator / super_admin / student | Get PYQs for a topic |
| GET | `/catalogue/chapters/:chapterId/pyqs` | operator / super_admin / student | Get PYQs for a chapter (aggregated from all topics) |
| GET | `/catalogue/units/:unitId/pyqs` | operator / super_admin / student | Get PYQs for a unit (aggregated from all chapters) |
| GET | `/catalogue/subjects/:subjectId/pyqs` | operator / super_admin / student | Get PYQs for a subject (aggregated from all units) |

**Response:**
- `items` — array of PYQ objects (questionText, parts, options, marks, year, session, sourceLocator, figureRefs, solution, verificationState, status, topicMappings)
- `total` — total count of matching PYQs (after deduplication)

**Rules:**
- Only `verificationState === 'verified'` AND `status === 'published'` PYQs are returned
- Students see PYQs only from topics whose subject offering has `applicabilityStatus === 'verified'`
- Operators can only query PYQs for subjects they are assigned to (via `checkScope`)
- Results are sorted by year (descending), then createdAt (descending)
- Deduplication: same PYQ mapped to multiple topics within an aggregate appears once

---

### 12.19 File Upload APIs

Mounted at `/api/v1/catalogue/uploads`. These endpoints manage file uploads to private object storage with signed URL access. Binary file data is never stored in MongoDB — only metadata is persisted. Files are stored in a private directory and served via time-limited signed URLs.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/catalogue/uploads/initiate` | operator / super_admin | Initiate an upload (validates input, creates pending record) |
| POST | `/catalogue/uploads/:id/complete` | operator / super_admin | Mark an upload as completed after file is stored |
| GET | `/catalogue/uploads/:id` | operator / super_admin / student | Get upload metadata |
| GET | `/catalogue/uploads/:id/download` | operator / super_admin / student (optional auth) | Get time-limited signed download URL |
| GET | `/catalogue/uploads` | operator / super_admin / student | List uploads (with optional `status`, `subjectId`, `topicId`, `chapterId` filters) |
| POST | `/catalogue/uploads/:id/archive` | operator / super_admin | Archive an upload |
| DELETE | `/catalogue/uploads/:id` | operator / super_admin | Delete an upload (file + metadata) |

**FileUpload fields:**
- `originalName` (required) — original filename
- `mimeType` (required) — MIME type (validated against allowlist: pdf, png, jpeg, jpg, gif, webp, svg+xml)
- `fileSize` (required) — file size in bytes (validated against max limit)
- `storageKey` — unique key in object storage
- `storageProvider` — storage provider identifier (default: `local`)
- `status` (required, enum: `pending`, `completed`, `failed`, `archived`) — upload lifecycle state
- `uploadedBy` (ref to User) — actor who initiated the upload
- `uploadedAt` (Date) — when upload was completed
- `expiresAt` (Date) — when the upload record expires
- `checksum` — SHA-256 checksum of file content
- `topicId` / `chapterId` / `subjectId` (optional) — academic scope associations
- ...commonFields

**Rules:**
- Only `super_admin` and `operator` roles can initiate, complete, archive, or delete uploads
- Students can view metadata and download completed uploads
- MIME type and file size are validated at upload initiation
- Invalid MIME types are rejected with `400 INVALID_MIME_TYPE`
- Files exceeding the size limit are rejected with `400 FILE_TOO_LARGE`
- Operators can only access uploads for subjects they are assigned to (via `checkScope`)
- Private files are not publicly enumerable — listing requires authentication
- Download URLs are time-limited signed URLs (15-minute default TTL)
- Deleting an upload removes both the physical file and the metadata record
- All upload actions are audited via `AuditLog`

---

### 12.20 Student Onboarding and Academic Profile APIs

Mounted at `/api/v1/auth`. These endpoints handle student onboarding and academic profile management.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/onboarding` | student | Submit or update academic profile (college, programme, branch/discipline, batch, curriculum version, semester) |
| GET | `/auth/profile` | student | Get the current student's academic profile |
| PATCH | `/auth/profile` | student | Update academic profile (partial update; only provided fields are changed) |

**StudentProfile fields:**
- `userId` (ref to User, unique) — the student
- `collegeId` (ref to College, required) — selected college
- `programmeId` (ref to Programme, required) — selected programme
- `disciplineId` (ref to Discipline, required) — branch/discipline
- `academicBatchId` (ref to AcademicBatch, required) — cohort/batch
- `curriculumVersionId` (ref to CurriculumVersion, required) — curriculum version
- `semesterNumber` (required, int 1-12) — current semester
- `status` (required, enum: `pending`, `completed`) — profile lifecycle state
- `completedAt` (Date) — when profile was completed
- ...commonFields

**Rules:**
- Only students can access onboarding/profile endpoints
- All catalogue references (college, programme, discipline, academicBatch, curriculumVersion) must exist and be in `published` status
- Onboarding creates the profile; PATCH updates it with partial merges (only provided fields change, existing values preserved for unspecified fields)
- Profile is user-scoped (one profile per student)
- Server-side authorization and input validation enforced on every operation
- Semester must be between 1 and 12

---


### 12.21 Applicable Subject Offerings APIs

Mounted at `/api/v1/catalogue`. Returns subject offerings applicable to the authenticated student based on their academic profile.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/catalogue/subject-offerings/applicable` | student / operator / super_admin | Get applicable subject offerings for the current student |

**Response:**
- `items` — array of subject offerings matching the student's profile with `applicabilityStatus: 'verified'`
- `total` — total count

**Rules:**
- Only offerings with `applicabilityStatus: 'verified'` are returned
- Offerings must match the student's profile on semester, curriculum version, batch, and college
- Operators/super_admins without a profile receive an empty list


### 12.22 Student Published Catalog APIs

Mounted at `/api/v1/catalogue`. Returns a **published-only** hierarchical catalog for a subject offering, scoped to the authenticated student's applicable offerings. Drafts, in-review and archived entries are never returned.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/catalogue/student/catalog/:subjectOfferingId` | student (scoped) / operator / super_admin | Published-only unit → chapter → topic tree for an offering |

**Response:**
- `data.tree` — array of units; each unit has `chapters`, each chapter has `topics` (all filtered to `status: 'published'`).

**Rules:**
- Students may only read offerings present in their applicable offerings list (semester, curriculum version, batch, college); otherwise `404`.
- Only entries with `status: 'published'` are included; `draft`/`in_review`/`archived` are omitted (no draft leakage).
- Invalid `subjectOfferingId` (not a 24-hex ObjectId) → `400`; unauthenticated → `401`.


### 12.23 Catalogue Slug Path Resolution APIs

Mounted at `/api/v1/catalogue`. Resolves a hierarchical slug path to document IDs using published-only content. Used by student deep links so a refresh re-resolves the same topic and unavailable items return a neutral 404 (no existence leak for drafts).

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/catalogue/resolve` | student (scoped) / operator / super_admin | Resolve subjectOfferingId + optional unitSlug/chapterSlug/topicSlug to IDs |

**Query parameters:**
- `subjectOfferingId` (required, 24-hex ObjectId)
- `unitSlug` (optional)
- `chapterSlug` (optional; requires `unitSlug`)
- `topicSlug` (optional; requires `unitSlug` + `chapterSlug`)

**Response:**
- `data.offering`, `data.unit`, `data.chapter`, `data.topic` — resolved documents (`null` when not specified/absent).

**Rules:**
- Each segment must exist AND have `status: 'published'`; otherwise `404` (identical response whether missing or unpublished, to avoid leaking drafts).
- Slugs are unique within their parent (unit within offering, chapter within unit, topic within chapter).
- Invalid/missing `subjectOfferingId` → `400`; unauthenticated → `401`; offering not applicable to a student → `404`.


### 12.24 Student Progress and Resume APIs

Mounted at `/api/v1/catalogue`. Persists per-student topic progress, last academic location and completion events. All endpoints are **student-scoped to the authenticated user** (the server never accepts a `userId` from the body; writes always target `req.user.id`). Non-student roles receive `403`; unauthenticated → `401`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/catalogue/progress/:subjectOfferingId` | student | Get the current user's progress for an offering (empty shape if none) |
| PUT | `/catalogue/progress/:subjectOfferingId` | student | Create/update progress (upsert) for the current user's offering |
| GET | `/catalogue/resume` | student | Get the student's most recent safe resume location across offerings |

**Progress document (GET/PUT response):**
- `userId`, `subjectOfferingId` — ownership/offering
- `lastLocation` — `{ unitId, chapterId, topicId, unitSlug, chapterSlug, topicSlug }`
- `topics` — array of `{ topicId, status, completedAt }` where `status ∈ { not_started, in_progress, completed }`; `completedAt` is set when `status` is `completed`
- `createdAt`, `updatedAt`

**PUT body:** `{ lastLocation?: { unitId, chapterId, topicId, unitSlug, chapterSlug, topicSlug }, topics?: [{ topicId, status }] }` — both optional; provided topics merge with existing by `topicId`.

**Rules:**
- `subjectOfferingId` must be in the student's applicable offerings (semester/curriculum/batch/college, `applicabilityStatus: 'verified'`); otherwise `404`.
- Every `topicId` must exist, belong to the offering, and have `status: 'published'`; otherwise `404` (drafts/in-review/archived never accepted).
- Invalid `topicId`/`status`/ObjectId → `400`.
- `userId` is always taken from the session; body cannot target another user.
- Resume returns `hasResume: false` + `resume: null` when no usable progress.

**Resume safe-resolution:** The most recent progression (by `updatedAt`) that is applicable is inspected. If its `lastLocation.topicId` is still published and applicable, that is returned (resolved with `unitSlug`/`chapterSlug`). If the stored topic is no longer published/accessible (e.g. archived/deleted) or the offering is no longer applicable, resume falls back to the most recent completed/in-progress **published** topic in that offering, then to the next progression. If nothing available, `hasResume` is `false`. Drafts are never returned.

### 12.25 Student Bookmarks API

Mounted at `/api/v1/catalogue`. Bookmarks are **private to the owning student**; the server always derives `userId` from the session. A unique `(userId, entityType, entityId)` constraint prevents duplicate bookmarks.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/catalogue/bookmarks` | student | Bookmark a topic or PYQ |
| GET | `/catalogue/bookmarks` | student | List the current user's bookmarks (paginated) |
| DELETE | `/catalogue/bookmarks/:id` | student | Remove a bookmark the user owns |

**POST body:** `{ entityType: 'topic' \| 'pyq', entityId (24-hex ObjectId), subjectOfferingId? }`

**GET query:** `page`, `limit`, `entityType?`

**Rules:**
- `entityType` must be `topic` or `pyq`; otherwise `400`.
- The target entity must exist; topics must be `status: 'published'`; otherwise `404`.
- If `subjectOfferingId` is provided, the topic must belong to that offering; otherwise `400`.
- Duplicate bookmark → `409` (`DUPLICATE_RECORD`).
- Deleting another user's bookmark or a nonexistent bookmark → `404`.
- Unauthenticated → `401`.

### 12.26 Content Feedback / Content Reports API

Mounted at `/api/v1/catalogue`. Students report content issues (typos, inaccuracies, inappropriate content). Reports are visible to the owner (student) and to operators/super_admin for their assigned subjects. A unique `(userId, entityType, entityId)` constraint prevents duplicate reports per user per entity.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/catalogue/content-reports` | student | Create a content report |
| GET | `/catalogue/content-reports` | student / operator / super_admin | List reports (students see own only; operators see assigned-subject reports) |
| GET | `/catalogue/content-reports/:id` | student (owner) / operator / super_admin | Get a report |
| PATCH | `/catalogue/content-reports/:id/review` | operator / super_admin | Review/dismiss a report |

**POST body:** `{ entityType: 'topic' \| 'pyq' \| 'chapter', entityId (24-hex ObjectId), reason: 'error' \| 'inappropriate' \| 'inaccurate' \| 'other', description (1-1000 chars) }`

**GET query:** `page`, `limit`, `status?`, `entityType?`, `entityId?`

**PATCH body:** `{ status: 'reviewed' \| 'dismissed', reviewComment? }`

**Rules:**
- Duplicate report for the same entity → `409` (`DUPLICATE_RECORD`).
- Students can only read/report their own entities; reading another student's report → `404`.
- Operators can only read/review reports for subjects they are assigned to; otherwise `403`.
- Only operator/super_admin can review; students → `403`.
- Unauthenticated → `401`.

### 12.27 Scoped Search API

Mounted at `/api/v1/catalogue`. Searches across applicable subjects/topics/PYQs. Students only see published topics and verified/published PYQs, scoped to their applicable curriculum. Operators and super_admin see content per their normal visibility rules.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/catalogue/search` | student / operator / super_admin | Search topics and/or PYQs |

**GET query:** `q` (required, 1-200 chars), `contentType: 'topic' \| 'pyq' \| 'all'` (default `all`), `subjectOfferingId?`, `page`, `limit`

**Response:** `{ items: [{ ...doc, _contentType: 'topic' \| 'pyq' }], total, page, limit, pages, query }`

**Rules:**
- Missing/empty `q` → `400`; invalid `contentType` → `400`.
- Students: drafts, in-review, archived, pending/retired PYQs are never returned; curriculum applicability is enforced.
- No matches → `200` with empty `items` and `total: 0` (the empty result is captured, not an error).
- Unauthenticated → `401`.

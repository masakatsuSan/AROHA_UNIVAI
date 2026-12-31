# 06 — Database Audit (MongoDB / Mongoose)

**Database:** MongoDB via Mongoose (`^9.13.6`).  
**Note:** No live MongoDB instance is running in this container environment. This audit is based on complete static inspection of all Mongoose schemas (`auth/models.js`, `academic-catalogue/models.js`, `analytics/models.js`, `student360/models.js`) and seed scripts (`server/scripts/seed.js`). **No data or schemas were modified.**

---

## 1. Collection / Model Inventory (26 Models)

| Module | Model | Key Fields / Relations | Issues |
|---|---|---|---|
| `auth` | `User` | `email`, `passwordHash`, `role`, `status`, `emailVerified`, reset/verify tokens | Duplicate unique index on `email`; `timestamps: false` without `updatedAtMiddleware`. |
| `auth` | `Session` | `userId → User`, `tokenHash`, `expiresAt`, `revoked` | Duplicate unique index on `tokenHash`; missing TTL index on `expiresAt` (expired sessions accumulate forever). |
| `auth` | `AdminAssignment` | `operatorId → User`, `subjectId → Subject`, `grantedBy → User`, `status` | Compound unique `{ operatorId, subjectId }` (good). |
| `auth` | `OperatorInvitation` | `email`, `invitedBy → User`, `token`, `status`, `expiresAt` | Duplicate unique index on `token`; unique index on `email` blocks re-inviting an email after revocation/expiry! Should be partial unique `{ email: 1 }` where `{ status: 'pending' }`. |
| `auth` | `AuditLog` | `actorId → User`, `action`, `targetType`, `targetId`, `details`, `ipAddress` | Indexes OK; consider retention/TTL policy. |
| `auth` | `StudentProfile` | `userId → User`, `collegeId`, `programmeId`, `disciplineId`, `academicBatchId`, `curriculumVersionId`, `semesterNumber`, `status` | Duplicate unique index on `userId`. |
| `academic-catalogue` | `Institution`, `College`, `Programme`, `Discipline`, `AcademicBatch`, `CurriculumVersion` | Hierarchical refs to `Institution` | `timestamps: false` without `updatedAtMiddleware` (manual `updatedAt` updates required). |
| `academic-catalogue` | `Subject` | `institutionId`, `subjectCode`, `title`, `slug`, `disciplineScopes`, `status` | Good unique compound indexes. |
| `academic-catalogue` | `SubjectOffering` | `subjectId`, `institutionId`, `programmeId`, `disciplineId`, `collegeIds[]`, `academicBatchIds[]`, `curriculumVersionId`, `semesterNumber`, `availabilityScope`, `applicabilityStatus` | **Missing `status` field!** Indexes `{ institutionId, status }` and `{ subjectId, status }` reference a field not in the schema. Unique index `{ subjectId, curriculumVersionId, semesterNumber }` collides on `null` when optional fields are omitted. |
| `academic-catalogue` | `Unit` | `subjectId`, `subjectOfferingId`, `unitNumber`, `title`, `displayOrder`, `status` | **Missing `slug` field!** `unitCreateSchema` requires `slug`, but Mongoose strict mode strips it on save — breaking slug-based unit URLs. |
| `academic-catalogue` | `Chapter` | `subjectId`, `unitId`, `title`, `slug`, `displayOrder`, `status` | Clean indexes. |
| `academic-catalogue` | `Topic` | `subjectId`, `subjectOfferingId`, `unitId`, `chapterId`, `title`, `slug`, `displayOrder`, `learningObjectives[]`, `prerequisiteTopicIds[]`, `status` | `subjectOfferingId` and `unitId` are optional (could drift from `chapter.unitId`). |
| `academic-catalogue` | `TheoryContent` | `topicId`, `version`, `parentVersionId`, `blocks[]`, `status`, review/publish metadata, `__v` | Uses `versionKey: false` + manual `__v` field; `toSafeObject()` deletes `blocks` (unexpected footgun). |
| `academic-catalogue` | `PYQ` | `questionText`, `parts[]`, `options[]`, `marks`, `year`, `session`, `sourceLocator`, `figureRefs[]`, `solution`, `verificationState`, `status`, `topicMappings[]` | **Missing `subjectId` field!** Index `{ verificationState, status, subjectId }` and `content-gaps` query reference non-existent `subjectId`. Unique index `{ questionText, year, session }` may fail on long question texts (>1024B index key limit in older MongoDB/WiredTiger edge cases) and allows duplicates/collisions when `year`/`session` are `null`. **Duplicates `PYQTopicMapping` relationship.** |
| `academic-catalogue` | `PYQTopicMapping` | `pyqId → PYQ`, `topicId → Topic`, `status`, review fields | **Index `{ _modelType: 1, topicId: 1 }` references non-existent `_modelType` field!** Conflicts with `PYQ.topicMappings[]` array (dual source of truth). |
| `academic-catalogue` | `FileUpload` | `originalName`, `mimeType`, `fileSize`, `storageKey`, `storageProvider`, `status`, refs | Clean indexes. |
| `academic-catalogue` | `Progress` | `userId`, `subjectOfferingId`, `lastLocation`, `topics[]` | Uses `timestamps: true` (inconsistent with rest of schemas); unbounded `topics[]` OK for a single subject offering (~30-100 topics). |
| `academic-catalogue` | `Bookmark` | `userId`, `entityType ('topic'\|'pyq')`, `entityId`, `subjectOfferingId` | **`refPath: 'entityType'` mismatch!** Values are lowercase `'topic'`/`'pyq'`, while Mongoose model names are `'Topic'`/`'PYQ'` — `.populate('entityId')` will throw `MissingSchemaError`. |
| `academic-catalogue` | `ContentReport` | `userId`, `entityType`, `entityId`, `reason`, `description`, `status`, review fields | Unique `{ userId, entityType, entityId }` prevents a user from filing a second report on the same entity even after an earlier report is dismissed. |
| `analytics` | `AnalyticsEvent` | `event` (enum), `distinctId`, `sessionId`, `userId`, `timestamp`, `properties` | `ANALYTIC_EVENTS` omits `'route_changed'` sent by client. |
| `student360` | `Student360Access` | `actorId`, `targetStudentId`, `reason`, `ipAddress` | Clean indexes. |

---

## 2. Missing Documented Collections

Documented in `DATABASE_AND_DATA_DICTIONARY.md` §11.2 but absent from code:
- `questionPapers` (source paper provenance metadata — currently only flat `sourceLocator` string on `PYQ`)
- `pyqAttempts` (student question attempt records)
- `userActivitySummaries` (fast resume pointer; currently computed via `Progress.find().sort({ updatedAt: -1 })`)
- `contentRevisions` (separate revision table; currently handled inside `TheoryContent` versions)
- `consentRecords` (privacy / notice consent tracking)
- `eventOutbox` (reliable analytics forwarding buffer)

---

## 3. Summary of Schema Bugs Requiring Approval Before Migration

1. Add `slug: String` + unique index `{ subjectOfferingId: 1, slug: 1 }` on `Unit`.
2. Add `subjectId: ObjectId` (or remove bogus index/query) on `PYQ` and consolidate `PYQ.topicMappings[]` vs `PYQTopicMapping`.
3. Remove duplicate `index()` declarations (`User.email`, `Session.tokenHash`, `OperatorInvitation.token`, `StudentProfile.userId`).
4. Replace `SubjectOffering` indexes using non-existent `status` with `applicabilityStatus` (or add `status`).
5. Remove bogus `PYQTopicMapping` index on `_modelType`.
6. Fix `Bookmark` `refPath` casing mismatch (`entityType` vs `'Topic'`/`'PYQ'`).
7. Convert `OperatorInvitation` email unique index to partial unique index on `{ status: 'pending' }`.
8. Add TTL index on `Session.expiresAt` (optional, careful with audit retention).
9. Standardize `timestamps` / `updatedAtMiddleware` across schemas.

## 11. MongoDB data model

### 11.1 Design principles

- Design around actual query patterns, not only the conceptual ER diagram.
- Use separate documents for large or independently updated academic records.
- Embed small bounded arrays such as topic content blocks or question tags where atomic reads are useful.
- Use references for high-cardinality relationships and independently growing records.
- Use schema validation and unique indexes for invariants.
- Use pagination and projections for list endpoints.
- Do not store PDF binary data in MongoDB.
- Avoid unbounded arrays in student, subject or course documents.

MongoDB's official schema-design guidance recommends identifying workloads, mapping relationships, applying relevant data patterns and creating indexes around those access patterns. See: <https://www.mongodb.com/docs/manual/data-modeling/schema-design-process/>.

### 11.2 Core collections

| Collection | Purpose |
|---|---|
| `institutions` | MAKAUT institution record |
| `colleges` | Affiliated college records |
| `programmes` | B.Tech and other programme metadata |
| `disciplines` | EE, ECE, CSE, common and later branches |
| `academicBatches` | Admission batch / curriculum cohort |
| `curriculumVersions` | Official curriculum version |
| `subjects` | Canonical subject records |
| `subjectOfferings` | Subject applicability by programme, branch, batch, semester and college scope |
| `units` | Units under a subject syllabus version |
| `chapters` | Chapters under a unit |
| `topics` | Atomic learning topics |
| `topicContentVersions` | Versioned structured theory blocks |
| `questionPapers` | Source paper metadata |
| `pyqs` | Individual question records |
| `pyqMappings` | Many-to-many question-to-topic/chapter/unit links |
| `users` | Identity and account status |
| `studentProfiles` | Student academic profile |
| `adminAssignments` | Operator subject scope and permissions |
| `studentProgress` | Per-topic progress |
| `pyqAttempts` | Student question attempts |
| `bookmarks` | Saved topics/questions |
| `userActivitySummaries` | Fast last activity and resume pointer |
| `contentFeedback` | Incorrect content / question reports |
| `contentRevisions` | Academic content history |
| `adminAuditLogs` | Privileged operations |
| `consentRecords` | Notice / consent versions and choices |
| `eventOutbox` | Optional reliable event forwarding buffer |

### 11.3 Common field conventions

- Primary key: MongoDB `_id` (`ObjectId`).
- Timestamps: `createdAt`, `updatedAt`.
- Soft lifecycle: `status` field with explicit enum.
- Actor fields: `createdBy`, `updatedBy`, `reviewedBy`, `publishedBy` where appropriate.
- Academic version fields: `curriculumVersionId`, `contentVersion`, `effectiveFrom`, `effectiveTo` where relevant.
- Avoid storing redundant names where a reference plus a display projection is enough. Denormalize selected immutable display fields only when query performance requires it.

### 11.4 Main document shapes

The following are canonical shapes. Use Mongoose schemas with required fields, enums, min/max validation and indexes. The shapes are implementation guidance, not final code.

#### `subjects`

```javascript
{
  _id,
  institutionId,
  subjectCode,
  title,
  slug,
  disciplineScopes: ["COMMON", "EE"],
  description,
  status: "draft | active | archived",
  createdBy,
  updatedBy,
  createdAt,
  updatedAt
}
```

Unique index: `{ institutionId: 1, subjectCode: 1 }`. Slug uniqueness should be scoped to institution or route namespace.

#### `subjectOfferings`

```javascript
{
  _id,
  subjectId,
  institutionId,
  programmeId,
  disciplineId,
  collegeIds: [],               // empty / explicit policy for common availability
  academicBatchIds: [],
  curriculumVersionId,
  semesterNumber,
  courseCode,
  credits,
  applicabilityStatus: "verified | pending | retired",
  sourceDocumentId,
  verifiedBy,
  verifiedAt,
  createdAt,
  updatedAt
}
```

Do not infer that a subject applies to every college just because `collegeIds` is empty. Define an explicit `availabilityScope` such as `university_wide`, `selected_colleges`, or `programme_branch_batch` and validate it.

#### `units`

```javascript
{
  _id,
  subjectId,
  subjectOfferingId,
  curriculumVersionId,
  unitNumber,
  title,
  description,
  displayOrder,
  status: "draft | in_review | published | archived",
  createdBy,
  updatedBy,
  createdAt,
  updatedAt
}
```

Unique index: `{ subjectOfferingId: 1, unitNumber: 1 }`.

#### `chapters`

```javascript
{
  _id,
  subjectId,
  unitId,
  title,
  slug,
  displayOrder,
  status,
  createdBy,
  updatedBy,
  createdAt,
  updatedAt
}
```

Index: `{ unitId: 1, displayOrder: 1 }`. Validate that `subjectId` matches the parent unit.

#### `topics`

```javascript
{
  _id,
  subjectId,
  subjectOfferingId,
  unitId,
  chapterId,
  title,
  slug,
  displayOrder,
  learningObjectives: [],
  prerequisiteTopicIds: [],
  estimatedStudyMinutes,
  status: "draft | in_review | published | archived",
  currentContentVersion,
  createdBy,
  updatedBy,
  publishedAt,
  createdAt,
  updatedAt
}
```

Indexes:
- `{ chapterId: 1, slug: 1 }` unique;
- `{ subjectOfferingId: 1, status: 1, unitId: 1 }`;
- `{ subjectId: 1, status: 1 }`.

#### `topicContentVersions`

```javascript
{
  _id,
  topicId,
  versionNumber,
  blocks: [
    {
      blockId,
      type: "text | definition | formula | derivation | example | figure | note | warning | summary",
      title,
      body,
      latex,
      assetKey,
      displayOrder,
      metadata: {}
    }
  ],
  learningObjectives: [],
  prerequisites: [],
  sourceReferences: [],
  editorialStatus: "draft | in_review | approved | rejected | published",
  createdBy,
  reviewedBy,
  publishedBy,
  reviewComment,
  publishedAt,
  createdAt
}
```

Unique index: `{ topicId: 1, versionNumber: 1 }`. Never overwrite a published version in place. Create a new version, validate it, then atomically update the topic's `currentContentVersion` at publication.

#### `questionPapers`

```javascript
{
  _id,
  institutionId,
  subjectOfferingId,
  examType,
  examYear,
  semesterNumber,
  sessionLabel,
  sourceType: "official | verified_scan | contributed",
  sourceUrl,
  storageKey,
  copyrightStatus,
  verificationStatus: "pending | verified | rejected",
  uploadedBy,
  verifiedBy,
  verifiedAt,
  createdAt,
  updatedAt
}
```

#### `pyqs`

```javascript
{
  _id,
  questionPaperId,
  subjectId,
  questionNumber,
  questionPart,
  questionText,
  questionAssets: [],
  marks,
  answerType: "descriptive | numerical | objective | other",
  solutionBlocks: [],
  solutionStatus: "missing | draft | verified",
  difficulty: "easy | medium | hard | unknown",
  status: "draft | in_review | published | archived",
  createdBy,
  reviewedBy,
  createdAt,
  updatedAt
}
```

#### `pyqMappings`

```javascript
{
  _id,
  pyqId,
  subjectId,
  unitId,
  chapterId,
  topicId,
  mappingLevel: "topic | chapter | unit",
  mappingConfidence: "high | medium | needs_review",
  mappingRationale,
  verifiedBy,
  verifiedAt,
  createdBy,
  createdAt
}
```

A question can map to more than one topic. Query topic pages through `topicId`. Unit pages must deduplicate by `pyqId`, regardless of how many topic mappings exist. A unit-only mapping is valid when a question spans several topics and cannot honestly be assigned to one concept.

Indexes:
- `{ topicId: 1, mappingLevel: 1 }`;
- `{ unitId: 1, mappingLevel: 1 }`;
- `{ pyqId: 1, topicId: 1 }` unique when a topic mapping is created.

#### `users`

```javascript
{
  _id,
  fullName,
  emailNormalized,
  passwordHash,
  role: "student | operator | super_admin",
  accountStatus: "pending_verification | active | suspended | deletion_pending",
  emailVerifiedAt,
  lastLoginAt,
  authVersion,
  createdAt,
  updatedAt
}
```

Unique index: `{ emailNormalized: 1 }`. Never store raw passwords, access tokens or refresh tokens.

#### `studentProfiles`

```javascript
{
  _id,
  userId,
  institutionId,
  collegeId,
  programmeId,
  disciplineId,
  academicBatchId,
  currentSemester,
  academicProfileVerified: false,
  preferredLanguage,
  createdAt,
  updatedAt
}
```

Unique index: `{ userId: 1 }`. Keep profile data separate from authentication credentials.

#### `adminAssignments`

```javascript
{
  _id,
  userId,
  scopeType: "global | discipline | subject",
  disciplineIds: [],
  subjectIds: [],
  permissions: [
    "academic.read", "academic.create", "academic.update",
    "content.submit", "content.review", "content.publish",
    "pyq.manage", "revision.read"
  ],
  active,
  assignedBy,
  startsAt,
  endsAt,
  createdAt,
  updatedAt
}
```

A Super Admin is global through role and explicit permission policy; do not rely on a client-supplied scope.

#### `studentProgress`

```javascript
{
  _id,
  userId,
  subjectOfferingId,
  subjectId,
  unitId,
  chapterId,
  topicId,
  state: "not_started | in_progress | theory_completed | practice_started | completed",
  theorySectionsCompleted: [],
  theoryCompletionPercent,
  pyqAttemptCount,
  lastAccessedAt,
  startedAt,
  completedAt,
  updatedAt
}
```

Unique index: `{ userId: 1, topicId: 1, subjectOfferingId: 1 }`. Progress state is a learning record, not a claim that the student has mastered the concept.

#### `pyqAttempts`

```javascript
{
  _id,
  userId,
  pyqId,
  startedAt,
  submittedAt,
  answerText,
  answerAssetKeys: [],
  timeSpentSeconds,
  selfReportedConfidence,
  markingStatus: "unmarked | self_checked | verified",
  score,
  createdAt,
  updatedAt
}
```

Do not run AI grading silently. Any AI-assisted evaluation must be labelled and kept separate from official marks.

#### `bookmarks`

```javascript
{
  _id,
  userId,
  entityType: "topic | pyq",
  entityId,
  createdAt
}
```

Unique index: `{ userId: 1, entityType: 1, entityId: 1 }`.

#### `userActivitySummaries`

```javascript
{
  _id,
  userId,
  lastSeenAt,
  lastRoute,
  lastEventName,
  lastSubjectId,
  lastUnitId,
  lastChapterId,
  lastTopicId,
  lastSessionId,
  lastDeviceCategory,
  updatedAt
}
```

Unique index: `{ userId: 1 }`. This is a compact resume and admin summary, not the complete event history.

#### `contentFeedback`

```javascript
{
  _id,
  userId,
  entityType: "topic | topic_content | pyq | pyq_solution | mapping",
  entityId,
  category: "incorrect | unclear | missing | duplicate | wrong_mapping | other",
  message,
  status: "open | assigned | resolved | dismissed",
  assignedTo,
  resolutionNote,
  createdAt,
  updatedAt
}
```

Keep feedback visible to the assigned operator and Super Admin. Avoid including unnecessary personal information.

#### `contentRevisions` and `adminAuditLogs`

`contentRevisions` stores academic content history. `adminAuditLogs` stores privileged administrative actions. They have different purposes and should remain separate.

Audit event fields:
- actor user ID and role;
- action name;
- target entity type and ID;
- timestamp;
- request correlation ID;
- result (success / denied / failure);
- changed field names or safe before/after metadata;
- reason/comment when required.

Do not place raw passwords, tokens, sensitive form content or full student messages in audit logs.

#### `consentRecords`

```javascript
{
  _id,
  userId,
  noticeVersion,
  purpose,
  choice: "accepted | declined | withdrawn",
  capturedAt,
  source: "web | admin_import",
  metadata: {}
}
```

Separate essential account processing from optional analytics or marketing consent where legally and product-wise appropriate.

### 11.5 Data consistency rules

- A topic's `unitId` and `chapterId` must belong to the same subject and applicable syllabus version.
- A PYQ mapping must belong to the same subject offering / syllabus applicability or be explicitly marked cross-version.
- A student must only be served subject offerings applicable to their academic profile.
- A student progress record must belong to a real topic and valid subject offering.
- A published theory version must be immutable.
- Content publication, revision record and audit record should be written in one transaction where supported and required.
- Use MongoDB transactions for multi-document operations that must commit together; keep normal reads and single-document writes simple.

---

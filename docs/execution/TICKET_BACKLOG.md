## 27. First implementation ticket list

Build these in order. Do not start with the dashboard illustration or a large feature page.

### Ticket AROHA-001 — Repository skeleton
- Create `client` and `server` workspaces.
- Add lint / format scripts.
- Add `.env.example` and strict `.gitignore`.
- Add `/health` endpoint.
- Add structured error handler.

**Done when:** both apps run locally and health check returns service status.

### Ticket AROHA-002 — Mongo connection and model conventions
- Connect to development MongoDB.
- Add config validation.
- Add Mongoose connection lifecycle and graceful shutdown.
- Add timestamp and common status conventions.

**Done when:** server refuses to start with missing required config and connects cleanly with valid config.

### Ticket AROHA-003 — Academic catalogue models
- Add institution, college, programme, discipline, academic batch, curriculum version, subject and subject offering.
- Add indexes and validation.
- Add seed scripts and duplicate detection.

**Done when:** seeded records can represent common subject applicability across multiple engineering branches without duplicating the canonical subject.

### Ticket AROHA-004 — Authentication and account model
- Add user model, registration, email verification and login.
- Add secure refresh session handling.
- Add rate limits and password hashing.

**Done when:** student account lifecycle passes integration tests.

### Ticket AROHA-005 — Admin assignment and authorization
- Add admin assignments.
- Add `requireRole` and `requirePermission` middleware.
- Add resource-scope authorization in service layer.
- Add audit event for assignment changes.

**Done when:** test proves EE cannot edit an unassigned CSE topic and student cannot call an ops route.

### Ticket AROHA-006 — Academic hierarchy CMS
- Add units, chapters and topics.
- Add validation of parent relationships.
- Add operator create/edit UI.

**Done when:** one operator can build a subject tree and invalid parent combinations are rejected.

### Ticket AROHA-007 — Topic content editor
- Add structured theory blocks.
- Add draft/version/review workflow.
- Add preview.

**Done when:** operator can create a topic theory draft, submit it and Super Admin can publish an immutable version.

### Ticket AROHA-008 — PYQ mapping engine
- Add question paper and PYQ models.
- Add many-to-many topic mappings.
- Add topic/unit query endpoints and deduplication.

**Done when:** topic and unit pages show the correct set of questions with no duplicates.

### Ticket AROHA-009 — Student topic reader
- Add subject/unit/chapter/topic UI.
- Add theory renderer and PYQ list.
- Add deep links and mobile layout.

**Done when:** a student can complete the primary academic journey on Android mobile browser.

### Ticket AROHA-010 — Progress and analytics
- Add progress and attempts.
- Add event taxonomy and PostHog integration.
- Add user activity summary.

**Done when:** a student can resume the last topic, and the product funnel reports valid events.

---


## Expanded one-ticket-per-file backlog

Each implementation ticket has its own scope and acceptance document:

- [`AROHA-001 — Repository skeleton and development tooling`](./tasks/AROHA-001.md)
- [`AROHA-002 — MongoDB connection and model conventions`](./tasks/AROHA-002.md)
- [`AROHA-003 — Academic catalogue and curriculum data model`](./tasks/AROHA-003.md)
- [`AROHA-004 — Repeatable academic seed and validation scripts`](./tasks/AROHA-004.md)
- [`AROHA-005 — Registration, email verification and login`](./tasks/AROHA-005.md)
- [`AROHA-006 — Session lifecycle and protected route foundation`](./tasks/AROHA-006.md)
- [`AROHA-007 — Role and scope authorization (RBAC + assignments)`](./tasks/AROHA-007.md)
- [`AROHA-008 — Operator invitations and assignment management`](./tasks/AROHA-008.md)
- [`AROHA-009 — Unit, chapter and topic CMS APIs`](./tasks/AROHA-009.md)
- [`AROHA-010 — Operator dashboard and academic tree UI`](./tasks/AROHA-010.md)
- [`AROHA-011 — Structured topic theory content schema and editor`](./tasks/AROHA-011.md)
- [`AROHA-012 — Draft autosave, preview and revision history`](./tasks/AROHA-012.md)
- [`AROHA-013 — Review queue and immutable publishing workflow`](./tasks/AROHA-013.md)
- [`AROHA-014 — Question paper and PYQ question bank`](./tasks/AROHA-014.md)
- [`AROHA-015 — PYQ mapping editor and mapping APIs`](./tasks/AROHA-015.md)
- [`AROHA-016 — Topic, chapter and unit PYQ query engine`](./tasks/AROHA-016.md)
- [`AROHA-017 — File upload and object storage integration`](./tasks/AROHA-017.md)
- [`AROHA-018 — Student onboarding and academic profile`](./tasks/AROHA-018.md)
- [`AROHA-019 — Student shell, home and subject catalogue`](./tasks/AROHA-019.md)
- [`AROHA-020 — Chapter/topic browsing and deep links`](./tasks/AROHA-020.md)
- [`AROHA-021 — Student topic theory reader`](./tasks/AROHA-021.md)
- [`AROHA-022 — PYQ question detail and solution presentation`](./tasks/AROHA-022.md)
- [`AROHA-023 — Student progress and resume`](./tasks/AROHA-023.md)
- [`AROHA-024 — Bookmarks, search and content feedback`](./tasks/AROHA-024.md)
- [`AROHA-025 — Analytics event dictionary and instrumentation`](./tasks/AROHA-025.md)
- [`AROHA-026 — Super Admin overview and review operations`](./tasks/AROHA-026.md)
- [`AROHA-027 — Student 360 and privacy-gated activity timeline`](./tasks/AROHA-027.md)
- [`AROHA-028 — Content gap and operator quality analytics`](./tasks/AROHA-028.md)
- [`AROHA-029 — Security review and authorization regression suite`](./tasks/AROHA-029.md)
- [`AROHA-030 — Performance, backup/restore and pilot release`](./tasks/AROHA-030.md)

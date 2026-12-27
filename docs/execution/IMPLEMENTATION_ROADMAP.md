## 22. Implementation roadmap and engineering assignments

Estimates below are sequencing estimates, not a promise of delivery dates. The scope should be adjusted after the first implementation sprint and actual available hours are known.

### Phase 0 — Product and data foundation

**Goal:** lock the academic taxonomy and seed a small verified dataset.

Engineering work:
- create Git repository and client/server workspaces;
- set up React/Vite and Express;
- connect MongoDB;
- implement common error response, validation and logging;
- create institution, college, programme, discipline, subject and offering models;
- write repeatable seed/import scripts;
- validate parent-child academic relationships.

Academic operations:
- EE/ECE/CSE operators review initial subject list and curriculum mapping;
- each common subject gets a named owner and reviewer;
- Super Admin approves the first common-subject taxonomy.

Exit criteria:
- a student can be assigned a valid engineering academic profile;
- the API returns applicable subject offerings;
- duplicate and invalid academic mappings are rejected.

### Phase 1 — Identity, roles and authorization

Engineering work:
- registration, email verification, login and logout;
- secure session / refresh handling;
- user profile and student profile;
- operator assignment collection;
- authorization middleware and tests;
- audit log foundation.

Exit criteria:
- student, operator and Super Admin routes are isolated;
- EE operator cannot edit CSE-only material unless explicitly assigned;
- no role decision is trusted from the frontend.

### Phase 2 — Academic CMS

Engineering work:
- subject → unit → chapter → topic CRUD;
- structured theory block editor;
- versioned topic content;
- draft / review / approval / publish workflow;
- revision history and preview.

Academic operations:
- operators create a small representative topic set;
- Super Admin reviews editorial quality and consistency.

Exit criteria:
- operators can create and submit topics;
- Super Admin can approve and publish;
- students can only access published versions.

### Phase 3 — PYQ engine

Engineering work:
- paper and question metadata;
- individual PYQ records;
- mapping collection and validation;
- topic, chapter, unit and subject question queries;
- duplicate suppression;
- solution status and verification.

Exit criteria:
- topic page displays exact mapped questions;
- unit page shows deduplicated questions across all mapped levels;
- mapping corrections are auditable.

### Phase 4 — Student learning application

Engineering work:
- student shell and onboarding;
- subject / unit / chapter / topic routes;
- responsive topic reader;
- formula and figure rendering;
- PYQ viewer and solution panel;
- progress, resume and bookmark functions.

Exit criteria:
- student completes the core journey from subject to topic to PYQ;
- progress survives refresh and login on another device;
- mobile theory page is readable without horizontal overflow.

### Phase 5 — Analytics instrumentation

Engineering work:
- event dictionary and SDK integration;
- pseudonymous user identification;
- explicit academic events;
- active-time estimation;
- server-confirmed event forwarding for authoritative actions;
- privacy masking and event schema checks.

Exit criteria:
- funnel events are consistent;
- no personal secrets or answer text leak into analytics;
- event data can be segmented by subject, branch and semester.

### Phase 6 — Super Admin command centre

Engineering work:
- global overview;
- Student 360;
- activity timeline;
- operator and subject administration;
- content coverage and content-gap views;
- audit log explorer;
- export / deletion request workflow.

Exit criteria:
- Super Admin can answer what students use, where they stop and what content is missing;
- individual student access is audited;
- operators cannot access the global student analytics view.

### Phase 7 — Pilot hardening

Engineering work:
- automated test coverage on critical flows;
- OWASP-oriented access review;
- load test and profiling;
- database backup and restore drill;
- monitoring and alerting;
- production deployment and rollback practice.

Academic operations:
- verify every topic and PYQ in the pilot dataset;
- resolve open content reports;
- collect structured student feedback.

Exit criteria:
- acceptance checklist passes;
- known limitations are documented;
- launch is restricted to the initial MAKAUT engineering pilot.

### Suggested solo-developer delivery cadence

| Sprint | Focus | Main deliverable |
|---|---|---|
| Sprint 1 | Foundation + database | Running app and academic seed |
| Sprint 2 | Authentication + RBAC | Three role boundaries |
| Sprint 3 | Academic CMS | Topic hierarchy and editor |
| Sprint 4 | Content review + versioning | Publish workflow |
| Sprint 5 | PYQ mapping | Topic-specific question engine |
| Sprint 6 | Student learning UI | End-to-end academic path |
| Sprint 7 | Progress + resume | Persistent learning state |
| Sprint 8 | Analytics instrumentation | Reliable event capture |
| Sprint 9 | Super Admin | Student 360 and content gap views |
| Sprint 10 | Hardening | Security, performance and release candidate |

The schedule can expand. Do not remove validation, authorization or data-quality work to preserve a calendar estimate.

---

## 5. Functional requirements

Priority labels:
- **P0:** required for the first controlled release;
- **P1:** valuable after the first usable release;
- **P2:** later expansion.

### 5.1 Student application

| ID | Requirement | Priority | Acceptance condition |
|---|---|---:|---|
| STU-001 | Register and verify account | P0 | Student can create account and verify email |
| STU-002 | Login / logout / session refresh | P0 | Secure session lifecycle works across refresh |
| STU-003 | Academic onboarding | P0 | Student selects college, programme, branch, batch and semester |
| STU-004 | Subject list | P0 | Only applicable published subject offerings are displayed |
| STU-005 | Unit / chapter / topic navigation | P0 | Student can navigate the full academic tree |
| STU-006 | Topic theory reader | P0 | All published section blocks render correctly |
| STU-007 | Topic-specific PYQ list | P0 | Only published, correctly mapped questions appear |
| STU-008 | Unit PYQ list | P0 | Questions mapped to topics/chapters/that unit are deduplicated |
| STU-009 | PYQ detail and solution | P0 | Question metadata, marks, year and verified solution status are visible |
| STU-010 | Topic progress | P0 | Student progress is persisted on the server |
| STU-011 | Resume last topic | P0 | Student can continue from last academic location |
| STU-012 | Bookmark topic / PYQ | P1 | Student can save and remove bookmarks |
| STU-013 | Search subjects / topics / PYQs | P1 | Search results are scoped to applicable curriculum |
| STU-014 | Feedback / report content | P1 | Student can flag incorrect content or mapping |
| STU-015 | Revision mode | P2 | Concise revision flow across selected topics |

### 5.2 Academic CMS for operators

| ID | Requirement | Priority | Acceptance condition |
|---|---|---:|---|
| CMS-001 | Operator login | P0 | Operator sees only permitted operations |
| CMS-002 | Assigned subject dashboard | P0 | Assigned subjects and statuses are visible |
| CMS-003 | Create / edit unit | P0 | Unit order and title are validated |
| CMS-004 | Create / edit chapter | P0 | Chapter belongs to selected unit |
| CMS-005 | Create / edit topic | P0 | Topic belongs to correct chapter and parents |
| CMS-006 | Structured theory editor | P0 | Supports ordered blocks and safe rich content |
| CMS-007 | Add PYQ | P0 | Question text and exam metadata can be entered |
| CMS-008 | Map PYQ to topic(s) | P0 | Many-to-many mappings are supported and deduplicated in views |
| CMS-009 | Preview student view | P0 | Operator can preview unpublished changes |
| CMS-010 | Submit for review | P0 | Content enters review queue with author/version metadata |
| CMS-011 | Review / publish | P0 | Super Admin can approve, request changes or reject |
| CMS-012 | Revision history | P0 | Previous versions and change notes are recoverable |
| CMS-013 | Bulk syllabus import | P1 | Import preview, validation and error report exist |
| CMS-014 | PYQ batch import | P1 | Imported questions remain draft until validated |
| CMS-015 | Content completeness report | P1 | Operator can see missing theory, mappings and metadata |

### 5.3 Super Admin console

| ID | Requirement | Priority | Acceptance condition |
|---|---|---:|---|
| ADM-001 | Global overview | P0 | Aggregated operational KPIs load |
| ADM-002 | Manage users | P0 | Search, suspend, reactivate and inspect user records |
| ADM-003 | Manage operators | P0 | Invite, assign, revoke and suspend operators |
| ADM-004 | Global academic CMS | P0 | Super Admin can inspect/edit all subject scopes |
| ADM-005 | Review queue | P0 | Pending content can be reviewed and published |
| ADM-006 | Student 360 | P1 | Profile, progress and recent activity can be inspected with audit logging |
| ADM-007 | Activity stream | P1 | Filter by time, event, academic entity and user |
| ADM-008 | Funnel / retention analytics | P1 | Reports are based on defined events |
| ADM-009 | Content gap analytics | P1 | Missing-content signals are visible |
| ADM-010 | Operator productivity analytics | P1 | Content creation/review history is visible |
| ADM-011 | Audit log explorer | P0 | Administrative actions are searchable |
| ADM-012 | Privacy / retention settings | P1 | Consent, data export and deletion processes are manageable |
| ADM-013 | Feature flags | P2 | Features can be safely enabled for cohorts |

### 5.4 Explicitly excluded from v1

- YouTube search, embeds or transcript ingestion.
- Recommendation algorithms or personalized feeds.
- Student shorts, reels or social posts.
- Direct messaging or public discussion forum.
- Public leaderboards as a retention mechanism.
- Full AI-generated notes or unrestricted AI chat.
- Payment/subscription system.
- Native Android/iOS app.

---

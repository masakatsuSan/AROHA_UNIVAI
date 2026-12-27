# AROHA — Product, Design & Engineering Master Specification

**Document ID:** AROHA-ENG-MASTER-001  
**Version:** 1.0  
**Status:** Architecture baseline for implementation  
**Date:** 16 December 2026  
**Product:** AROHA — MAKAUT Engineering Academic Learning System  
**Initial academic scope:** Common engineering subjects, with EE, ECE and CSE subject operations  
**Initial architecture decision:** JavaScript MERN modular monolith; service extraction is a future scaling decision, not an MVP requirement.

> This document is the product and engineering contract for AROHA v1. It describes what is to be built, why it is being built, how the parts fit together, how they will be tested, and who owns each operation. It is not a claim that the application has already been implemented or deployed.

---

## 0. Executive decision record

### 0.1 Product definition

AROHA is a structured academic learning system. Its primary job is to take a student from a university subject to a specific concept, teach that concept through a consistent theory format, and connect that exact concept to relevant previous-year questions (PYQs).

The primary learning path is:

**Institution → Programme → Branch / Discipline → Academic batch → Semester → Subject → Unit → Chapter → Topic → Theory → Worked examples → Topic-mapped PYQs → Progress**

The topic is the smallest first-class learning destination. The student should not have to search a full question paper to find questions relevant to a topic.

### 0.2 Locked decisions

| Area | Decision |
|---|---|
| Pilot academic grouping | Common engineering subjects first |
| Institution scope | MAKAUT engineering ecosystem |
| Initial operator disciplines | EE, ECE and CSE |
| Product architecture | Simple MERN application with clear internal modules |
| Frontend | React + Vite |
| Backend | Node.js + Express |
| Database | MongoDB Atlas + Mongoose |
| Language | JavaScript; use JSDoc and runtime validation rather than forcing TypeScript into the first build |
| Academic content hierarchy | Subject → Unit → Chapter → Topic |
| Topic learning experience | Theory and relevant PYQs are the core; worked examples, formulae, derivations and revision sections support theory |
| Subject operations | Three scoped operators: EE Ops, ECE Ops, CSE Ops |
| Global control | One Super Admin with all product and academic administration permissions |
| Product analytics | Explicit event taxonomy; PostHog is the initial analytics candidate |
| Student data | First-party academic records in MongoDB; analytics events are pseudonymous and purpose-limited |
| Media | Object storage + CDN; do not store PDF binaries in MongoDB |
| YouTube | Not part of v1 |
| Recommendations feed | Not part of v1 |
| Social feed / shorts / marketplace | Not part of v1 |
| AI tutor | Not a dependency for the first usable academic release; it may be added after topic and PYQ quality is reliable |

### 0.3 Non-negotiable product principles

1. **Academic correctness before feature count.** A smaller verified curriculum is better than a large inaccurate catalogue.
2. **Topic-first navigation.** Every topic has a clear theory destination and an exact PYQ mapping.
3. **No content ambiguity.** Draft, reviewed, published, verified and archived are distinct states.
4. **No hidden academic changes.** Published content is versioned; old versions remain auditable.
5. **Measure useful learning, not vanity traffic.** A meaningful action is completing a topic section or attempting a mapped question—not merely opening a page.
6. **Role boundaries are enforced on the server.** Hiding a button in React is not authorization.
7. **Privacy is a product requirement.** Super Admin visibility is powerful but audited and purpose-limited.
8. **Start simple, preserve seams.** Build a modular monolith first. Extract services only when evidence justifies the operational cost.

### 0.4 What AROHA is not in v1

- Not a YouTube learning aggregator.
- Not a generic resource or link recommendation feed.
- Not a social-media product.
- Not a student ERP, attendance, fee or hostel-management system.
- Not a college LMS replacement.
- Not a generic AI chatbot that answers without a defined academic source.
- Not a marketplace for selling notes.

---

## 1. Product outcomes and success measures

### 1.1 North Star metric

**Weekly Active Learners (WAL):** unique students who complete at least one meaningful academic action in a rolling seven-day window.

A meaningful academic action is one of:
- a topic theory section marked complete after a qualifying interaction;
- a topic marked theory-complete;
- a PYQ attempt submitted;
- a revision test completed, if that feature is added later.

A page view alone does not qualify.

### 1.2 Supporting metrics

| Metric | Definition | Why it matters |
|---|---|---|
| Activation rate | New registered students who complete onboarding and open a topic within the activation window | Checks first-session value |
| D1 / D7 / D30 retention | Students returning on day 1 / within 7 days / within 30 days after activation | Checks continuing value |
| Topic-to-PYQ conversion | Topic viewers who open at least one mapped PYQ | Checks whether theory connects to exam preparation |
| PYQ attempt rate | PYQ viewers who submit an attempt | Measures active practice |
| Topic completion rate | Students who complete a topic divided by students who start it | Finds difficult or weak learning journeys |
| Search no-result rate | Searches with no useful result divided by total searches | Finds missing curriculum content |
| Content coverage | Applicable topics with published theory and at least one mapped PYQ | Measures academic completeness |
| Content correction rate | Published content items needing correction per review period | Monitors content quality |
| Active study time | Estimated foreground, non-idle interaction time | Approximate engagement; not proof of comprehension |
| Admin throughput | Topics / questions reviewed and published per operator | Monitors editorial operations |

### 1.3 Product hypotheses to validate

- H1: Students are more likely to study when content is arranged in their exact syllabus sequence.
- H2: Topic-specific PYQs reduce the friction between understanding theory and exam practice.
- H3: A consistent topic template reduces cognitive overhead and makes content quality more predictable.
- H4: Search failures and repeated topic exits can reveal where academic coverage or explanations need improvement.
- H5: Students return more often when they can resume the exact topic or question where they previously stopped.

Do not treat these hypotheses as facts until measured with student cohorts and interviews.

---

## 2. Reference-product analysis and design boundary

### 2.1 IITM Scholar Hub: what to learn from it

The public IITM Scholar Hub homepage uses a low-friction entry point, a clear hero, direct tool access, subject-level PYQ entry points, and simple resource navigation. Its public page also identifies that linked collections are maintained by contributors rather than being official IIT Madras question collections. Review the current public reference at: <https://iitm-scholar-hub.vercel.app/>.

AROHA should learn from these product principles:
- clear landing page with one obvious starting action;
- quick route into a student's current academic task;
- subject-oriented navigation;
- compact cards and clean hierarchy;
- visible ownership and provenance of contributed material;
- short navigation paths and shareable deep links.

### 2.2 What not to copy

Do not copy source code, logos, illustrations, exact page composition, proprietary assets, copywriting, colour system, screenshots or pixel-perfect styling from IITM Scholar Hub. Re-create the underlying interaction principles with AROHA's own component system, information architecture and visual identity.

### 2.3 Duolingo-inspired interaction quality

Use Duolingo as inspiration for warmth, feedback, approachable illustration and visual delight—not as a source for copying its mascot, characters, proprietary artwork, sounds or exact UI.

AROHA should feel like a serious academic product made less intimidating through thoughtful visual design:
- own 3D objects representing concepts (book, circuit, atom, waveform, gear, matrix, logic gate);
- gentle progress feedback and meaningful completion states;
- short, purposeful motion;
- clear hierarchy and generous spacing;
- no endless reward loops or manipulative streak pressure.

---

## 3. Users, roles and permissions

### 3.1 User types

| Role | Primary job | Typical access |
|---|---|---|
| Student | Learn a subject and practise mapped PYQs | Own profile, academic content, own progress, own attempts and bookmarks |
| EE Operator | Maintain assigned EE/common academic content | Assigned subject content and question mapping |
| ECE Operator | Maintain assigned ECE/common academic content | Assigned subject content and question mapping |
| CSE Operator | Maintain assigned CSE/common academic content | Assigned subject content and question mapping |
| Super Admin | Operate the entire platform | All academic/admin areas, operator management, product analytics and audited student support access |

Additional optional roles later: content reviewer, support agent, institutional moderator. Do not create these until there is a real operational need.

### 3.2 Permission matrix

| Capability | Student | Subject operator | Super Admin |
|---|---:|---:|---:|
| View published academic content | Yes | Yes | Yes |
| View unpublished content | No | Assigned scopes | All |
| Create / edit units, chapters, topics | No | Assigned scopes | All |
| Create / edit theory | No | Assigned scopes | All |
| Add / edit PYQs | No | Assigned scopes | All |
| Submit content for review | No | Yes | Yes |
| Review / approve content | No | Only if separately granted | Yes |
| Publish content | No | Only if explicitly granted | Yes |
| Archive content | No | Restricted | Yes |
| View own progress and attempts | Yes | No by default | Yes, under audited support access |
| View individual student timeline | No | No | Yes, audited |
| View aggregated product analytics | No | No by default | Yes |
| Manage operators / assignments | No | No | Yes |
| Change global settings | No | No | Yes |
| View global audit log | No | Own relevant actions only | Yes |

### 3.3 Authorization model

Use role + scope + permission checks.

- `role` identifies the broad account type: `student`, `operator`, `super_admin`.
- `adminAssignments` determines what academic content an operator can touch.
- `permissions` determines which operations are allowed within that scope.
- `scope` may be `global`, `discipline`, or explicit `subject` IDs.

Do not hardcode access checks such as `if (user.discipline === 'EE')` throughout the codebase. Centralize authorization in middleware and service policy functions.

### 3.4 Operator assignment policy

- EE Ops is initially assigned EE subjects and selected common subjects.
- ECE Ops is initially assigned ECE subjects and selected common subjects.
- CSE Ops is initially assigned CSE subjects and selected common subjects.
- A common subject may have one primary owner and one reviewer.
- Super Admin can create, change, suspend or revoke assignments.
- Every assignment change creates an admin audit record.

---

## 4. Academic domain and curriculum model

### 4.1 Academic hierarchy

```text
Institution (MAKAUT)
└── College
    └── Programme (e.g. B.Tech)
        └── Discipline / Branch (EE, ECE, CSE, etc.)
            └── Academic Batch / Curriculum Version
                └── Semester
                    └── Subject Offering
                        └── Subject
                            └── Unit
                                └── Chapter
                                    └── Topic
                                        ├── Topic Content Version(s)
                                        ├── PYQ Mappings
                                        └── Student Progress
```

### 4.2 Important distinction: subject identity vs subject applicability

A subject is an academic concept/course. A subject offering says where and when that course applies.

This distinction is necessary because a common subject may appear in multiple engineering branches, semesters or curriculum versions. Do not duplicate the full topic content for every branch if the underlying syllabus is identical.

Recommended entities:
- `subjects`: canonical subject record;
- `subjectOfferings`: mapping of a subject to programme, branch, semester, curriculum year and applicable college scope;
- `curriculumVersions`: version of the official curriculum;
- `units`, `chapters`, `topics`: canonical subject hierarchy;
- `syllabusMappings`: mapping from official syllabus wording to AROHA topics.

If two branches have materially different syllabi for the same named subject, use separate offerings and, where needed, separate syllabus versions or separate subject records. Do not force them into one tree merely because the title is similar.

### 4.3 Topic as the atomic learning unit

Every topic must support:
- stable ID and readable slug;
- subject, unit and chapter relationships;
- learning objective(s);
- optional prerequisite topics;
- ordered theory sections;
- formulae and derivations;
- worked examples;
- diagrams or figures where relevant;
- common mistakes / exam cautions;
- mapped PYQs;
- estimated study time (optional editorial estimate, not a guarantee);
- published content version;
- verification state and source metadata.

### 4.4 Topic content template

The topic editor should offer standard section blocks:

1. Introduction / learning objective.
2. Prerequisites (optional).
3. Conceptual explanation.
4. Formal definition / statement.
5. Formulae and notation.
6. Derivation / proof (when appropriate).
7. Worked examples.
8. Diagram / figure (when appropriate).
9. Common mistakes / misconceptions.
10. Exam relevance / question-solving cues.
11. Quick revision summary.
12. Related PYQs (automatically assembled from verified mappings).

Not all blocks are mandatory for every topic. The editor should show a completion checklist, not force irrelevant blocks.

### 4.5 Academic data provenance

Every subject offering, syllabus version, question paper and PYQ should retain:
- source document title;
- official source URL or upload record;
- academic year / curriculum year;
- page number or source locator when applicable;
- uploader / contributor;
- verification status;
- reviewer and verification timestamp;
- copyright / permission note where applicable.

A publicly accessible file is not automatically permitted for re-hosting. If redistribution rights are unclear, store metadata and link to the source rather than copying the file.

### 4.6 MAKAUT source-of-truth process

Use official MAKAUT material first. Verify every imported college, course code, syllabus version and academic year against official documents before publishing. Official starting points:
- Affiliated-college information: <https://makautwb.ac.in/page.php?id=194>
- Syllabus / curriculum: <https://www.makautwb.ac.in/page.php?id=195>
- University home: <https://makautwb.ac.in/>

The official site and its documents can change. Every import must store the exact source URL and date of verification. Do not hardcode third-party claims about the number of colleges or students as permanent facts.

---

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

## 6. Information architecture and frontend route map

### 6.1 Public routes

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/login` | Login |
| `/register` | Registration |
| `/verify-email` | Email verification |
| `/privacy` | Privacy notice |
| `/terms` | Terms |
| `/subjects` | Public subject directory, if enabled |
| `/subjects/:subjectSlug` | Public subject overview |

### 6.2 Student routes

| Route | Purpose |
|---|---|
| `/app` | Student home / resume learning |
| `/app/onboarding` | Academic profile setup |
| `/app/subjects` | Applicable subjects |
| `/app/subjects/:subjectSlug` | Subject overview |
| `/app/subjects/:subjectSlug/units/:unitSlug` | Unit overview |
| `/app/chapters/:chapterSlug` | Chapter overview |
| `/app/topics/:topicSlug` | Topic theory reader |
| `/app/topics/:topicSlug/pyqs` | PYQs mapped to this topic |
| `/app/units/:unitSlug/pyqs` | Unit-level PYQs |
| `/app/pyqs/:pyqId` | PYQ detail and solution |
| `/app/progress` | Personal progress |
| `/app/bookmarks` | Saved topics and questions |
| `/app/settings` | Account and academic profile |

Use stable IDs internally; use human-readable slugs and course codes in public URLs where possible. The backend must resolve the slug and still enforce academic applicability and access rules.

### 6.3 Operator routes

| Route | Purpose |
|---|---|
| `/ops` | Operator home |
| `/ops/subjects` | Assigned subject list |
| `/ops/subjects/:subjectId` | Subject workspace |
| `/ops/units/:unitId` | Unit management |
| `/ops/chapters/:chapterId` | Chapter management |
| `/ops/topics/:topicId/edit` | Topic metadata editor |
| `/ops/topics/:topicId/content` | Theory editor |
| `/ops/topics/:topicId/pyqs` | Topic PYQ mapping |
| `/ops/pyqs` | Question bank management |
| `/ops/review-queue` | Review status / submitted changes |
| `/ops/revisions` | Content history |
| `/ops/profile` | Operator profile |

### 6.4 Super Admin routes

| Route | Purpose |
|---|---|
| `/super-admin` | Command centre |
| `/super-admin/users` | User search and management |
| `/super-admin/users/:userId` | Student 360 |
| `/super-admin/activity` | Activity explorer |
| `/super-admin/analytics` | Product analytics |
| `/super-admin/analytics/funnels` | Learning funnels |
| `/super-admin/analytics/retention` | Cohort retention |
| `/super-admin/analytics/interest` | Academic interest signals |
| `/super-admin/content-gaps` | Missing content and search gaps |
| `/super-admin/subjects` | Global subject management |
| `/super-admin/operators` | Operator management |
| `/super-admin/review-queue` | Global content review |
| `/super-admin/audit-logs` | Admin audit history |
| `/super-admin/settings` | Global settings |

### 6.5 Navigation behavior

**Desktop student shell**
- Left sidebar: Home, Subjects, Progress, Bookmarks.
- Main area: current page.
- Optional right panel on topic page: topic outline and progress.
- Top bar: AROHA mark, academic context, search, profile.

**Mobile student shell**
- Compact top bar.
- Bottom navigation: Home, Subjects, Progress, Saved, Profile.
- Topic reader uses a scrollable single column.
- Topic section navigation may use a collapsible bottom sheet or compact sticky tabs.

**Operator shell**
- Left sidebar: Assigned subjects, Review queue, Revisions.
- Main area: academic tree and editor.
- Preview mode toggle.

**Super Admin shell**
- Separate shell and colour accent to signal privileged operations.
- Navigation: Overview, Users, Analytics, Academic CMS, Operators, Audit, Settings.
- Destructive actions require confirmation and produce audit records.

---

## 7. Wireframe specifications

These are structural wireframes, not final pixel designs. The final UI should be implemented with reusable components and responsive breakpoints.

### 7.1 Student home

```text
┌─────────────────────────────────────────────────────────────────────┐
│ AROHA        Search subjects, topics or PYQs             Profile     │
├───────────────┬─────────────────────────────────────────────────────┤
│ Home          │ Good morning, [Student]                              │
│ Subjects      │ Continue learning                                    │
│ Progress      │ ┌─────────────────────────────────────────────────┐ │
│ Saved         │ │ Engineering Mathematics · Unit 1 · Limits        │ │
│               │ │ Continue topic  →                                 │ │
│               │ └─────────────────────────────────────────────────┘ │
│               │ Your subjects                                        │
│               │ ┌────────────┐ ┌────────────┐ ┌────────────┐         │
│               │ │ Subject A  │ │ Subject B  │ │ Subject C  │         │
│               │ │ Units/topics│ │ Units/topics│ │ Units/topics│         │
│               │ └────────────┘ └────────────┘ └────────────┘         │
│               │ Recent progress                                      │
│               │ Topic · Theory completed · 2 PYQs attempted          │
└───────────────┴─────────────────────────────────────────────────────┘
```

Home should prioritize the next useful academic action. Avoid recommendation carousels, random content tiles and unnecessary promotional panels.

### 7.2 Subject page

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Subjects / Engineering Mathematics                                  │
│ Engineering Mathematics    Semester 1   [Course code]                │
│ Subject overview · syllabus version · content coverage              │
├─────────────────────────────────────────────────────────────────────┤
│ Units                                                               │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │ Unit 1  Differential Calculus                        3 chapters  │ │
│ │ Chapter 1  Limits & Continuity                       4 topics    │ │
│ │ Chapter 2  Differentiation                            5 topics    │ │
│ └─────────────────────────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │ Unit 2  ...                                                      │ │
│ └─────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

### 7.3 Topic reader

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Subject / Unit 1 / Chapter 1 / Limits                               │
├───────────────────────────────┬─────────────────────────────────────┤
│ TOPIC OUTLINE                 │ Limits                              │
│ ○ Introduction                │ Learning objective                  │
│ ○ Definition                  │ Theory section                      │
│ ○ Properties                  │ [Readable structured content]       │
│ ○ Worked examples             │                                     │
│ ○ Common mistakes             │ Formulae / derivation                │
│ ○ PYQs                        │ Worked example                      │
│                               │                                     │
│ Progress: In progress         │ [Mark section complete]              │
│                               │                                     │
│                               │ Relevant previous-year questions     │
│                               │ 2025 · 5 marks · Open question →     │
│                               │ 2024 · 3 marks · Open question →     │
└───────────────────────────────┴─────────────────────────────────────┘
```

The topic page should keep theory and its mapped PYQs connected. Do not place unrelated recommendations between them.

### 7.4 Operator CMS

```text
┌─────────────────────────────────────────────────────────────────────┐
│ AROHA OPS       EE Operator                           Preview / Save │
├────────────────┬────────────────────────────────────────────────────┤
│ Assigned       │ Subject: Engineering Mathematics                    │
│ Subjects       │ Unit 1 > Chapter 1 > Limits                          │
│ Review queue   │                                                    │
│ Revisions      │ Topic metadata                                      │
│                │ Title: [Limits________________________]              │
│                │ Learning objective: [_________________]              │
│                │                                                    │
│                │ Theory blocks                                       │
│                │ [Definition block]                                  │
│                │ [Theory block]                                      │
│                │ [Formula block]                                     │
│                │ [+ Add block]                                       │
│                │                                                    │
│                │ Mapped PYQs                                         │
│                │ [Add existing question] [Create question]            │
│                │                                                    │
│                │ [Save draft] [Preview] [Submit for review]            │
└────────────────┴────────────────────────────────────────────────────┘
```

The CMS must prevent invalid parent-child relationships. If an operator changes the chapter, the topic must be revalidated against the new unit and subject.

### 7.5 Super Admin command centre

```text
┌─────────────────────────────────────────────────────────────────────┐
│ AROHA CONTROL CENTRE                              Super Admin        │
├────────────────┬────────────────────────────────────────────────────┤
│ Overview       │ Active learners · New students · Retention          │
│ Students       │ ┌──────────┐ ┌──────────┐ ┌──────────┐               │
│ Activity       │ │ WAL      │ │ D7       │ │ PYQ rate │               │
│ Analytics      │ └──────────┘ └──────────┘ └──────────┘               │
│ Academic CMS   │ Learning funnel                                      │
│ Content gaps   │ Registered → Onboarded → Topic → PYQ attempted       │
│ Operators      │                                                      │
│ Audit logs     │ Content coverage by subject / unit                   │
│ Settings       │ Search failures · pending reviews · reported errors   │
└────────────────┴────────────────────────────────────────────────────┘
```

### 7.6 Student 360

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Student 360       Internal user ID             [Support access log]  │
├─────────────────────────────────────────────────────────────────────┤
│ Academic profile: College · Branch · Batch · Semester                │
│ Lifecycle: New / Activated / Retained / Dormant / Reactivated         │
│                                                                       │
│ Progress: Subjects · Units · Topics · PYQ attempts                    │
│ Interest signals: topic visits · active time · bookmarks · attempts   │
│                                                                       │
│ Activity timeline                                                    │
│ 09:15 Topic opened: Limits                                            │
│ 09:18 Theory section completed                                        │
│ 09:22 PYQ opened                                                      │
│ 09:26 Attempt submitted                                               │
│                                                                       │
│ Filters: date · subject · unit · topic · event                        │
└─────────────────────────────────────────────────────────────────────┘
```

Access to an individual profile must be recorded. Passwords, refresh tokens, raw authentication secrets and private typed text are never displayed.

---

## 8. Visual design system

### 8.1 Visual direction

**Direction:** premium academic clarity + friendly 3D learning cues.

The product must feel trustworthy enough for serious engineering study and warm enough to make a large syllabus approachable. 3D art supports orientation and feedback; it does not compete with the theory text.

### 8.2 Provisional design tokens

These are initial implementation tokens and can be refined in a design review before full UI polish.

| Token | Suggested value | Usage |
|---|---|---|
| `--aroha-ink` | `#17172B` | Main text / dark surfaces |
| `--aroha-primary` | `#6757E8` | Main brand action |
| `--aroha-primary-soft` | `#EEEAFE` | Selected states / soft backgrounds |
| `--aroha-canvas` | `#FAFAF7` | Main page background |
| `--aroha-surface` | `#FFFFFF` | Cards and content surfaces |
| `--aroha-success` | `#27865B` | Completed / verified |
| `--aroha-warning` | `#B87921` | Pending / needs review |
| `--aroha-danger` | `#C44B55` | Error / destructive action |
| `--aroha-border` | `#E7E7ED` | Dividers and card outlines |

Keep contrast accessible. Do not communicate status using colour alone; include text or icons.

### 8.3 Typography and layout

- Use a highly readable sans-serif family with consistent numeral rendering.
- Body text should be comfortable for long theory pages; avoid tiny grey text.
- Use a restrained type scale: display, page title, section title, body, caption.
- Base spacing grid: 4px; most component spacing uses multiples of 4 or 8.
- Maximum theory reading width: approximately 760–820px on desktop.
- Touch targets: aim for at least 44px in the mobile interface.
- Keep line lengths readable; avoid full-width formula paragraphs.

### 8.4 3D object system

Use custom AROHA objects instead of copying a third-party mascot.

Suggested object families:
- Common engineering: dimensional cube, book, mathematical sphere, waveform.
- EE: circuit board, transformer, rotating motor, waveform.
- ECE: signal wave, antenna, transistor, modulation graph.
- CSE: logic gate, data structure cube, terminal tile, binary object.

Implementation strategy:
1. Start with pre-rendered WebP/AVIF 3D illustrations for reliable performance.
2. Use Rive or Lottie for compact animation where state feedback genuinely benefits.
3. Use real-time WebGL / React Three Fiber only for one or two justified interactive scenes; do not make the whole dashboard a 3D canvas.
4. Lazy-load large art assets and provide static fallbacks.
5. Respect `prefers-reduced-motion`; never make content dependent on animation.
6. Avoid autoplaying sounds, forced streaks, flashing elements or game mechanics that distract from study.

### 8.5 Motion rules

- Small hover / press feedback: 120–180ms.
- Page transitions: 160–240ms, subtle.
- Completion animation: short, skippable and not repeated every time a page re-renders.
- Skeleton loaders instead of empty flashing layouts.
- No animation on every scroll or every paragraph.

### 8.6 Component library

Build reusable components:
- `AppShell`, `StudentSidebar`, `MobileBottomNav`, `OpsShell`, `SuperAdminShell`;
- `SubjectCard`, `UnitAccordion`, `ChapterRow`, `TopicRow`, `ProgressRing`;
- `TheoryBlock`, `FormulaBlock`, `DerivationBlock`, `ExampleBlock`, `FigureBlock`;
- `PyqCard`, `PyqMetadata`, `SolutionPanel`, `TopicPyqList`;
- `Breadcrumbs`, `AcademicContextHeader`, `SearchCommand`;
- `StatusBadge`, `VerificationLabel`, `ContentCoverageBar`;
- `DataTable`, `FilterBar`, `EmptyState`, `ErrorState`, `Skeleton`;
- `ContentEditor`, `BlockToolbar`, `RevisionCompare`, `PublishDialog`;
- `MetricCard`, `FunnelView`, `ActivityTimeline`, `Student360Panel`.

### 8.7 Responsive breakpoints

Use a mobile-first layout with breakpoints approximately:
- small: 0–639px;
- medium: 640–1023px;
- large: 1024–1279px;
- extra large: 1280px and above.

Do not assume desktop admin tables fit on mobile. Provide horizontal scrolling or responsive row cards, and keep operator editing usable on tablets.

---

## 9. Technology stack and implementation tags

### 9.1 MVP stack

| Layer | Technology | Reason |
|---|---|---|
| Frontend | React + Vite | Fast SPA development and component reuse |
| Language | JavaScript + JSDoc | Matches the initial team workflow; runtime validation supplies safer boundaries |
| Routing | React Router | Route-level shells, nested academic paths and protected routes |
| Styling | Tailwind CSS + CSS variables | Consistent design tokens and rapid responsive layouts |
| UI primitives | Radix UI / shadcn-style components | Accessible dialogs, menus, tabs and forms; style them as AROHA |
| Motion | Framer Motion or CSS transitions | Small purposeful transitions |
| 3D / illustration | Optimized WebP/AVIF first; Rive/Lottie selectively; React Three Fiber only when needed | Performance-first visual delight |
| Server | Node.js + Express | Single service boundary for initial product |
| Database | MongoDB Atlas + Mongoose | Academic content and student records |
| Validation | Zod | Validate API inputs and shared frontend forms |
| Auth | Argon2id or bcrypt + secure cookie-based session/refresh design | Password protection and session controls |
| Storage | S3-compatible object storage (e.g. S3 / R2) | PDF and image storage outside MongoDB |
| CDN / edge | Hosting-provider CDN / Cloudflare | Static delivery and basic edge protection |
| Analytics | PostHog candidate | Events, funnels, retention, paths and trends |
| Error monitoring | Sentry or equivalent | Frontend/backend errors |
| Logs | Structured JSON logs with Pino | Queryable operational logs |
| Testing | Vitest, Testing Library, Supertest, Playwright | Unit, API, UI and end-to-end coverage |
| Load testing | k6 | Reproducible load tests |
| CI | GitHub Actions | Lint, test, build and deploy workflow |

### 9.2 Suggested package groups

**Client**
- `react`, `react-dom`, `react-router-dom`;
- `tailwindcss`, `postcss`, `autoprefixer`;
- `@tanstack/react-query` for server-state fetching and caching;
- `react-hook-form`, `zod`, `@hookform/resolvers`;
- `framer-motion` for restrained motion;
- `lucide-react` for consistent icons;
- `katex` or `react-katex` for formula rendering;
- `dompurify` only for safe rendering of any permitted sanitized HTML output (prefer structured blocks).

**Server**
- `express`, `mongoose`, `zod`;
- `argon2` or `bcrypt`;
- `helmet`, `cors`, `cookie-parser`, rate-limit middleware;
- `pino`, `pino-http`;
- `jose` if JWT-based token handling is chosen;
- object-storage SDK compatible with selected provider;
- `vitest`, `supertest` for tests.

**Later / conditional**
- `ioredis` + `bullmq` when background jobs or distributed rate limiting are required;
- OpenTelemetry SDK when tracing across API and worker processes becomes valuable;
- Redis cache only after query and response profiling identifies repeated expensive reads.

Do not blindly install every package at project creation. Lock versions, review security advisories, and keep a dependency update process.

---

## 10. System architecture

### 10.1 MVP architecture: modular monolith

```mermaid
flowchart TB
    U[Student / Operator / Super Admin] --> CDN[CDN + WAF]
    CDN --> WEB[React + Vite Web App]
    WEB --> API[Express API]
    API --> AUTH[Auth Module]
    API --> ACADEMIC[Academic Module]
    API --> CMS[Content CMS Module]
    API --> LEARN[Learning / Progress Module]
    API --> ANALYTICS[Analytics Adapter]
    API --> AUDIT[Audit Module]
    AUTH --> DB[(MongoDB Atlas)]
    ACADEMIC --> DB
    CMS --> DB
    LEARN --> DB
    AUDIT --> DB
    CMS --> OBJ[Object Storage]
    WEB --> PH[PostHog / Product Analytics]
    API --> LOG[Error + Structured Logs]
```

All modules run inside one Express deployment initially. Keep module boundaries in code so future extraction is possible without starting with a distributed system.

### 10.2 Internal backend module boundaries

```text
server/src/
  app.js
  server.js
  config/
  middleware/
  shared/
    errors/
    validation/
    authz/
    pagination/
    logging/
  modules/
    auth/
    users/
    institutions/
    colleges/
    programmes/
    disciplines/
    curricula/
    subjects/
    units/
    chapters/
    topics/
    topic-content/
    pyqs/
    progress/
    bookmarks/
    analytics/
    admin/
    audit/
    consent/
  integrations/
    storage/
    analytics-provider/
    email/
  jobs/                 # added when async workload needs it
  tests/
```

Every module should contain its routes, controller, service, model (if private to that module), validators, policies and tests. Cross-module access should happen through service functions, not by importing another module's controller.

### 10.3 Future distributed architecture

Do not deploy this on day one. This is the planned decomposition if usage, team size or deployment constraints justify it.

```mermaid
flowchart TB
    CLIENT[React Web / Mobile Web] --> EDGE[CDN + WAF + Load Balancer]
    EDGE --> GATE[API Gateway / BFF]
    GATE --> AUTH[Identity Service]
    GATE --> ACADEMIC[Academic Catalog Service]
    GATE --> CONTENT[Content Service]
    GATE --> LEARNING[Learning Progress Service]
    GATE --> ANALYTICS[Event Ingestion Service]
    GATE --> ADMIN[Admin Operations Service]
    CONTENT --> QUEUE[Message Queue]
    LEARNING --> QUEUE
    QUEUE --> WORKERS[Background Workers]
    WORKERS --> FILES[Object Storage]
    AUTH --> DB1[(Identity DB / Collection Boundary)]
    ACADEMIC --> DB2[(Academic Data)]
    CONTENT --> DB2
    LEARNING --> DB3[(Learning Data)]
    ANALYTICS --> EVENTSTORE[(Analytics Store / Vendor)]
    ADMIN --> DB4[(Audit / Admin Data)]
    GATE --> CACHE[(Redis Cache / Rate Limits)]
```

### 10.4 Future service extraction candidates

| Candidate service | Owns | Extract only when |
|---|---|---|
| Identity service | Authentication, sessions, user identity and roles | Identity needs independent security/release ownership or scale |
| Academic catalog service | Institutions, colleges, programmes, subjects, units, chapters, topics | Catalog traffic and academic workflows need independent scale/ownership |
| Content service | Theory versions, PYQs, mappings, reviews and publication | Content workflow becomes a distinct high-throughput domain |
| Learning service | Student progress, bookmarks, attempts, learning sessions | Student writes become a separate scaling bottleneck |
| Event ingestion service | Event validation, batching, routing and analytics export | Analytics event volume affects API response performance |
| File processing worker/service | PDF validation, image processing, scanning and conversion | File jobs consume significant CPU or require independent worker scaling |
| Notification service | Email and in-app notifications | Notification workload and retry policies justify isolation |

**Rule:** a module is not a microservice merely because it has a separate folder. A service is independently deployable, has clear ownership, contracts, observability and failure behavior. Avoid service extraction solely for fashionable architecture.

### 10.5 Async jobs

Initially, synchronous CRUD operations are enough for academic content. Add a background queue when imports, exports, file scanning, analytics forwarding or large processing jobs can block normal API requests.

Candidate queue: BullMQ on Redis. Jobs must be idempotent because queues may retry or redeliver work. Use retry with exponential backoff, dead-letter/failure inspection, concurrency controls and a job ID/deduplication strategy.

Initial job types:
- `syllabus.import.validate`;
- `pyq.bulk-import.validate`;
- `file.scan`;
- `file.metadata.extract`;
- `analytics.event.forward`;
- `student.export.generate`;
- `account.deletion.execute`;
- `daily.metrics.aggregate`.

Do not introduce Kafka for the pilot. BullMQ is sufficient for the first asynchronous workflows. Consider a durable event streaming platform only after measured throughput and multi-consumer needs exceed the simple queue model.

---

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

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create student account |
| POST | `/auth/login` | Authenticate |
| POST | `/auth/logout` | Revoke current session |
| POST | `/auth/refresh` | Rotate refresh session |
| POST | `/auth/verify-email` | Verify email token |
| POST | `/auth/resend-verification` | Resend verification |
| GET | `/auth/me` | Current account |
| POST | `/auth/forgot-password` | Start password recovery |
| POST | `/auth/reset-password` | Complete password recovery |

### 12.4 Academic profile and catalogue APIs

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

### 12.5 PYQ APIs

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

### 12.6 Student progress APIs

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

### 12.7 Operator APIs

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

### 12.8 Super Admin APIs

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

### 12.9 Event tracking APIs

Preferred approach:
- Use the PostHog web SDK for non-authoritative behavioural events.
- Use the application backend for authoritative actions such as progress updates, PYQ submissions, publication and permission changes.
- Do not allow client events to determine official academic progress or marks.
- If reliable forwarding is required, write an outbox event with the domain change and forward asynchronously.

Optional first-party endpoint:

`POST /api/v1/events/batch`

Only accept an allowlisted event schema. Reject or strip unknown sensitive properties. Apply payload size and rate limits. Do not accept arbitrary event names from the client.

---

## 13. Event taxonomy and product intelligence

### 13.1 Event naming standard

Use lowercase `snake_case` event names with verb/object consistency.

Core events:

| Event | Trigger |
|---|---|
| `user_registered` | Account successfully created |
| `email_verified` | Email verified |
| `onboarding_completed` | Academic profile saved and validated |
| `subject_opened` | Subject detail opened |
| `unit_opened` | Unit overview opened |
| `chapter_opened` | Chapter overview opened |
| `topic_opened` | Topic reader opened |
| `theory_section_viewed` | A theory block becomes visible beyond a minimum visibility threshold |
| `theory_section_completed` | Student explicitly completes section or a defined completion action succeeds |
| `topic_progress_updated` | Server accepts progress change |
| `pyq_list_opened` | Topic / unit PYQ list opened |
| `pyq_opened` | Individual PYQ opened |
| `pyq_attempt_started` | Student starts attempt |
| `pyq_attempt_submitted` | Server accepts attempt |
| `solution_opened` | Solution opened |
| `topic_bookmarked` | Bookmark added |
| `search_performed` | Search submitted |
| `search_no_results` | Search has no matching result |
| `content_feedback_submitted` | Student reports academic content |
| `content_request_submitted` | Student requests missing topic / question |
| `session_started` | App session starts under defined session logic |
| `session_ended` | App session ends or inactivity timeout occurs |

### 13.2 Common event properties

```json
{
  "event": "topic_opened",
  "distinct_id": "PSEUDONYMOUS_INTERNAL_ID",
  "timestamp": "2026-12-16T08:30:00.000Z",
  "properties": {
    "session_id": "SESSION_ID",
    "subject_id": "SUBJECT_ID",
    "subject_offering_id": "OFFERING_ID",
    "unit_id": "UNIT_ID",
    "chapter_id": "CHAPTER_ID",
    "topic_id": "TOPIC_ID",
    "entry_point": "unit_page",
    "device_category": "mobile",
    "app_version": "1.0.0"
  }
}
```

Do not include:
- raw email / full name;
- password, cookies, tokens or secrets;
- unrestricted text typed by the student;
- private message contents;
- full answer content unless there is a documented need and a privacy review.

### 13.3 Active time estimation

Do not equate page-open time with study time.

Track approximate active time using:
- page visibility state;
- user input / interaction timestamps;
- idle timeout (initially 60–90 seconds, configurable);
- foreground-only timer;
- event flush on route change and periodic safe intervals.

Example event:

```json
{
  "event": "topic_engagement_recorded",
  "properties": {
    "topic_id": "TOPIC_ID",
    "active_duration_ms": 185000,
    "theory_sections_viewed": 4,
    "theory_completion_percent": 75
  }
}
```

This is an estimate of engagement, not proof of reading or comprehension. Label it accordingly in the admin UI.

### 13.4 Interest profile model

Interest tags should be explainable signals, not opaque labels.

Possible signals:
- repeated topic opens;
- active time above a sensible threshold;
- theory section completion;
- PYQ attempts;
- bookmarks;
- repeated searches;
- explicit student feedback or self-declared preferences.

Example derived record:

```json
{
  "userId": "USER_ID",
  "entityType": "topic",
  "entityId": "TOPIC_ID",
  "signalCounts": {
    "opens": 6,
    "sectionCompletions": 3,
    "pyqAttempts": 2,
    "bookmarks": 1
  },
  "activeDurationMs30d": 620000,
  "lastEngagedAt": "2026-12-16T08:30:00Z",
  "confidence": "medium",
  "derivedAt": "2026-12-16T09:00:00Z"
}
```

Show why a tag exists. Example: “High activity: 8 topic visits, 14 active minutes and 3 PYQ attempts in the last 30 days.” Do not label a student as interested based on one accidental page open.

### 13.5 Super Admin analytics views

1. **Overview:** WAL, DAU, WAU, MAU, registrations, activation and retention.
2. **Learning funnel:** registration → onboarding → subject → topic → theory → PYQ → return.
3. **Subject / unit / topic analytics:** opens, active time, completions, PYQ conversion and feedback.
4. **Content gaps:** no-result searches, missing topics, topics without mapped PYQs and unresolved reports.
5. **Student 360:** academic profile, learning state and audited timeline.
6. **Operator analytics:** content submitted, approved, returned and average review time.
7. **Quality analytics:** correction reports, mapping disputes and stale syllabus versions.

### 13.6 Product decisions from data

| Signal | Possible interpretation | Product response |
|---|---|---|
| High topic opens, low PYQ opens | PYQ connection may be hard to find or theory may be enough for the student | Inspect topic layout and interview users |
| High search no-result rate | Content gap or search vocabulary mismatch | Improve indexing or request content from operator |
| Repeated exits on one topic | Possible explanation problem, interruption or poor navigation | Compare cohorts and inspect feedback before editing theory |
| High PYQ opens, low attempts | Attempt UI may be confusing or question display may be enough | Test attempt flow |
| High repeat visits | Topic may be difficult or useful for revision | Inspect attempts, feedback and learning outcomes |
| Low return after first session | Weak activation or limited ongoing value | Improve resume flow and academic coverage |

One event is a clue, not proof. Use cohort patterns, feedback and actual question outcomes before changing academic material.

---

## 14. User and session handling

### 14.1 Authentication policy

- Passwords hashed using Argon2id or bcrypt with an appropriate work factor.
- Email verification before sensitive account actions.
- Short-lived access credential and rotating refresh session.
- Refresh credential stored in a `Secure`, `HttpOnly`, appropriately configured `SameSite` cookie.
- Never put long-lived tokens in localStorage.
- Revoke sessions after password reset, account suspension or suspicious activity.
- Keep a session/device list only if there is a support and security use case.
- Rate-limit login, registration, email resend and password-reset endpoints.

### 14.2 Session lifecycle

- `session_started` when a new authenticated app session begins.
- Renew session under a defined refresh policy.
- Treat tab visibility and inactivity as analytics behavior, not as authentication expiry.
- `session_ended` on explicit logout or estimated inactivity closure.
- Handle network interruption without losing saved progress.

### 14.3 Student lifecycle

Recommended lifecycle states:
- `registered`;
- `onboarded`;
- `activated`;
- `retained`;
- `dormant`;
- `reactivated`;
- `suspended`;
- `deletion_pending`.

Use explicit definitions and time windows in configuration. Do not use labels to shame or pressure students.

### 14.4 Account controls

Student settings should include:
- change email / verify new email;
- change password;
- view academic profile;
- request correction of academic profile;
- manage optional analytics settings where applicable;
- request account export / deletion;
- view privacy notice and contact channel.

---

## 15. Security, privacy and trust

### 15.1 Security baseline

Use OWASP API Security Top 10 as a review checklist. The most relevant risks for AROHA include broken object-level authorization, broken authentication, property-level authorization errors, unrestricted resource consumption, function-level authorization and security misconfiguration. Reference: <https://devguide.owasp.org/en/07-training-education/07-api-top-ten/>.

Required controls:
- server-side object ownership and scope checks;
- role and permission middleware;
- schema validation on every write;
- strict CORS allowlist;
- Helmet security headers;
- rate limits per IP, account and sensitive route;
- parameterized / Mongoose query construction; never pass arbitrary client operators to MongoDB;
- prevent mass assignment by allowlisting writable fields;
- secure cookies and CSRF controls appropriate to the auth design;
- upload MIME / extension / size validation;
- malware scanning before public publication where feasible;
- signed URLs with short expiry for private files;
- secrets kept in environment/secret manager, not Git;
- database backups and restore drills;
- audit trail for privileged access;
- dependency scanning and regular patching.

### 15.2 Privacy-by-design rules

- Collect the minimum personal information needed to provide the service.
- Separate identity records from behavioural analytics identifiers.
- Provide an understandable privacy notice and purpose description.
- Keep optional analytics processing distinct from essential account and service processing where required.
- Do not record passwords, form secrets or unrestricted student text in analytics.
- Session replay is off by default for the MVP; if introduced later, mask sensitive fields and conduct a privacy review.
- Student-level admin lookup is restricted to Super Admin and logged.
- Operators do not see student behavioural histories by default.
- Define data retention and deletion workflows before public launch.
- Provide a contact point for privacy queries and correction / deletion requests.

### 15.3 India DPDP readiness

The official Digital Personal Data Protection Rules, 2025 were notified in the Gazette on 13 November 2025. The Gazette's commencement clause staggers the start of provisions; Rules 3 and 5–16, 22 and 23 are stated to commence eighteen months after publication, i.e. 13 May 2027. The official Gazette also sets out requirements including clear notice, reasonable security safeguards, access logging, backups and breach handling. See the official Gazette: <https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf>.

Engineering actions:
- implement purpose-specific data inventory;
- maintain notice / consent version records as applicable;
- create a data principal request workflow;
- create a breach response playbook;
- contractually review processors and vendors;
- document retention and erasure rules;
- ensure audit and security logs can be retained according to applicable law;
- assess under-18 users and parental consent obligations with qualified legal advice.

This specification is engineering guidance, not legal advice. Obtain a legal review before production launch and re-check official notifications for changes.

### 15.4 Content integrity and copyright

- Store exact source and licence/permission notes.
- Label official, verified-contributor and unverified material separately.
- A question solution is not verified merely because a student has uploaded it.
- A topic-to-PYQ mapping must have an operator/reviewer and timestamp when verified.
- Keep a report / takedown / correction workflow.
- Maintain content revision history and source provenance.

---

## 16. Performance and load handling

### 16.1 Initial capacity assumptions

Do not claim a fixed user capacity before load testing. Use these as provisional engineering test targets for the first pilot, then revise using real measurements:

- 100 concurrent active sessions in the first controlled load test;
- stress test at 3× the pilot target;
- p95 API latency target: under 500ms for normal cached/read endpoints and under 800ms for normal writes, excluding external storage, email and AI provider latency;
- monthly availability objective for the pilot: 99.5%, subject to hosting and vendor capabilities;
- no lost accepted progress updates during normal network retry behavior;
- static content and images served through CDN/object storage, not the Node process.

These are proposed SLOs, not guaranteed capacity figures. Confirm with k6 load testing and production monitoring.

### 16.2 Stateless API

- Do not keep user session state only in Node process memory.
- Store session state in secure signed cookies / durable session records as appropriate.
- Make API instances stateless so they can scale horizontally behind a load balancer.
- Use request IDs for tracing.
- Use graceful shutdown to stop accepting traffic and finish in-flight operations.

### 16.3 MongoDB performance

- Create indexes from observed query patterns.
- Use `.lean()` for read-only Mongoose queries where appropriate.
- Select only required fields.
- Avoid unbounded `.populate()` chains and N+1 query patterns.
- Paginate event, PYQ and admin lists.
- Keep hot catalogue reads cacheable.
- Use a replica set through the managed MongoDB service.
- Consider read replicas only when profiling indicates a read bottleneck.
- Consider sharding only after measured dataset size / throughput requires it and shard-key design is reviewed.
- Never add indexes blindly; monitor write overhead and query plans.

### 16.4 Cache strategy

Use Redis only when repeated reads or distributed rate limiting justify it. Initial candidates:
- published subject catalogue;
- published unit/chapter/topic tree;
- published topic content version;
- read-only public metadata.

Cache rules:
- cache keys include academic offering / curriculum version where relevant;
- invalidate on content publish or archive;
- never mix one student's private progress with another student's cache key;
- avoid caching admin permission decisions for long periods;
- set TTLs and observe hit rate before expanding cache usage.

### 16.5 Queue and background work

Use a queue for slow, retryable or bursty jobs. Do not make an HTTP request wait for bulk imports, file scans or exports. BullMQ supports queued jobs, retries, deduplication, rate limiting and configurable worker concurrency; see <https://docs.bullmq.io/>.

### 16.6 File delivery

- Upload files directly from browser to S3-compatible object storage using short-lived signed upload URLs.
- Validate metadata and object ownership after upload completion.
- Use non-guessable object keys.
- Serve public verified materials through CDN only when redistribution is permitted.
- Serve private materials through short-lived signed download URLs.
- Enforce file size and allowed MIME types.

AWS S3 documentation explains that presigned URLs grant time-limited upload/download access without giving the browser AWS credentials: <https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html>.

### 16.7 Load test scenarios

1. 100 students opening subject pages concurrently.
2. 100 students opening the same published topic.
3. 50 students requesting the same unit PYQ list.
4. 25 operators saving draft content concurrently.
5. 20 students submitting PYQ attempts concurrently.
6. 100 event batches arriving in a short burst.
7. Object-storage upload traffic independent of API throughput.
8. Read traffic while the review queue is publishing content.
9. Database failover / connection interruption simulation in staging.
10. Slow client / mobile network behavior and retry safety.

---

## 17. Reliability, observability and operations

### 17.1 Logs

Use structured JSON logs with:
- timestamp;
- severity;
- request ID / trace ID;
- route and HTTP method;
- response status and latency;
- authenticated internal user ID where permitted;
- error code and safe message.

Do not log tokens, passwords, sensitive request bodies or full answer text.

### 17.2 Metrics

Track:
- request count, error rate and p50/p95/p99 latency;
- MongoDB query duration and connection pool health;
- object-storage upload failures;
- queue waiting / failed jobs if queues are enabled;
- email provider failure rate;
- frontend JS errors and Web Vitals;
- cache hit rate if Redis is enabled.

### 17.3 Tracing

Start with request IDs and structured logs. Add OpenTelemetry distributed tracing when the API and workers become multiple deployable processes or when tracing is needed to diagnose latency.

### 17.4 Backups and recovery

- Enable automated managed-database backups.
- Document the recovery point objective (RPO) and recovery time objective (RTO).
- Test restoring a backup into a non-production database.
- Back up source assets / files through object storage versioning or provider backup policy where applicable.
- Keep migration scripts and seed data version-controlled.
- Maintain a runbook for database connection failure, provider outage and compromised credentials.

### 17.5 Incident levels

| Severity | Example | Response |
|---|---|---|
| SEV-1 | Student data exposure, authentication compromise, database corruption | Restrict access, preserve evidence, notify responsible owner, follow breach process |
| SEV-2 | Login unavailable or main learning pages unavailable | Roll back or mitigate, communicate status |
| SEV-3 | A subject tree or PYQ mapping is wrong | Unpublish affected item, restore correct version, correct mapping |
| SEV-4 | Cosmetic issue or isolated minor UI bug | Add to normal bug queue |

---

## 18. Testing strategy and definition of done

### 18.1 Test layers

- **Unit tests:** validators, permissions, progress state transitions, PYQ mapping resolver.
- **Integration tests:** route + service + test database behavior.
- **Contract tests:** response schemas and role restrictions.
- **End-to-end tests:** register → onboard → subject → topic → PYQ → progress.
- **Content tests:** parent-child integrity, duplicate mappings, version publication.
- **Security tests:** object-level access, operator scope boundaries, privilege escalation, rate limits.
- **Visual / responsive tests:** phone, tablet and desktop layouts.
- **Load tests:** key read/write paths and burst events.

### 18.2 Critical acceptance scenarios

1. EE operator cannot edit a CSE-only topic without an explicit assignment.
2. ECE operator cannot view Student 360.
3. Student A cannot read Student B's progress or attempts.
4. Student cannot read draft or rejected theory content.
5. A published topic version cannot be mutated in place.
6. A question mapped to two topics appears only once on the unit page.
7. Topic page returns only valid topic-level questions by default.
8. Unit page includes valid topic/chapter/unit mappings and deduplicates.
9. Changing a student branch changes applicable subject offerings safely.
10. A student can resume the last topic after logout and login.
11. A content publish action updates the public read path and creates a revision/audit record.
12. Search with no result records a safe no-result event without collecting private text.
13. Admin access to Student 360 creates an audit record.
14. Mobile theory reader does not overflow horizontally.
15. Formula and figure blocks render safely and accessibly.

### 18.3 Release checklist

- [ ] Academic data reviewed against official syllabus documents.
- [ ] No draft content exposed to students.
- [ ] All operator scopes tested.
- [ ] Super Admin privilege and audit paths tested.
- [ ] All public pages have loading, empty and error states.
- [ ] All core mobile flows tested on Android browser.
- [ ] Event taxonomy validated in staging.
- [ ] No sensitive fields sent to analytics.
- [ ] Database backup and restore verified.
- [ ] Error monitoring enabled.
- [ ] Rate limits and upload controls enabled.
- [ ] Privacy notice and terms published.
- [ ] Support/contact process available.
- [ ] Rollback plan documented.

---

## 19. Deployment environments and CI/CD

### 19.1 Environments

| Environment | Purpose | Data |
|---|---|---|
| Local | Development | Synthetic / seeded test data |
| Development | Shared feature integration | Synthetic data only |
| Staging | Release candidate and UAT | Synthetic or explicitly consented test data |
| Production | Real students | Protected personal and academic data |

Never copy production personal data to local development by default.

### 19.2 Deployment topology for MVP

- Frontend: static hosting with CDN.
- Backend: one or more stateless Node/Express instances.
- Database: managed MongoDB Atlas.
- Files: S3-compatible object storage.
- Analytics: PostHog cloud or approved deployment.
- Email: transactional email provider.
- Monitoring: error tracking and structured logs.

Choose actual vendors after comparing region/data location, pricing, limits, support, backups and privacy terms. This document intentionally does not lock a provider without that comparison.

### 19.3 CI workflow

On every pull request:
1. install locked dependencies;
2. lint and format check;
3. run unit tests;
4. run API integration tests;
5. build client and server;
6. run dependency / secret scan;
7. require review before merging to main.

On approved release:
1. deploy to staging;
2. run smoke tests;
3. execute database migration / seed steps safely;
4. manual production approval;
5. deploy production;
6. run post-deploy health checks;
7. monitor error and latency metrics;
8. roll back if release health criteria fail.

### 19.4 Environment variables

```env
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=

SESSION_SECRET=
COOKIE_NAME=aroha_session

EMAIL_PROVIDER_API_KEY=
EMAIL_FROM=

STORAGE_ENDPOINT=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=
STORAGE_REGION=

POSTHOG_KEY=
POSTHOG_HOST=

SENTRY_DSN=
LOG_LEVEL=debug
```

Use separate credentials per environment. Never commit `.env` files. Rotate credentials if they are exposed.

---

## 20. Repository structure

```text
aroha/
├── client/
│   ├── public/
│   │   ├── assets/
│   │   └── illustrations/
│   └── src/
│       ├── app/
│       │   ├── router.jsx
│       │   ├── providers.jsx
│       │   └── queryClient.js
│       ├── components/
│       │   ├── ui/
│       │   ├── navigation/
│       │   ├── academic/
│       │   ├── content/
│       │   └── analytics/
│       ├── features/
│       │   ├── auth/
│       │   ├── onboarding/
│       │   ├── student-home/
│       │   ├── subjects/
│       │   ├── topic-reader/
│       │   ├── pyqs/
│       │   ├── progress/
│       │   ├── bookmarks/
│       │   ├── operator-cms/
│       │   └── super-admin/
│       ├── hooks/
│       ├── lib/
│       ├── styles/
│       └── main.jsx
│
├── server/
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── shared/
│       ├── modules/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── academic-catalog/
│       │   ├── curriculum/
│       │   ├── subjects/
│       │   ├── topic-content/
│       │   ├── pyqs/
│       │   ├── progress/
│       │   ├── analytics/
│       │   ├── admin/
│       │   ├── audit/
│       │   └── consent/
│       ├── integrations/
│       ├── jobs/
│       ├── app.js
│       └── server.js
│
├── scripts/
│   ├── import-colleges.js
│   ├── import-subjects.js
│   ├── import-syllabus.js
│   └── validate-academic-tree.js
│
├── docs/
│   ├── AROHA_ENGINEERING_MASTER_SPEC.md
│   ├── API_CONTRACTS.md
│   ├── DATA_DICTIONARY.md
│   ├── EVENT_TAXONOMY.md
│   ├── RUNBOOK.md
│   └── CONTENT_EDITORIAL_GUIDE.md
│
├── .github/workflows/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Use one Git repository initially. A monorepo tool is not required until shared packages or multiple deployables justify it.

---

## 21. Content operations playbook

### 21.1 Operator content workflow

```mermaid
flowchart TD
    A[Operator selects assigned subject] --> B[Select unit]
    B --> C[Create chapter]
    C --> D[Create topics]
    D --> E[Write structured theory]
    E --> F[Create or import PYQs]
    F --> G[Map PYQs to exact topics]
    G --> H[Preview as student]
    H --> I[Run content checklist]
    I --> J[Submit for review]
    J --> K{Super Admin decision}
    K -->|Approved| L[Publish immutable version]
    K -->|Changes requested| M[Edit draft]
    M --> E
    K -->|Rejected| N[Archive / record reason]
```

### 21.2 Content checklist per topic

- [ ] Correct subject, unit and chapter.
- [ ] Topic title matches syllabus language or includes an approved alias.
- [ ] Learning objective is clear.
- [ ] Definitions / theory are accurate.
- [ ] Symbols and units are explained.
- [ ] Formulae render correctly.
- [ ] Derivation steps are complete where needed.
- [ ] Worked examples are checked.
- [ ] Figures are legible and have captions / alt text.
- [ ] PYQs are mapped to the correct topic(s).
- [ ] Question year, marks and source are captured.
- [ ] Solution status is accurate.
- [ ] Copyright / source permission has been considered.
- [ ] Preview has been checked on desktop and mobile.

### 21.3 Operator scorecard

Use operational metrics as quality signals, not a race to maximize the number of topics.

| Measure | Interpretation |
|---|---|
| Topics drafted | Work in progress |
| Topics published | Completed editorial output |
| PYQs mapped | Coverage depth |
| Mapping corrections | Accuracy signal |
| Student reports | Issues needing review |
| Content age | Potential stale syllabus risk |
| Review turnaround | Operational responsiveness |

Do not reward operators only for volume. Reward correctness, completeness, review quality and correction rate.

---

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

## 23. Team and responsibility assignment

### 23.1 Product owner / founder (you)

Own:
- final product decisions and scope;
- MAKAUT academic-source approval;
- Super Admin policy;
- operator assignments;
- launch cohort and success definition;
- privacy notice and legal review coordination;
- approval of visual direction and release readiness.

### 23.2 Engineering lead / implementation owner

Own:
- architecture and technical standards;
- repository and CI setup;
- data model, APIs and security boundaries;
- code review and release checklist;
- load testing, observability and incident runbooks;
- ensuring modules stay inside the agreed architecture.

**Execution note:** ChatGPT can act as an engineering copilot in this conversation—designing modules, writing code, reviewing errors and producing implementation artifacts when asked. It cannot independently maintain a repository, monitor production or deploy changes in the background. A human owner must execute and verify code changes.

### 23.3 EE Operator

Own:
- EE subject taxonomy;
- unit, chapter and topic structure for assigned EE content;
- theory and worked examples;
- EE PYQ entry and topic mapping;
- first-level academic verification;
- correction of student reports assigned to EE.

### 23.4 ECE Operator

Same responsibility for assigned ECE subjects and approved common subjects.

### 23.5 CSE Operator

Same responsibility for assigned CSE subjects and approved common subjects.

### 23.6 Shared common-subject policy

For each common subject, record:
- primary operator;
- second reviewer;
- applicable programmes/branches/batches;
- syllabus source and version;
- publication authority.

There must be one accountable owner even when more than one operator contributes.

---

## 24. Risk register

| Risk | Impact | Mitigation |
|---|---|---|
| Incorrect syllabus mapping | Students learn wrong scope | Official source, versioning and human verification |
| Incorrect PYQ-to-topic mapping | Bad exam preparation | Mapping confidence, second review for ambiguous questions and report mechanism |
| Operator edits another discipline | Content integrity and access risk | Central RBAC policy and automated scope tests |
| Admin data overexposure | Privacy and trust damage | Least privilege, audit trail and privacy-by-design |
| Event tracking collects too much data | Privacy / security risk | Explicit event schema, allowlist and masking |
| Analytics noise | Bad product decisions | Event definitions, server-confirmed domain events and data QA |
| Premature microservices | Higher operational burden | Modular monolith until clear extraction trigger |
| PDF upload abuse | Malware / storage / legal risk | Upload constraints, scanning, access controls and takedown process |
| Slow queries | Poor UX under load | Index review, query profiling, caching and load tests |
| Content duplication across branches | Maintenance burden | Canonical subject + offering model and shared content where valid |
| 3D assets hurt performance | Slow mobile load | Static optimized assets, lazy loading and motion fallback |
| Overbuilding analytics before usage | Wasted engineering time | Instrument first, build reports after events are validated |

---

## 25. Open decisions to resolve during implementation (not blockers to the architecture)

The following values need evidence or owner approval before production, but they do not prevent building the foundation:

1. Exact first-semester / common-subject list and its verified MAKAUT syllabus mapping.
2. Exact college scope for the controlled pilot.
3. Whether student access is open registration or restricted / verified by college identity.
4. Final email provider and file-storage provider.
5. Analytics deployment location and vendor data-processing terms.
6. Retention duration for detailed event records and activity summaries, subject to legal review.
7. Whether topic completion is self-marked, section-based, question-based or a combination.
8. Whether students can upload any material in v1 or only operators create academic content.
9. Whether the first release includes student-created answer attempts or only view-only PYQs.
10. Final brand colours, typography and 3D art direction after a visual prototype.

Record each resolved decision in `docs/DECISION_LOG.md` with date, owner, reason and consequence.

---

## 26. Engineering definition of done

A feature is not complete when the happy-path UI works. It is complete when:

- the data model has validation and required indexes;
- the API contract is documented;
- authorization is enforced server-side;
- loading, empty, error and success states exist;
- analytics events follow the event taxonomy and contain no sensitive fields;
- unit / integration / end-to-end tests cover critical behavior;
- mobile responsiveness has been checked;
- logs and errors are observable;
- migrations / seed changes are repeatable;
- documentation is updated;
- no unresolved critical security or academic correctness issue remains.

---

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

## 28. Reference documentation

These sources informed the product and engineering decisions. Check vendor documentation again when selecting exact versions and deployment services.

1. **IITM Scholar Hub public reference:** <https://iitm-scholar-hub.vercel.app/> — reference for low-friction navigation, subject entry and quick-access layout, not an instruction to copy protected assets or exact screens.
2. **MAKAUT affiliated colleges:** <https://makautwb.ac.in/page.php?id=194> — official directory starting point.
3. **MAKAUT syllabus / curriculum:** <https://www.makautwb.ac.in/page.php?id=195> — official academic source starting point.
4. **React learning documentation:** <https://react.dev/learn>.
5. **MongoDB schema design process:** <https://www.mongodb.com/docs/manual/data-modeling/schema-design-process/>.
6. **MongoDB unique indexes and schema validation:** <https://www.mongodb.com/docs/manual/tutorial/unique-indexes-schema-validation/>.
7. **PostHog product analytics:** <https://posthog.com/docs/product-analytics> — trends, funnels, retention, paths and lifecycle analysis.
8. **OWASP API Security guidance:** <https://devguide.owasp.org/en/07-training-education/07-api-top-ten/>.
9. **BullMQ documentation:** <https://docs.bullmq.io/> — queue, retries, rate limiting and concurrency controls.
10. **Amazon S3 presigned URLs:** <https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html>.
11. **Digital Personal Data Protection Rules, 2025 — official Gazette:** <https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf>.

---

## Final product statement

**AROHA is a syllabus-first engineering learning system.** Students move through subjects, units, chapters and topics; each topic contains structured theory and the PYQs that actually test it. EE, ECE and CSE operators own academic maintenance within explicit scopes. The Super Admin controls the platform, reviews academic quality, manages operators and uses privacy-conscious product intelligence to understand learning journeys and identify gaps.

Build the smallest complete version of that experience first. Keep the architecture clean enough to grow, but do not let the future microservices diagram delay a correct topic page, correct PYQ mapping or a reliable student progress record.

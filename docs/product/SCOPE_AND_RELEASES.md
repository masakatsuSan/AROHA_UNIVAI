# Scope and release boundaries

## V1 goal
Prove that MAKAUT engineering students can reach syllabus-relevant theory and practise exact topic-mapped PYQs through one dependable, mobile-friendly web application.

## P0 — controlled pilot essentials
- Student registration, email verification, login/logout and secure sessions.
- Academic onboarding: college, programme, branch/discipline, batch/curriculum and semester.
- Applicable subject catalogue.
- Subject → Unit → Chapter → Topic navigation.
- Published topic theory reader with structured blocks and math rendering.
- Topic-specific PYQ lists and PYQ detail/solution status.
- Student progress and resume-last-topic.
- Operator login and assigned-subject dashboard.
- CRUD for units, chapters, topics, topic theory and PYQs.
- Many-to-many PYQ-topic mapping with deduplication.
- Draft/review/approval/publish flow and revision history.
- Super Admin user/operator management, review queue, global CMS and audit log.
- Security, error handling, tests, monitoring and mobile responsiveness.

## P1 — after the first usable release
- Bookmarks for topics and PYQs.
- Search across applicable subjects/topics/PYQs.
- Content feedback/reporting.
- Bulk syllabus/PYQ imports with preview and validation.
- Content completeness reports.
- Student 360, activity timeline, retention and learning funnels.
- Operator productivity and content-gap analytics.

## P2 — deliberate later expansion
- Revision mode and generated revision pathways.
- Feature flags and controlled cohort releases.
- Further academic programmes/institutions after source verification.
- AI-assisted content support only with source-grounded review and explicit product approval.

## Explicitly out of scope for V1
- YouTube search, embeds, transcript ingestion or creator integration.
- Recommendation algorithms, personalized feeds or infinite scroll.
- Social posts, shorts, reels, public discussion forums or direct messaging.
- Generic AI chatbot or AI tutor as a dependency for the core learning journey.
- Payments, subscriptions, marketplace or native Android/iOS applications.
- Attendance, fees, hostel, ERP or institution-management replacement.

## Release gates
**Internal alpha:** role boundaries and one sample subject tree work end-to-end.

**Content alpha:** a small set of topics and PYQs has been academically checked and published.

**Student pilot:** students can onboard, find a topic, read it, open its mapped PYQs, and resume progress.

**Public pilot expansion:** security review, mobile tests, content coverage report, backup restore drill and critical acceptance tests pass.

A release is blocked by critical authorization defects, incorrect published academic mappings, missing provenance on source-dependent content, or unhandled data-loss risks.

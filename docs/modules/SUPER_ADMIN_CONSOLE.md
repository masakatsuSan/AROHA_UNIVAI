# Super Admin command centre

## Purpose
Provide global operational control and evidence-based product visibility. It is not a decorative analytics dashboard; every view must answer a real operating question and link to an actionable record.

## Navigation areas
- Overview: platform health, active learners, content coverage, pending reviews and critical reports.
- Users: search, account status, academic profile and support actions.
- Operators: invitations, role status, scope assignment, workload and review quality.
- Academic CMS: global subject/unit/chapter/topic/PYQ inspection.
- Review queue: approve, request changes, reject and publish.
- Analytics: activation, funnels, retention, paths, active learning time and cohort comparisons.
- Content gaps: missing theory, missing PYQs, broken mappings, failed searches and stale sources.
- Activity: searchable event stream with privacy-safe fields.
- Audit logs: privileged actions and support access.
- Settings: consent, data retention, feature flags (later) and platform-level settings.

## Overview cards
- DAU/WAU/MAU with precise definitions and selected date window.
- Activated students and activation rate.
- Topic-to-PYQ conversion and submitted attempts.
- Pending review count and oldest waiting item.
- Published topic/PYQ coverage by subject.
- Open content reports and unresolved critical errors.

Do not show invented sample numbers in production. Empty states should say that data is not yet available.

## Review queue actions
- Preview submitted draft as student.
- Compare new version with currently published version.
- Inspect source/provenance and mapped questions.
- Approve, request changes with reason, reject with reason, or publish if the role policy permits.
- Record actor, target, action, reason, old/new version and timestamp.

## Student 360 access
Student 360 is a P1 capability and must be permission-gated. Before showing a student's identifiable timeline, record a reason and create an audit record. Routine dashboards should use aggregated or pseudonymous data. Never display password hashes, tokens or private authentication data.

## Content gap logic
Generate signals from explicit facts:
- topics without a published content version;
- topics without relevant mapped PYQs;
- questions without a verified source locator;
- broken or archived mappings;
- searches with no result;
- repeated student content reports;
- topics with unusual exit/low-completion patterns, shown as a signal rather than a causal diagnosis.

## Acceptance criteria
- Every KPI has a documented definition, time window and data source.
- Filters apply consistently across cards, charts and tables.
- A chart click drills into a relevant list where appropriate.
- Role checks apply to every route and API.
- Identifiable student access is audited.
- All pages support loading, no-data, error and responsive states.

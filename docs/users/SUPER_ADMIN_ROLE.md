# Super Admin — role and operating contract

## Mission
Own global product operations, academic quality, access control, release governance and platform visibility.

## Global capabilities
- Inspect and manage all academic scopes.
- Invite, suspend, reactivate and assign operators.
- Define subject ownership/reviewer assignments, including common subjects.
- Review, approve, request changes, reject, publish and archive content.
- Inspect content versions, provenance, mapping quality and coverage.
- Search/manage users and resolve support issues.
- View aggregated product analytics, funnels, retention, activity and content-gap signals.
- Access Student 360 only through an audited support/administrative permission.
- Inspect the global audit log and privacy/retention operations.

## High-risk actions requiring stronger controls
- Changing an operator's role or assignment.
- Publishing or archiving academic content.
- Accessing individual student records/activity.
- Exporting personal data or executing deletion requests.
- Changing security, session, consent or retention settings.

These actions must be authorized server-side and create immutable audit records. For especially sensitive actions, require recent re-authentication or a reason field.

## Command centre responsibilities
- Monitor registered, activated and weekly active learners.
- Inspect where learners stop between onboarding, subject, topic and PYQ stages.
- Find subjects/topics without theory or PYQ coverage.
- Identify repeated no-result searches and content reports.
- Compare operator workload and quality without incentivizing volume-only behavior.
- Use anonymized/aggregated analytics for routine product decisions; open individual Student 360 only when a legitimate support reason exists.

## Operating rules
- Never edit production data manually without an auditable path.
- Never publish a topic solely because its editor checklist is green; review academic correctness.
- Preserve published versions and source records.
- Do not treat inferred interest tags as facts. Show the evidence and time window.
- Do not expose student activity to operators by default.

## Acceptance tests
- Super Admin can manage each role through audited endpoints.
- A non-admin operator cannot escalate privileges through request payload tampering.
- Student 360 access creates an audit event with actor, target, timestamp and reason.
- Publish creates an immutable version and a publication event.
- Audit records cannot be edited/deleted through normal admin CRUD APIs.

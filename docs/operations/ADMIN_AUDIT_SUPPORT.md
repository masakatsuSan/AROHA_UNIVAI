# Administrative audit and student support operations

## Audit events
Record high-risk actions including role/assignment changes, review decisions, publication, archive/restore, Student 360 access, data exports, deletion processing and global settings changes.

## Minimum audit fields
- actor ID and role at action time;
- action name;
- target type and stable target ID;
- timestamp;
- reason/comment for sensitive action;
- request/correlation ID;
- relevant before/after version references (avoid copying secrets or full sensitive payloads).

## Student support access
- Prefer aggregate analytics and support tickets before opening individual records.
- Require a legitimate support reason and the appropriate permission.
- Record access before showing student-identifiable details.
- Limit displayed fields to what is required to solve the issue.
- Do not reveal passwords, token values or private secrets.

## Account lifecycle
Support account suspension, reactivation, export and deletion requests under the documented privacy policy and applicable law. Verify request identity before acting. Keep evidence of completion without retaining data that should have been erased.

## Incident handling
Preserve logs, restrict access, document timeline and affected data, rotate credentials where needed, and follow the approved breach/notification process. Do not improvise legal notification timelines; obtain current legal review.

# Operator academic CMS

## Purpose
Give EE/ECE/CSE operators a focused workspace to build and maintain assigned academic content. It must behave like a content production tool, not a generic database admin table.

## Workspace navigation
- `/ops`: dashboard and task queue.
- `/ops/subjects`: assigned subject list and content coverage.
- `/ops/subjects/:subjectId`: subject workspace and syllabus context.
- `/ops/units/:unitId`: unit and chapter management.
- `/ops/chapters/:chapterId`: chapter and topic management.
- `/ops/topics/:topicId/edit`: topic metadata.
- `/ops/topics/:topicId/content`: structured theory editor.
- `/ops/topics/:topicId/pyqs`: mapped PYQs.
- `/ops/pyqs`: question bank.
- `/ops/review-queue`: own submissions and feedback status.
- `/ops/revisions`: previous draft revisions and published history visible within permitted scope.
- `/ops/profile`: account and operator profile.

## Dashboard blocks
1. Assigned subjects with discipline, semester and curriculum version.
2. Subject-level coverage: unit/chapter/topic counts, theory status, PYQ coverage.
3. Continue editing: recent drafts.
4. Needs attention: returned changes, missing sources, unmapped PYQs.
5. Review status: draft, in review, changes requested, approved, published.

## Create hierarchy workflow
Subject → Unit → Chapter → Topic. Each creation form must display its parent clearly and validate the parent chain on the server. Reordering must update an explicit `order` value and must not change stable IDs or existing mappings.

## Operator actions
Operators may create and edit drafts inside assigned scopes, preview the student experience and submit for review. They cannot publish by default. A separate reviewer/publisher permission can be granted explicitly; do not infer it from the operator role.

## Safety requirements
- Never trust a client-sent subject scope.
- Every mutation checks assignment and permission at the service layer.
- Prevent duplicate unit numbers and duplicate sibling slugs within the relevant parent/version.
- Do not hard-delete academic items that have published descendants, progress or PYQ mappings. Use archive/deprecation workflows.
- Preserve draft autosave history and show save/error status.

## Acceptance criteria
- Operator sees only assigned scopes.
- A failed authorization check returns 403 and creates an appropriate security log without leaking data.
- Parent-child relationships are validated on create/update/reorder.
- Preview uses draft version while student public route uses published version.
- Every mutation is attributable to a user and revision.

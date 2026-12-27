# Review, approval, publishing and versioning

## State machine
`draft → in_review → changes_requested → draft → in_review → approved → published → archived`

A rejection state may also be used for submissions that should not proceed. State transitions must be explicit and validated server-side.

## Default authority
Operators create and submit drafts. Super Admin reviews and publishes by default. Operators do not receive publish authority merely because they can edit content. Explicit scoped reviewer/publisher permissions may be granted later.

## Review record
Each review action stores target entity, entity type, exact draft/version ID, reviewer, decision, reason/comments and timestamp. Reviewers must be able to compare the submitted version with the currently published version.

## Immutability
- Published content versions are immutable.
- Editing creates a new draft version.
- Publication changes the active-version pointer, not the underlying published document.
- Rollback is a new audited publication of a previous version.
- Archive hides content from student discovery but preserves references required for history and progress.

## Concurrency
Use version numbers or optimistic concurrency (`updatedAt`/revision token) to prevent one operator overwriting another's newer edits. Return a conflict response with a reload path.

## Acceptance criteria
- Invalid transitions are rejected.
- Students see only the currently active published version.
- Reviewers can identify the exact content version they approved.
- Every approval, rejection, request for changes, publish and archive action is audited.

# Student progress, bookmarks and resume

## Progress model
Persist student progress against stable academic entity IDs and the published content version where relevant. Suggested data includes user, topic, last section, section completion map, started/completed timestamps and last active timestamp.

## Meaningful progress
A simple page open is not completion. Mark a section complete only after a qualifying interaction defined by the product (for example, explicit completion or reaching the end with minimum interaction). Do not claim progress proves learning or comprehension.

## Resume behavior
- Resume last topic when the user has a valid recent learning location.
- If content was archived or curriculum applicability changed, show a safe fallback to the subject/unit page.
- Store stable IDs; do not depend solely on slugs.
- Progress survives refresh, login and another device.

## Bookmarks (P1)
Students can add/remove bookmarks for topics and PYQs. Enforce a unique `(userId, entityType, entityId)` record. Bookmarks are private to the owner.

## Attempts
PYQ attempts are private student records. Store selected answer/solution state only when the question type supports an attempt model. Never expose one student's attempt to another student or to operators by default.

## Acceptance criteria
- Progress writes are idempotent or safely upserted.
- A student cannot write progress for another user ID.
- Resume resolves to accessible content.
- Archived or changed content does not create a broken deep link.

# AROHA-015 — PYQ mapping editor and mapping APIs

**Phase:** Phase 3  
**Dependencies:** AROHA-009, AROHA-014  
**Status:** Not started until explicitly assigned

## Objective
Deliver one bounded, testable slice of AROHA: pyq mapping editor and mapping apis.

## Scope
Implement many-to-many PYQ-topic mapping, duplicate-pair prevention, status/review and mapping history.

## Required implementation behavior
- Follow the global rules in `../../../AGENTS.md` and the reading order in `../../../README.md`.
- Inspect the existing repository and report current implementation before editing.
- Use the relevant role/module/app-block specifications; do not invent a new workflow.
- Enforce server-side authorization and input validation for every protected operation.
- Include loading, empty, error, success and responsive states for UI work.
- Preserve stable IDs, provenance, auditability and versioning where relevant.
- Keep the initial architecture as a JavaScript MERN modular monolith.

## Acceptance criteria
One PYQ can map to multiple topics; duplicate active pair is prevented; removing one mapping does not remove the canonical question.

## Tests to add
- Unit tests for domain validation and business rules.
- API/integration tests for success, invalid input, missing record and unauthorized access.
- UI/e2e tests for the primary user action and its empty/error state where a screen is involved.
- Regression test for any previously working behavior touched by this ticket.

## Definition of complete
- [ ] Scope implemented without unrelated feature work.
- [ ] Server-side permission checks included where relevant.
- [ ] Validation and error handling implemented.
- [ ] Tests added and actually run.
- [ ] Lint/build run and results reported.
- [ ] Relevant module/app-block/API/data docs updated.
- [ ] No placeholder buttons, fake data or unverified academic claims.

## Agent handoff report
At completion, report files changed, behavior implemented, APIs/models changed, tests run, exact pass/fail results, known limitations and next dependent ticket.

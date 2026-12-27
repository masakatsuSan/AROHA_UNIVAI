# AROHA-003 — Academic catalogue and curriculum data model

**Phase:** Phase 0  
**Dependencies:** AROHA-002  
**Status:** Not started until explicitly assigned

## Objective
Deliver one bounded, testable slice of AROHA: academic catalogue and curriculum data model.

## Scope
Implement institution, college, programme, discipline, academic batch, curriculum version, subject and subject offering. Separate canonical subject identity from its offering/applicability.

## Required implementation behavior
- Follow the global rules in `../../../AGENTS.md` and the reading order in `../../../README.md`.
- Inspect the existing repository and report current implementation before editing.
- Use the relevant role/module/app-block specifications; do not invent a new workflow.
- Enforce server-side authorization and input validation for every protected operation.
- Include loading, empty, error, success and responsive states for UI work.
- Preserve stable IDs, provenance, auditability and versioning where relevant.
- Keep the initial architecture as a JavaScript MERN modular monolith.

## Acceptance criteria
Seeded records can model a common subject across multiple branches without duplicating the subject tree; invalid/duplicate references are rejected.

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

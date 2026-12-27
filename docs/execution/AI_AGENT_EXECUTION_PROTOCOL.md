# AI agent execution protocol

## Objective
Keep AI-assisted implementation predictable, reviewable and safe while building AROHA incrementally.

## Session startup prompt
“Read `AGENTS.md`, `docs/README.md`, and the task-specific documents. Inspect the actual repository and git status before editing. Tell me what already exists, identify the current ticket and dependencies, then implement only that ticket. Do not replace working code without a reason.”

## Task execution format
For every ticket, the agent should produce:
1. **Current state:** relevant existing files and behaviors found.
2. **Plan:** bounded change and exact files expected to change.
3. **Contracts:** data, API, permissions and UI states involved.
4. **Implementation:** smallest complete vertical slice.
5. **Verification:** commands actually run and pass/fail output summary.
6. **Risks:** unresolved assumptions and edge cases.
7. **Handoff:** changed files and next dependent ticket.

## Parallel agent policy
Parallelize independent work only. Example: one agent implements an isolated theory renderer while another writes tests for a stable API contract. Do not parallelize shared data model changes, route registry edits or design tokens without explicit file ownership. Integrator owns final merge and full regression tests.

## Context loading policy
Do not load every document into every task. Load:
- global `AGENTS.md`;
- `docs/README.md`;
- product scope if scope is involved;
- role file for the actor;
- module document for feature behavior;
- app-block document for affected UI;
- architecture/data/API/security/testing docs as relevant.

## Change control
When implementation discovers a spec gap:
- follow the safest documented default if it does not alter product scope;
- record the assumption in `OPEN_DECISIONS.md`;
- if it changes user-visible behavior, role permission, data retention, academic truth or v1 scope, ask the product owner before proceeding;
- update all affected documents when a decision is approved.

## Final handoff template
- Ticket:
- Implemented:
- Files changed:
- API/data changes:
- Permission checks:
- Tests run:
- Build/lint status:
- Known limitations:
- Next ticket:

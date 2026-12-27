# Documentation map and reading order

The documentation is deliberately split into small contracts so a coding AI can retrieve only the relevant instructions for a task.

## Read in this order
1. `../AGENTS.md` — rules for every coding session.
2. `product/PRODUCT_BRIEF.md` — product definition and non-negotiable decisions.
3. `product/SCOPE_AND_RELEASES.md` — what is and is not in v1.
4. `engineering/ARCHITECTURE.md` — application boundaries and stack.
5. `engineering/DATABASE_AND_DATA_DICTIONARY.md` — domain entities and data relationships.
6. `users/USER_ROLES_AND_PERMISSIONS.md` plus the role-specific file — actor responsibilities and allowed actions.
7. The relevant `modules/*.md` file — module behavior and acceptance criteria.
8. The relevant `app-blocks/*.md` file — screen/component contracts.
9. `engineering/API_CONTRACTS.md`, `engineering/TESTING_ACCEPTANCE.md`, and `execution/TICKET_BACKLOG.md` — implementation details.

## Directory map

| Directory | What belongs here |
|---|---|
| `product/` | Product definition, scope, metrics and research boundaries |
| `users/` | User types, permissions, journeys and role playbooks |
| `modules/` | Functional requirements for app modules |
| `app-blocks/` | Screen-by-screen and reusable UI block contracts |
| `engineering/` | Architecture, data, API, security, testing, deployment and reliability |
| `operations/` | Academic editorial process, sources, provenance and admin support |
| `execution/` | Build order, tickets, definition of done and agent protocol |

## Source of truth and conflict resolution
- `AROHA_ENGINEERING_MASTER_SPEC.md` is the broad baseline and source reference.
- This split pack is the actionable implementation contract.
- `AGENTS.md` contains global coding-agent behavior and product invariants.
- If a task-specific document appears to conflict with a locked decision in `AGENTS.md`, stop and report the conflict. Do not silently choose a new product direction.
- When the product owner explicitly changes a decision, update all affected documents and the master spec in the same change.

## Suggested agent prompt
“Read `AGENTS.md` and `docs/README.md`. Inspect the existing repository before editing. Then implement only ticket `AROHA-00X` from `docs/execution/TICKET_BACKLOG.md`, using the listed module and app-block specifications. Add tests, run them, update docs, and report exact outcomes. Do not implement unrelated work.”

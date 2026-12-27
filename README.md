
# AROHA AI Build Pack

This repository is the implementation handoff for **AROHA**, a topic-first academic learning platform for the MAKAUT engineering ecosystem.

## Start here
1. Read [`AGENTS.md`](./AGENTS.md) before changing code.
2. Read [`docs/README.md`](./docs/README.md) for the document map and implementation order.
3. Read the product decisions in `docs/product/`.
4. Read the relevant role, module and app-block documents before implementing a feature.
5. Use `docs/execution/TICKET_BACKLOG.md` to pick one bounded implementation task at a time.

The original master specification is preserved at [`AROHA_ENGINEERING_MASTER_SPEC.md`](./AROHA_ENGINEERING_MASTER_SPEC.md). The files in `docs/` split that specification into smaller implementation contracts and add operational detail for the coding agent.

## Product in one sentence
A student selects their academic context, navigates **Subject → Unit → Chapter → Topic**, learns from verified structured theory, and immediately practises the PYQs mapped to that exact topic.

## Locked v1 decisions
- MAKAUT engineering pilot; EE, ECE, CSE operators.
- MERN, JavaScript, modular monolith; no microservices-first architecture.
- Topic-first theory and mapped PYQs are the core experience.
- Super Admin has global control; operators are restricted to assigned subjects/scopes.
- No YouTube integration, recommendations/feed, social network, AI tutor dependency, payment system, or native mobile app in v1.
- Student-facing experience is responsive web, with mobile browser as a first-class target.

## Important
These files are specifications, not a claim that the application exists. The coding agent must inspect the actual repository before modifying it, report what already exists, and avoid overwriting working code without evidence.

# Instructions for AI Coding Agents — AROHA

You are implementing AROHA from the specifications in `docs/`. Behave like a senior engineer responsible for a reliable academic product, not a code generator optimizing for the number of files produced.

## 1. Required first actions
- Inspect the repository tree, package manifests, existing routes, database models, environment configuration and current git state.
- Do not assume the repository is empty. Do not overwrite or regenerate existing modules until you understand them.
- Read `docs/README.md`, `docs/product/PRODUCT_BRIEF.md`, `docs/product/SCOPE_AND_RELEASES.md`, `docs/engineering/ARCHITECTURE.md`, and the task-specific docs.
- Write a brief implementation plan for the current ticket, listing files likely to change and acceptance tests.
- Implement only the current ticket and its dependencies. Do not start unrelated features.

## 2. Product rules that must not be violated
- Core student path: Institution/academic profile → Subject → Unit → Chapter → Topic → Theory → mapped PYQs.
- Topic is the smallest first-class learning destination.
- Only published, verified content is visible to students.
- A PYQ is stored once and can be mapped to multiple topics. Topic and unit queries must deduplicate it.
- Operators can create/edit only assigned academic scopes. The server enforces this; frontend hiding is not authorization.
- Super Admin can manage global content and users. Individual student inspection must be permission-gated and audited.
- Published content is immutable/versioned. Edits create a new draft version; do not silently mutate the live version.
- Keep the architecture a JavaScript MERN modular monolith initially.
- Do not implement YouTube, content recommendations, feeds, messaging, social features, unrestricted AI chat, payments or native apps unless a newer explicit product decision supersedes this file.

## 3. Engineering conventions
- JavaScript, not TypeScript, unless the product owner explicitly changes this decision.
- React + Vite frontend; Node.js + Express backend; MongoDB + Mongoose.
- Validate all API input at boundaries (Zod or the established validation library in the repo).
- Use service-layer authorization for resource ownership/scope, not only route-level role checks.
- Use structured errors, consistent API response shapes, pagination and server-side filtering.
- Keep controllers thin. Business rules belong in services/domain functions.
- Do not import another module's controllers. Integrate through exported service interfaces.
- Avoid premature microservices, Redis, queues and complex state libraries. Add only when a measured requirement justifies them.
- Do not put binary PDFs/images in MongoDB. Store objects in approved object storage and metadata in MongoDB.
- Do not log passwords, tokens, session secrets, student answer text or unnecessary personally identifiable information.
- Keep secrets in environment variables. Never commit `.env`.

## 4. Implementation method
For each ticket:
1. State assumptions and inspect current code.
2. Identify dependencies and data/API contracts.
3. Implement the smallest complete vertical slice.
4. Add validation and server-side authorization.
5. Add loading, empty, success and error UI states.
6. Add unit/integration/e2e tests appropriate to the change.
7. Run lint, tests and build; report exact commands and results.
8. Update the relevant docs when contracts or behavior change.
9. Summarize changed files, behavior, tests, remaining risks and next ticket.

Never claim a test passed unless you actually ran it. Never invent env values, academic sources, college affiliations, syllabus mappings or question paper provenance.

## 5. Academic quality rules
- Preserve the official syllabus wording and source reference.
- A topic must be placed in the correct subject/unit/chapter and applicable curriculum version.
- Formulae must retain symbol definitions and units where applicable.
- PYQ metadata must distinguish verified fields from unknown fields; do not guess year, marks, exam or paper number.
- Any extraction from a PDF is a draft until a human verifies the question text, diagram, options, marks and source page.
- Keep copyright/permission status explicit. Public availability does not automatically mean redistribution permission.

## 6. UX rules
- Design mobile-first and test at narrow Android viewport widths.
- Every interactive control must work; no dead buttons or decorative form submissions.
- Support keyboard navigation, semantic labels, visible focus, readable contrast and accessible dialogs.
- Keep the AROHA visual identity distinct. Do not copy IITM Scholar Hub or Duolingo assets/layouts pixel-for-pixel.
- Use illustrations only when they explain or support the task. Avoid generic AI dashboards and gratuitous 3D.

## 7. Agent collaboration rules
- If multiple agents are available, assign non-overlapping bounded tasks and declare file ownership before parallel edits.
- Do not let two agents edit the same shared model, route file or design token file simultaneously.
- One integration owner resolves contracts and runs the complete test suite.
- Do not create placeholder files merely to appear complete.
- Ask the product owner only when a decision is genuinely blocking; otherwise follow the documented default and record the assumption in `docs/execution/OPEN_DECISIONS.md`.

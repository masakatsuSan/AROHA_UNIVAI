# Frontend engineering standards

## Stack baseline
React + Vite + JavaScript, React Router, Tailwind CSS/CSS variables, accessible UI primitives, TanStack Query for server state, React Hook Form + Zod for forms, KaTeX for math rendering. Use the packages already present in the repository where possible; do not duplicate dependencies.

## Feature organization
Group by feature/domain (auth, onboarding, subjects, topic reader, PYQs, progress, operator CMS, Super Admin). Shared primitives belong in a shared UI directory. Avoid one giant component file or a generic components dump.

## Server state vs local state
- Server-owned content/progress belongs in the query cache.
- UI-only state (open accordion, editor selection, dialog visibility) belongs locally.
- Invalidate/refetch the narrowest correct query after mutation.
- Avoid copying server data into local state unless there is an explicit editing buffer.

## Routing and protection
Use route shells/guards for navigation quality, but backend authorization remains authoritative. On session expiry, preserve a safe return path and redirect to login. Unknown routes render a real 404 page.

## Forms
- Schema validation shared or aligned with server validators.
- Inline error messages linked to controls.
- Disable submit while pending; prevent duplicate submission.
- Preserve form values on recoverable failure.
- Warn before losing unsaved rich-text content.

## Responsive design
Test the core topic reader and CMS workflow at 360px-wide mobile, tablet and desktop. Tables need mobile fallback (cards or controlled horizontal scrolling). Touch targets should be comfortable; no hover-only actions.

## Performance
Use route-level code splitting where useful, image dimensions and modern formats, lazy-load large diagrams, avoid loading admin bundles for students, and profile before memoizing everything.

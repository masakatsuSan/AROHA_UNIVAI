# 11 — Design Recovery Plan

**Important:** This plan does NOT modify any UI code yet. Per project rules, visual recovery begins only after Milestone 1–2 functional/auth/routing fixes are stable and owner confirms the reconciled design direction (`04-source-of-truth.md`).

---

## 1. Visual Foundation & Tokens (Single Source of Truth)

Replace ad-hoc `gray-*` / `slate-*` / `blue-600` classes with semantic CSS variables in `client/src/index.css` mapped into `client/tailwind.config.js`:

- **Surfaces:**
  - `--bg-canvas`: `#F4F7FC` (pale blue-white editorial foundation)
  - `--bg-surface`: `#FFFFFF` (crisp paper surface)
  - `--bg-subtle`: `#EAF0FA` (light tint for active nav / code / callouts)
- **Ink & Borders:**
  - `--ink-primary`: `#0F1B33` (deep academic navy-ink)
  - `--ink-secondary`: `#475569` (readable slate body/meta)
  - `--ink-muted`: `#64748B` (captions / timestamps)
  - `--border-hairline`: `#D8E2F0` (quiet structural divider)
- **Accents (restrained electric blue):**
  - `--accent`: `#1A56FF` (primary actions, active indicator, links)
  - `--accent-hover`: `#1241CC`
  - `--accent-soft`: `#E8EEFF`
- **Semantic status (text + subtle hairline/dot, never rainbow boxes):**
  - Success/Published: `#166534` / `#ECFDF3`
  - Warning/Pending: `#92400E` / `#FFFBEB`
  - Danger/Error: `#991B1B` / `#FEF2F2`
- **Typography:**
  - Display / Headings (`font-display`): Expressive serif (e.g., *Instrument Serif*, *Source Serif 4*, or *Newsreader* loaded cleanly) for hero title, page titles, topic headings.
  - Interface & Body (`font-sans`): Clean sans-serif (e.g., *Inter* or *Plus Jakarta Sans*) with `tabular-nums` for metrics, marks, years, unit numbers.
  - Formulas / Codes (`font-mono` + KaTeX): KaTeX for LaTeX math; monospace only for subject codes and IDs.
- **Radius & Elevation:** Sharp/quiet editorial scale (`rounded-md` / `rounded-lg`), minimal hairline borders instead of heavy drop shadows.

---

## 2. Role-Specific Composition Blueprints

### Public Landing Page (`/`)
- Asymmetric editorial hero (serif display headline, concise single-sentence explanation, primary `Get started` / secondary `Log in` actions) paired with a **real typographic preview** of an actual topic hierarchy (`Unit → Chapter → Topic → Formula → PYQ`) — no fake charts, no card grid bloat.
- Simple horizontal hairline syllabus path explanation.
- Tight editorial FAQ using native `<details>`/`<summary>` or clean divider rows.

### Student Experience (Focus & Readability)
- Single shell (`StudentLayout` — delete orphaned `StudentShell.jsx`), fixed `navLinkClass({ isActive })`, subtle bottom hairline, mobile drawer.
- **Home (`/app`):** Calm serif greeting + single prominent "Continue learning" strip (or inline onboarding banner when profile incomplete) + clean subject directory list (not decorative card soup).
- **Topic Reader (`/subjects/.../topic/:topicSlug`):** Textbook layout (`max-w-[760px]` reading column) with breadcrumb rail, desktop chapter outline side-rail, serif topic title, calm theory blocks separated by whitespace & 2px left accent rule (no loud pastel boxes), real KaTeX math rendering, inline figure rendering, bottom sticky/footer bar with **Mark complete**, **Bookmark**, **Practice mapped PYQs**, and **Prev / Next**.
- **PYQ Library & Topic PYQs:** Filter bar with working query parameters, crisp hairline-separated question rows with tabular marks/year badges, expandable verified solution panel, source locator provenance line.

### Operator CMS (Density & Speed)
- Dedicated `OperatorLayout` with subject breadcrumb, quick links to **Units / Topics**, **PYQs**, **Review Queue**, and **Content Gaps**.
- Structured tree table (Subject → Unit → Chapter → Topic) showing real lifecycle status (`draft`, `in_review`, `published`, `archived`), theory version, and mapped PYQ count.
- Split-pane **Theory Block Editor** (structured block list with reorder, live KaTeX preview, autosave indicator, revision compare, submit/publish actions).

### Super Admin Console (Oversight & Honesty)
- Fix `/super-admin` route prefix and add responsive mobile navigation drawer.
- High-density hairline data tables backed ONLY by real APIs (explicit empty states when no records exist — zero fabricated numbers, zero emoji icon squares).
- Consistent status indicators, working server-side pagination and filters, and audited `Student 360` lookup table.

---

## 3. Rollout Order

1. Update `docs/modules/DESIGN_SYSTEM.md` once owner signs off on palette/typography direction.
2. Add font links + CSS custom properties in `client/src/index.css` & `client/tailwind.config.js`.
3. Fix & unify role shells (`StudentLayout`, new `OperatorLayout`, responsive `SuperAdminDashboard`).
4. Redesign **Student Topic Reader + `TheoryBlock` (+ KaTeX)** first (core product value).
5. Redesign **Home, Subject Catalogue, Unit/Chapter Browser, PYQ pages, Progress, Bookmarks, Onboarding**.
6. Build/style **Operator CMS** editors (Theory, PYQ, Review Queue).
7. Replace **Super Admin** mock views with clean real-data operational tables.
8. Polish **Landing / Login / Register** last to accurately showcase the real working product.

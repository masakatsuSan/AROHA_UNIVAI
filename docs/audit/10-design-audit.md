# 10 — Design Audit

**Purpose:** Evaluate AROHA's actual UI against the approved editorial visual direction (pale blue-white foundation, restrained electric-blue accents, expressive serif display typography, clean sans-serif UI, generous whitespace, real product UI, no generic AI SaaS templates or gratuitous 3D/illustrations).

---

## 1. Current Visual State vs Approved Direction

| Dimension | Actual Codebase | Approved Direction | Gap |
|---|---|---|---|
| **Color palette** | Split randomly between Tailwind default `slate-*` and `gray-*` with raw `blue-600` buttons, rainbow pastel boxes in `TheoryBlock.jsx` (`indigo`, `amber`, `violet`, `emerald`, `rose`, `sky`), and purple/green dots in `SuperAdminPermissions.jsx`. Zero CSS custom properties or tokens in `index.css` / `tailwind.config.js`. | Unified pale blue-white foundation, ink-navy text, restrained electric-blue accents, subtle structural hairline borders. | High — incoherent palette across screens. |
| **Typography** | System default sans-serif everywhere (`index.css` declares no `font-family`; no Google/self-hosted fonts loaded). Headings rely only on `font-bold text-3xl`. | Expressive serif display typography (titles/topic headings/landing hero) paired with clean sans-serif UI & readable body copy + tabular numerals. | High — feels flat and generic. |
| **Landing Page** (`LandingPage.jsx`) | Generic centered SaaS marketing layout with rounded cards (`rounded-xl border border-slate-200 bg-white`), generic feature boxes, and static FAQ. Does not show a real topic/PYQ preview or editorial hierarchy. | Editorial narrative layout showing the actual Subject → Unit → Chapter → Topic → Theory → PYQ product experience with crisp hierarchy and generous whitespace. | High. |
| **Student Learning Experience** (`HomePage.jsx`, `StudentTopicReader.jsx`, `TheoryBlock.jsx`) | `TheoryBlock.jsx` wraps every single block in a loud pastel bordered rectangle (`mb-6 rounded-lg border p-5`). Reading a full topic feels like stacked sticky notes instead of a calm academic textbook page. Equations render inside ugly `bg-gray-100 font-mono` `<code>` chips instead of typeset math. | Textbook-grade calm reading column (760–820px max width), subtle typographic block separation (left accent rules / whitespace / small-caps labels), properly typeset KaTeX formulas, inline PYQ action bar. | Critical for core reading experience. |
| **Operator CMS** (`OperatorDashboard.jsx`, `SubjectWorkspace.jsx`, `*Editor.jsx`) | Every page re-implements its own bare gray header. No shared navigation, no density controls, no status badges/tree indentation, no keyboard-friendly block editor. | Clean, high-density editorial workspace with persistent sidebar/breadcrumb rail, clear draft/review/published status indicators, and split-pane preview. | High. |
| **Super Admin Console** (`SuperAdmin*.jsx`) | Classic generic AI-generated SaaS dashboard: 4-up white rounded metric cards with fake numbers (`1,234`, `+12% vs last week`), emoji icons (`📝 ❓ ✓ 🔗`) inside pastel square badges (`SuperAdminContentGaps.jsx:25-29`), rainbow dots, non-functional pagination/filters. No mobile navigation. | Honest, high-density operational tables and real metrics only — no emoji icon boxes, no fake KPI cards, no rainbow pills. | High — actively violates product credibility. |
| **Navigation Chrome** | `StudentLayout` and `SuperAdminDashboard` highlight **every nav link simultaneously** due to the `navLinkClass(isActive)` bug. `StudentShell.jsx` exists as an inconsistent duplicate. | Single coherent shell per role with accurate active state, clear hierarchy, and responsive mobile drawer/navigation. | High. |
| **Doc Conflict** | `docs/modules/DESIGN_SYSTEM.md` still specifies `#FAFAF7` warm cream + `#6757E8` purple + Duolingo-inspired 3D WebP/Rive/R3F objects. | Pale blue-white + electric blue + editorial serif/sans, NO gratuitous 3D/AI illustrations. | Must be reconciled in docs before restyling. |

---

## 2. Specific Elements to Eliminate

1. Emoji badges in pastel squares (`SuperAdminContentGaps.jsx:25-29`).
2. Rainbow pastel card wrappers around every theory block (`TheoryBlock.jsx:16-27`).
3. Fake KPI cards, fake department completion bars with inline styles, and fake audit logs (`SuperAdminAnalytics.jsx`, `SuperAdminContentGaps.jsx`, `SuperAdminAuditLogs.jsx`, `SuperAdminSubjects.jsx`).
4. Duplicate `gray-*` vs `slate-*` styling drift across pages.
5. Repeated `rounded-xl border bg-white p-6` card grids where typographic lists, hairline tables, or clean two-column layouts communicate better.
6. Orphan `StudentShell.jsx` duplicate shell.

---

## 3. Keep & Strengthen

- Clean responsive sticky header structure in `LayoutRoutes.jsx` (after fixing `navLinkClass`).
- Accessible `aria-label`, `role="status"`, and focus-ring utility in `index.css`.
- Clear empty/loading/error state discipline across student pages (extend consistently to ops/admin).
- Distinct content hierarchy across `Landing` → `Student Reader` → `Operator CMS` → `Super Admin Oversight`.

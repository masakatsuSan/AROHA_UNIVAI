## 8. Visual design system

### 8.1 Visual direction

**Direction:** premium academic clarity + friendly 3D learning cues.

The product must feel trustworthy enough for serious engineering study and warm enough to make a large syllabus approachable. 3D art supports orientation and feedback; it does not compete with the theory text.

### 8.2 Provisional design tokens

These are initial implementation tokens and can be refined in a design review before full UI polish.

| Token | Suggested value | Usage |
|---|---|---|
| `--aroha-ink` | `#17172B` | Main text / dark surfaces |
| `--aroha-primary` | `#6757E8` | Main brand action |
| `--aroha-primary-soft` | `#EEEAFE` | Selected states / soft backgrounds |
| `--aroha-canvas` | `#FAFAF7` | Main page background |
| `--aroha-surface` | `#FFFFFF` | Cards and content surfaces |
| `--aroha-success` | `#27865B` | Completed / verified |
| `--aroha-warning` | `#B87921` | Pending / needs review |
| `--aroha-danger` | `#C44B55` | Error / destructive action |
| `--aroha-border` | `#E7E7ED` | Dividers and card outlines |

Keep contrast accessible. Do not communicate status using colour alone; include text or icons.

### 8.3 Typography and layout

- Use a highly readable sans-serif family with consistent numeral rendering.
- Body text should be comfortable for long theory pages; avoid tiny grey text.
- Use a restrained type scale: display, page title, section title, body, caption.
- Base spacing grid: 4px; most component spacing uses multiples of 4 or 8.
- Maximum theory reading width: approximately 760–820px on desktop.
- Touch targets: aim for at least 44px in the mobile interface.
- Keep line lengths readable; avoid full-width formula paragraphs.

### 8.4 3D object system

Use custom AROHA objects instead of copying a third-party mascot.

Suggested object families:
- Common engineering: dimensional cube, book, mathematical sphere, waveform.
- EE: circuit board, transformer, rotating motor, waveform.
- ECE: signal wave, antenna, transistor, modulation graph.
- CSE: logic gate, data structure cube, terminal tile, binary object.

Implementation strategy:
1. Start with pre-rendered WebP/AVIF 3D illustrations for reliable performance.
2. Use Rive or Lottie for compact animation where state feedback genuinely benefits.
3. Use real-time WebGL / React Three Fiber only for one or two justified interactive scenes; do not make the whole dashboard a 3D canvas.
4. Lazy-load large art assets and provide static fallbacks.
5. Respect `prefers-reduced-motion`; never make content dependent on animation.
6. Avoid autoplaying sounds, forced streaks, flashing elements or game mechanics that distract from study.

### 8.5 Motion rules

- Small hover / press feedback: 120–180ms.
- Page transitions: 160–240ms, subtle.
- Completion animation: short, skippable and not repeated every time a page re-renders.
- Skeleton loaders instead of empty flashing layouts.
- No animation on every scroll or every paragraph.

### 8.6 Component library

Build reusable components:
- `AppShell`, `StudentSidebar`, `MobileBottomNav`, `OpsShell`, `SuperAdminShell`;
- `SubjectCard`, `UnitAccordion`, `ChapterRow`, `TopicRow`, `ProgressRing`;
- `TheoryBlock`, `FormulaBlock`, `DerivationBlock`, `ExampleBlock`, `FigureBlock`;
- `PyqCard`, `PyqMetadata`, `SolutionPanel`, `TopicPyqList`;
- `Breadcrumbs`, `AcademicContextHeader`, `SearchCommand`;
- `StatusBadge`, `VerificationLabel`, `ContentCoverageBar`;
- `DataTable`, `FilterBar`, `EmptyState`, `ErrorState`, `Skeleton`;
- `ContentEditor`, `BlockToolbar`, `RevisionCompare`, `PublishDialog`;
- `MetricCard`, `FunnelView`, `ActivityTimeline`, `Student360Panel`.

### 8.7 Responsive breakpoints

Use a mobile-first layout with breakpoints approximately:
- small: 0–639px;
- medium: 640–1023px;
- large: 1024–1279px;
- extra large: 1280px and above.

Do not assume desktop admin tables fit on mobile. Provide horizontal scrolling or responsive row cards, and keep operator editing usable on tablets.

---

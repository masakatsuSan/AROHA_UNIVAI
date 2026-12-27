## 21. Content operations playbook

### 21.1 Operator content workflow

```mermaid
flowchart TD
    A[Operator selects assigned subject] --> B[Select unit]
    B --> C[Create chapter]
    C --> D[Create topics]
    D --> E[Write structured theory]
    E --> F[Create or import PYQs]
    F --> G[Map PYQs to exact topics]
    G --> H[Preview as student]
    H --> I[Run content checklist]
    I --> J[Submit for review]
    J --> K{Super Admin decision}
    K -->|Approved| L[Publish immutable version]
    K -->|Changes requested| M[Edit draft]
    M --> E
    K -->|Rejected| N[Archive / record reason]
```

### 21.2 Content checklist per topic

- [ ] Correct subject, unit and chapter.
- [ ] Topic title matches syllabus language or includes an approved alias.
- [ ] Learning objective is clear.
- [ ] Definitions / theory are accurate.
- [ ] Symbols and units are explained.
- [ ] Formulae render correctly.
- [ ] Derivation steps are complete where needed.
- [ ] Worked examples are checked.
- [ ] Figures are legible and have captions / alt text.
- [ ] PYQs are mapped to the correct topic(s).
- [ ] Question year, marks and source are captured.
- [ ] Solution status is accurate.
- [ ] Copyright / source permission has been considered.
- [ ] Preview has been checked on desktop and mobile.

### 21.3 Operator scorecard

Use operational metrics as quality signals, not a race to maximize the number of topics.

| Measure | Interpretation |
|---|---|
| Topics drafted | Work in progress |
| Topics published | Completed editorial output |
| PYQs mapped | Coverage depth |
| Mapping corrections | Accuracy signal |
| Student reports | Issues needing review |
| Content age | Potential stale syllabus risk |
| Review turnaround | Operational responsiveness |

Do not reward operators only for volume. Reward correctness, completeness, review quality and correction rate.

---

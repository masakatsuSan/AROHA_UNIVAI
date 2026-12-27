## 7. Wireframe specifications

These are structural wireframes, not final pixel designs. The final UI should be implemented with reusable components and responsive breakpoints.

### 7.1 Student home

```text
┌─────────────────────────────────────────────────────────────────────┐
│ AROHA        Search subjects, topics or PYQs             Profile     │
├───────────────┬─────────────────────────────────────────────────────┤
│ Home          │ Good morning, [Student]                              │
│ Subjects      │ Continue learning                                    │
│ Progress      │ ┌─────────────────────────────────────────────────┐ │
│ Saved         │ │ Engineering Mathematics · Unit 1 · Limits        │ │
│               │ │ Continue topic  →                                 │ │
│               │ └─────────────────────────────────────────────────┘ │
│               │ Your subjects                                        │
│               │ ┌────────────┐ ┌────────────┐ ┌────────────┐         │
│               │ │ Subject A  │ │ Subject B  │ │ Subject C  │         │
│               │ │ Units/topics│ │ Units/topics│ │ Units/topics│         │
│               │ └────────────┘ └────────────┘ └────────────┘         │
│               │ Recent progress                                      │
│               │ Topic · Theory completed · 2 PYQs attempted          │
└───────────────┴─────────────────────────────────────────────────────┘
```

Home should prioritize the next useful academic action. Avoid recommendation carousels, random content tiles and unnecessary promotional panels.

### 7.2 Subject page

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Subjects / Engineering Mathematics                                  │
│ Engineering Mathematics    Semester 1   [Course code]                │
│ Subject overview · syllabus version · content coverage              │
├─────────────────────────────────────────────────────────────────────┤
│ Units                                                               │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │ Unit 1  Differential Calculus                        3 chapters  │ │
│ │ Chapter 1  Limits & Continuity                       4 topics    │ │
│ │ Chapter 2  Differentiation                            5 topics    │ │
│ └─────────────────────────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │ Unit 2  ...                                                      │ │
│ └─────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

### 7.3 Topic reader

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Subject / Unit 1 / Chapter 1 / Limits                               │
├───────────────────────────────┬─────────────────────────────────────┤
│ TOPIC OUTLINE                 │ Limits                              │
│ ○ Introduction                │ Learning objective                  │
│ ○ Definition                  │ Theory section                      │
│ ○ Properties                  │ [Readable structured content]       │
│ ○ Worked examples             │                                     │
│ ○ Common mistakes             │ Formulae / derivation                │
│ ○ PYQs                        │ Worked example                      │
│                               │                                     │
│ Progress: In progress         │ [Mark section complete]              │
│                               │                                     │
│                               │ Relevant previous-year questions     │
│                               │ 2025 · 5 marks · Open question →     │
│                               │ 2024 · 3 marks · Open question →     │
└───────────────────────────────┴─────────────────────────────────────┘
```

The topic page should keep theory and its mapped PYQs connected. Do not place unrelated recommendations between them.

### 7.4 Operator CMS

```text
┌─────────────────────────────────────────────────────────────────────┐
│ AROHA OPS       EE Operator                           Preview / Save │
├────────────────┬────────────────────────────────────────────────────┤
│ Assigned       │ Subject: Engineering Mathematics                    │
│ Subjects       │ Unit 1 > Chapter 1 > Limits                          │
│ Review queue   │                                                    │
│ Revisions      │ Topic metadata                                      │
│                │ Title: [Limits________________________]              │
│                │ Learning objective: [_________________]              │
│                │                                                    │
│                │ Theory blocks                                       │
│                │ [Definition block]                                  │
│                │ [Theory block]                                      │
│                │ [Formula block]                                     │
│                │ [+ Add block]                                       │
│                │                                                    │
│                │ Mapped PYQs                                         │
│                │ [Add existing question] [Create question]            │
│                │                                                    │
│                │ [Save draft] [Preview] [Submit for review]            │
└────────────────┴────────────────────────────────────────────────────┘
```

The CMS must prevent invalid parent-child relationships. If an operator changes the chapter, the topic must be revalidated against the new unit and subject.

### 7.5 Super Admin command centre

```text
┌─────────────────────────────────────────────────────────────────────┐
│ AROHA CONTROL CENTRE                              Super Admin        │
├────────────────┬────────────────────────────────────────────────────┤
│ Overview       │ Active learners · New students · Retention          │
│ Students       │ ┌──────────┐ ┌──────────┐ ┌──────────┐               │
│ Activity       │ │ WAL      │ │ D7       │ │ PYQ rate │               │
│ Analytics      │ └──────────┘ └──────────┘ └──────────┘               │
│ Academic CMS   │ Learning funnel                                      │
│ Content gaps   │ Registered → Onboarded → Topic → PYQ attempted       │
│ Operators      │                                                      │
│ Audit logs     │ Content coverage by subject / unit                   │
│ Settings       │ Search failures · pending reviews · reported errors   │
└────────────────┴────────────────────────────────────────────────────┘
```

### 7.6 Student 360

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Student 360       Internal user ID             [Support access log]  │
├─────────────────────────────────────────────────────────────────────┤
│ Academic profile: College · Branch · Batch · Semester                │
│ Lifecycle: New / Activated / Retained / Dormant / Reactivated         │
│                                                                       │
│ Progress: Subjects · Units · Topics · PYQ attempts                    │
│ Interest signals: topic visits · active time · bookmarks · attempts   │
│                                                                       │
│ Activity timeline                                                    │
│ 09:15 Topic opened: Limits                                            │
│ 09:18 Theory section completed                                        │
│ 09:22 PYQ opened                                                      │
│ 09:26 Attempt submitted                                               │
│                                                                       │
│ Filters: date · subject · unit · topic · event                        │
└─────────────────────────────────────────────────────────────────────┘
```

Access to an individual profile must be recorded. Passwords, refresh tokens, raw authentication secrets and private typed text are never displayed.

---

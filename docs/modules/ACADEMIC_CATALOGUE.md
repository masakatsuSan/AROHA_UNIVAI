## 4. Academic domain and curriculum model

### 4.1 Academic hierarchy

```text
Institution (MAKAUT)
└── College
    └── Programme (e.g. B.Tech)
        └── Discipline / Branch (EE, ECE, CSE, etc.)
            └── Academic Batch / Curriculum Version
                └── Semester
                    └── Subject Offering
                        └── Subject
                            └── Unit
                                └── Chapter
                                    └── Topic
                                        ├── Topic Content Version(s)
                                        ├── PYQ Mappings
                                        └── Student Progress
```

### 4.2 Important distinction: subject identity vs subject applicability

A subject is an academic concept/course. A subject offering says where and when that course applies.

This distinction is necessary because a common subject may appear in multiple engineering branches, semesters or curriculum versions. Do not duplicate the full topic content for every branch if the underlying syllabus is identical.

Recommended entities:
- `subjects`: canonical subject record;
- `subjectOfferings`: mapping of a subject to programme, branch, semester, curriculum year and applicable college scope;
- `curriculumVersions`: version of the official curriculum;
- `units`, `chapters`, `topics`: canonical subject hierarchy;
- `syllabusMappings`: mapping from official syllabus wording to AROHA topics.

If two branches have materially different syllabi for the same named subject, use separate offerings and, where needed, separate syllabus versions or separate subject records. Do not force them into one tree merely because the title is similar.

### 4.3 Topic as the atomic learning unit

Every topic must support:
- stable ID and readable slug;
- subject, unit and chapter relationships;
- learning objective(s);
- optional prerequisite topics;
- ordered theory sections;
- formulae and derivations;
- worked examples;
- diagrams or figures where relevant;
- common mistakes / exam cautions;
- mapped PYQs;
- estimated study time (optional editorial estimate, not a guarantee);
- published content version;
- verification state and source metadata.

### 4.4 Topic content template

The topic editor should offer standard section blocks:

1. Introduction / learning objective.
2. Prerequisites (optional).
3. Conceptual explanation.
4. Formal definition / statement.
5. Formulae and notation.
6. Derivation / proof (when appropriate).
7. Worked examples.
8. Diagram / figure (when appropriate).
9. Common mistakes / misconceptions.
10. Exam relevance / question-solving cues.
11. Quick revision summary.
12. Related PYQs (automatically assembled from verified mappings).

Not all blocks are mandatory for every topic. The editor should show a completion checklist, not force irrelevant blocks.

### 4.5 Academic data provenance

Every subject offering, syllabus version, question paper and PYQ should retain:
- source document title;
- official source URL or upload record;
- academic year / curriculum year;
- page number or source locator when applicable;
- uploader / contributor;
- verification status;
- reviewer and verification timestamp;
- copyright / permission note where applicable.

A publicly accessible file is not automatically permitted for re-hosting. If redistribution rights are unclear, store metadata and link to the source rather than copying the file.

### 4.6 MAKAUT source-of-truth process

Use official MAKAUT material first. Verify every imported college, course code, syllabus version and academic year against official documents before publishing. Official starting points:
- Affiliated-college information: <https://makautwb.ac.in/page.php?id=194>
- Syllabus / curriculum: <https://www.makautwb.ac.in/page.php?id=195>
- University home: <https://makautwb.ac.in/>

The official site and its documents can change. Every import must store the exact source URL and date of verification. Do not hardcode third-party claims about the number of colleges or students as permanent facts.

---

# Unit, chapter and topic creation workflow

## 1. Select the academic context
The operator opens an assigned subject and sees its subject code, programme/branch applicability, semester, curriculum version, source syllabus and current hierarchy. If the subject is missing or incorrectly assigned, the operator requests Super Admin action instead of creating an unofficial duplicate.

## 2. Create a unit
Required fields: unit number, title, parent subject, display order, source syllabus text/reference. Optional fields: description, learning outcomes. Validate unique unit number within the appropriate subject/curriculum structure. Preserve the exact official syllabus reference.

## 3. Create chapters
Required fields: chapter title, parent unit and order. Optional fields: summary, learning outcomes and source syllabus locator. Reordering chapters updates order only; it does not recreate their topics.

## 4. Create topics
Required fields: title, parent chapter and order. Recommended fields: short description, learning objective(s), syllabus phrase/reference, prerequisites and optional editorial study-time estimate. Create a stable internal ID and slug. Slugs may change through a redirect-aware operation; IDs must not change.

## 5. Add theory
Open the topic editor and build ordered structured sections. Use math blocks for equations and derivations. Include worked examples and diagrams when academically useful. Do not fill every optional block with boilerplate merely to satisfy a checklist.

## 6. Attach PYQs
Create or find the canonical question record, then map it to this topic. A single question can map to several topics. Do not duplicate it to make it appear in multiple lists.

## 7. Preview and validate
Preview the same rendering students will see. Check desktop and mobile layouts, equations, diagrams, source locators and question links. Run the content completeness checklist.

## 8. Submit for review
Submit a specific draft version with a summary of changes. After submission, further edits must create a new draft revision or follow the defined changes-requested workflow. Reviewers must know exactly which version they are approving.

## Error handling
- Missing parent: block creation and show the required parent path.
- Duplicate sibling unit/chapter/topic: show the existing record and offer navigation rather than silently duplicating.
- Missing source: allow a draft only when policy permits, but visibly flag it as unverified; publication should be blocked for source-dependent official syllabus claims.
- Reorder conflict: reload the authoritative order and ask the operator to retry; do not silently overwrite a concurrent change.

# Topic theory editor

## Editor model
Use a document-like structured block editor (Tiptap is the recommended candidate) with a strict schema. Do not store arbitrary executable HTML. Render math with KaTeX or an equivalent supported renderer and sanitize any permitted rich text.

## Supported block types
- `learning_objective`
- `prerequisites` (optional)
- `concept_explanation`
- `definition`
- `formula` (LaTeX source, symbol definitions, units, optional conditions)
- `derivation` (ordered steps)
- `worked_example` (problem, method, steps, answer and explanation)
- `figure` (asset reference, caption, alt text, source/permission metadata)
- `common_mistakes`
- `exam_relevance`
- `quick_revision`

Related PYQs are assembled from verified mappings; they are not manually duplicated inside the theory body.

## Editor UX
- Insert/reorder supported blocks.
- Save draft and display last-saved timestamp/status.
- Undo/redo.
- Math preview before save.
- Desktop/mobile student preview.
- Unsaved-change warning.
- Content checklist with required vs optional sections.
- Revision summary on submit.

## Validation
- Reject unknown block types and malformed schemas.
- Validate LaTeX syntax where feasible and visibly flag rendering errors.
- Validate figure references and require alt text.
- Require captions/source rights fields where relevant.
- Keep content block ordering explicit.
- Never run scripts or raw executable HTML from authored content.

## Publication
A published topic points to one immutable `topicContentVersion`. Editing published content creates a new draft version. The review queue compares the draft against the active published version. Rollback republishes a previous immutable version through an audited action; it does not delete history.

## Acceptance criteria
- A theory draft can be saved, reopened and previewed consistently.
- Equations render on common mobile and desktop browsers.
- A published version does not change when a draft is edited.
- Invalid or unsafe rich content is rejected or safely normalized.

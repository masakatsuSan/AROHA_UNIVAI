# Operator app blocks — UI contract

| Block | Purpose / data | Interactions | Required states |
|---|---|---|---|
| OperatorShell | Scoped navigation and role context | Navigate permitted ops pages | assignment load failure |
| AssignmentSummary | Assigned subjects and scopes | Open subject | no assignments |
| SubjectWorkspaceCard | Subject/curriculum/source status | Open workspace | missing source warning |
| CoveragePanel | Units/chapters/topics/theory/PYQ completeness | Drill into gaps | no content yet |
| AcademicTree | Subject→unit→chapter→topic tree | Select, reorder, add child | empty/loading/conflict |
| UnitForm | Unit metadata and source reference | Create/update | validation, duplicate, save failure |
| ChapterForm | Chapter metadata and order | Create/update/reorder | invalid parent |
| TopicMetadataForm | Topic title/objectives/prerequisites/slug | Save draft | duplicate slug, invalid curriculum |
| TheoryBlockEditor | Structured section editing | Add, edit, reorder, preview, save | autosave, unsaved, validation failure |
| PYQEditor | Question text, metadata, source | Save draft | incomplete provenance |
| PYQPicker | Search existing canonical questions | Select question | no match / duplicate candidate |
| MappingEditor | Topic mapping collection | Add/remove mappings and notes | duplicate mapping, scope denial |
| StudentPreview | Exact student rendering of draft | Switch viewport/section | unpublished warning |
| CompletenessChecklist | Missing/invalid editorial requirements | Jump to issue | blocked/unblocked |
| SubmitForReview | Version summary and comments | Submit draft | permission denied, conflict |
| RevisionHistory | Versions and reviewer actions | Compare/restore draft | no prior version |

All blocks must display the current subject/curriculum context to reduce accidental cross-subject edits. Operators must not see global student analytics through the operator shell.

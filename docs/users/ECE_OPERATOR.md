# ECE Operator — role and operating contract

## Mission
Maintain accurate, complete and well-structured Electronics and Communication Engineering (ECE) academic content in AROHA.

## Default scope
ECE subjects plus common subjects specifically assigned to the ECE operations group.

The actual scope comes from `adminAssignments` and server-side permissions, not from the role label or a hard-coded discipline check. Super Admin may add or remove subject assignments at any time.

## Daily workflow
1. Sign in to `/ops` and inspect assigned subjects, drafts, review feedback and content gaps.
2. Open a subject and verify the curriculum version, syllabus source and current unit tree.
3. Create or update units, chapters and topics in the correct hierarchy.
4. Add theory using the structured topic editor; preserve mathematical notation, definitions, derivations and examples.
5. Add PYQs with known metadata and source provenance. Leave unknown fields explicitly unknown rather than guessing.
6. Map each PYQ to every genuinely relevant topic; never create duplicate copies of the same question merely to show it in multiple places.
7. Preview the student view at desktop and mobile widths.
8. Complete the academic checklist and submit the draft for review.
9. Respond to changes requested by the Super Admin and create a new revision.

## Allowed actions
- Read published content in assigned scopes and drafts in permitted assigned scopes.
- Create/edit draft units, chapters, topics, topic theory, PYQs and mappings in assigned scopes.
- Upload source files when the upload permission and storage rules allow it.
- Preview unpublished changes.
- Submit content for review.
- View own revisions, review comments and operator quality metrics.

## Not allowed by default
- Edit unassigned subjects or another discipline's content.
- Publish or silently overwrite live content.
- Inspect individual student profiles, attempts or activity timelines.
- Change another operator's assignments or global platform settings.
- Delete provenance records or bypass review requirements.

A reviewer/publisher permission may be granted explicitly, but it is not implied by being an operator.

## Quality standard
Every topic must have a correct parent path, a clear learning objective, accurate theory, correct equations/symbols/units, checked examples where applicable, verified sources and relevant PYQ mappings. Every PYQ must have truthful metadata, readable question content, accurate diagram/options and explicit solution-verification status.

## Success measures
Quality and completeness matter more than raw volume. Monitor first-pass approval rate, correction rate, mapped-PYQ accuracy, provenance completeness, review turnaround and stale-content reports. Do not optimize for the largest topic count.

# PYQ mapping engine

## Purpose
Make a student's topic page show questions that genuinely test that topic, without copying the same question into separate topic records.

## Data model
Use a `pyqMappings` collection/table with at minimum:
- `pyqId`
- `topicId`
- `mappingType` (primary/secondary or equivalent, if useful)
- `relevanceNote` (optional)
- `status` (draft/active/archived)
- `createdBy`, `updatedBy`, timestamps and verification state

Enforce a unique active mapping pair for `(pyqId, topicId)`.

## Mapping workflow
1. Operator selects an existing question or creates a canonical draft.
2. Selects one or more relevant topics.
3. Explains relevance where ambiguity exists.
4. Reviews whether the question tests the topic directly or only depends on a prerequisite.
5. Submits the mapping with the question/content revision for review.
6. Super Admin/reviewer approves and publishes the mapping.

## Query behavior
- Topic query returns active mappings for that topic and only published/verified PYQs that the student's academic offering permits.
- Chapter/unit query traverses descendant topic mappings and deduplicates by canonical `pyqId`.
- Subject query can aggregate questions with pagination and filters.
- Do not leak draft questions through aggregate endpoints.
- Sort by known exam year descending only when the year is verified; support relevance/order where curated.

## Corrections
Deactivating a mapping must not delete the canonical question. Mapping history records who changed it, when and why. If a question is relevant to two topics, preserve both mappings while showing it once in a unit-level aggregate list.

## Acceptance tests
- One PYQ mapped to two topics appears in both topic pages.
- The same PYQ appears only once in the parent unit aggregate.
- Removing one mapping does not remove the question or its other mappings.
- Draft mappings/questions are not returned to students.

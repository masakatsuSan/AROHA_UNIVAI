# PYQ question bank

## Core principle
A previous-year question is a canonical record stored once. It may be linked to several topics via mapping records. The question bank holds question identity and provenance; mappings express academic relevance.

## PYQ metadata
- question text and structured parts;
- question paper reference;
- exam/session/year (only when verified);
- question number and sub-question labels;
- marks and optional duration;
- question type and options, if applicable;
- image/diagram asset references;
- source document, page number or locator;
- source upload/URL, contributor and verification status;
- solution text/steps and solution verification state;
- curriculum version and relevant subject identity;
- lifecycle status and revision metadata.

Do not convert unknown metadata into guesses. Use explicit `unknown`/null and an editorial warning state.

## Entry methods
**Manual entry (P0):** operator creates paper metadata and question, enters exact wording, diagram/options, marks and source locator.

**PDF-assisted import (P1):** upload, validate file, extract candidate questions into a staging area, then human verifies each question. Extraction output is never automatically published.

## Solutions
Represent solution content separately from question text. Track `not_available`, `draft`, `needs_review`, `verified` or equivalent controlled status. Students must be able to distinguish an official solution from a community/editorial explanation.

## Deduplication
Use provenance and normalized fingerprints as duplicate-detection signals, not as sole proof. Similar questions can be legitimately repeated in different sessions. A human resolves merge candidates. Do not silently merge records.

## Acceptance criteria
- Question text, options and diagrams render faithfully.
- Every source-dependent question records its provenance.
- A draft question cannot appear to students.
- Duplicate candidates are surfaced for review.
- Edits and verification changes are revisioned and auditable.

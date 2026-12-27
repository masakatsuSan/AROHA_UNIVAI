# File uploads and object storage

## Scope
PDFs, question-paper scans, diagrams and content images are stored outside MongoDB. MongoDB stores metadata, storage key, MIME type, size, checksum, provenance, permissions and processing status.

## Upload workflow
1. Authenticate and authorize the uploader for the target content scope.
2. Request a scoped upload authorization or send through a validated upload endpoint.
3. Enforce allowed extensions and actual MIME/magic-byte checks, size limits and rate limits.
4. Store in a private bucket by default; expose through signed URLs or controlled CDN paths.
5. Scan/validate where supported before making the asset available.
6. Save metadata and attach it to a draft content version.
7. Human verifies academic content and copyright/redistribution rights before publication.

## Security
- Never trust filename or browser MIME alone.
- Generate storage keys; do not use untrusted paths.
- Prevent public bucket listing.
- Avoid serving untrusted active content inline.
- Keep signed URL lifetime short and scope it to the intended object/action.
- Record uploader and source provenance.

## PDF-assisted PYQ import
Extraction is a staging aid only. Operators must verify wording, question parts, diagrams, options, marks, page locator and year before submit. Unverified extraction cannot become published content automatically.

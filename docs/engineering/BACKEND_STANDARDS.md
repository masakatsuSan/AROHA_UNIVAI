# Backend engineering standards

## Layering
Route → authentication/role middleware → input validation → controller → service/domain logic → model/repository/integration. Controllers translate HTTP; services enforce business and scope rules.

## Module boundaries
Modules own their routes, validators, models (where appropriate), services, policies and tests. Cross-module operations call exported service functions. Do not import another module's controller or reach into private model internals.

## API behavior
- Version prefix such as `/api/v1`.
- Consistent success/error envelopes.
- Correct HTTP status codes.
- Pagination/filter/sort validation and bounded limits.
- Never trust user IDs, role, scope, owner IDs or publication status from the client.
- Validate ObjectIds and referenced entity relationships.

## Authorization
Check global role and resource assignment in service functions for every mutation and protected read. A route guard alone is insufficient. Test vertical and horizontal privilege escalation.

## Data integrity
Use transactions where supported and needed for multi-document state transitions; otherwise design idempotent operations and compensating behavior. Enforce unique indexes for mapping pairs and sibling hierarchy identifiers. Prefer archive/versioning over destructive hard deletes.

## Errors and logs
Use a centralized error handler with safe client messages and structured server logs. Include correlation/request IDs. Do not log credentials, tokens, private question attempts or unnecessary personal information.

## Background work
Do not introduce queues until imports, exports, scans or other long-running operations need them. Any later job must be idempotent, retryable, observable and safely deduplicated.

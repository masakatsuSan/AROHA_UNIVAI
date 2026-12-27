## 17. Reliability, observability and operations

### 17.1 Logs

Use structured JSON logs with:
- timestamp;
- severity;
- request ID / trace ID;
- route and HTTP method;
- response status and latency;
- authenticated internal user ID where permitted;
- error code and safe message.

Do not log tokens, passwords, sensitive request bodies or full answer text.

### 17.2 Metrics

Track:
- request count, error rate and p50/p95/p99 latency;
- MongoDB query duration and connection pool health;
- object-storage upload failures;
- queue waiting / failed jobs if queues are enabled;
- email provider failure rate;
- frontend JS errors and Web Vitals;
- cache hit rate if Redis is enabled.

### 17.3 Tracing

Start with request IDs and structured logs. Add OpenTelemetry distributed tracing when the API and workers become multiple deployable processes or when tracing is needed to diagnose latency.

### 17.4 Backups and recovery

- Enable automated managed-database backups.
- Document the recovery point objective (RPO) and recovery time objective (RTO).
- Test restoring a backup into a non-production database.
- Back up source assets / files through object storage versioning or provider backup policy where applicable.
- Keep migration scripts and seed data version-controlled.
- Maintain a runbook for database connection failure, provider outage and compromised credentials.

### 17.5 Incident levels

| Severity | Example | Response |
|---|---|---|
| SEV-1 | Student data exposure, authentication compromise, database corruption | Restrict access, preserve evidence, notify responsible owner, follow breach process |
| SEV-2 | Login unavailable or main learning pages unavailable | Roll back or mitigate, communicate status |
| SEV-3 | A subject tree or PYQ mapping is wrong | Unpublish affected item, restore correct version, correct mapping |
| SEV-4 | Cosmetic issue or isolated minor UI bug | Add to normal bug queue |

---

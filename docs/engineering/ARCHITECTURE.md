## 9. Technology stack and implementation tags

### 9.1 MVP stack

| Layer | Technology | Reason |
|---|---|---|
| Frontend | React + Vite | Fast SPA development and component reuse |
| Language | JavaScript + JSDoc | Matches the initial team workflow; runtime validation supplies safer boundaries |
| Routing | React Router | Route-level shells, nested academic paths and protected routes |
| Styling | Tailwind CSS + CSS variables | Consistent design tokens and rapid responsive layouts |
| UI primitives | Radix UI / shadcn-style components | Accessible dialogs, menus, tabs and forms; style them as AROHA |
| Motion | Framer Motion or CSS transitions | Small purposeful transitions |
| 3D / illustration | Optimized WebP/AVIF first; Rive/Lottie selectively; React Three Fiber only when needed | Performance-first visual delight |
| Server | Node.js + Express | Single service boundary for initial product |
| Database | MongoDB Atlas + Mongoose | Academic content and student records |
| Validation | Zod | Validate API inputs and shared frontend forms |
| Auth | Argon2id or bcrypt + secure cookie-based session/refresh design | Password protection and session controls |
| Storage | S3-compatible object storage (e.g. S3 / R2) | PDF and image storage outside MongoDB |
| CDN / edge | Hosting-provider CDN / Cloudflare | Static delivery and basic edge protection |
| Analytics | PostHog candidate | Events, funnels, retention, paths and trends |
| Error monitoring | Sentry or equivalent | Frontend/backend errors |
| Logs | Structured JSON logs with Pino | Queryable operational logs |
| Testing | Vitest, Testing Library, Supertest, Playwright | Unit, API, UI and end-to-end coverage |
| Load testing | k6 | Reproducible load tests |
| CI | GitHub Actions | Lint, test, build and deploy workflow |

### 9.2 Suggested package groups

**Client**
- `react`, `react-dom`, `react-router-dom`;
- `tailwindcss`, `postcss`, `autoprefixer`;
- `@tanstack/react-query` for server-state fetching and caching;
- `react-hook-form`, `zod`, `@hookform/resolvers`;
- `framer-motion` for restrained motion;
- `lucide-react` for consistent icons;
- `katex` or `react-katex` for formula rendering;
- `dompurify` only for safe rendering of any permitted sanitized HTML output (prefer structured blocks).

**Server**
- `express`, `mongoose`, `zod`;
- `argon2` or `bcrypt`;
- `helmet`, `cors`, `cookie-parser`, rate-limit middleware;
- `pino`, `pino-http`;
- `jose` if JWT-based token handling is chosen;
- object-storage SDK compatible with selected provider;
- `vitest`, `supertest` for tests.

**Later / conditional**
- `ioredis` + `bullmq` when background jobs or distributed rate limiting are required;
- OpenTelemetry SDK when tracing across API and worker processes becomes valuable;
- Redis cache only after query and response profiling identifies repeated expensive reads.

Do not blindly install every package at project creation. Lock versions, review security advisories, and keep a dependency update process.

---

## 10. System architecture

### 10.1 MVP architecture: modular monolith

```mermaid
flowchart TB
    U[Student / Operator / Super Admin] --> CDN[CDN + WAF]
    CDN --> WEB[React + Vite Web App]
    WEB --> API[Express API]
    API --> AUTH[Auth Module]
    API --> ACADEMIC[Academic Module]
    API --> CMS[Content CMS Module]
    API --> LEARN[Learning / Progress Module]
    API --> ANALYTICS[Analytics Adapter]
    API --> AUDIT[Audit Module]
    AUTH --> DB[(MongoDB Atlas)]
    ACADEMIC --> DB
    CMS --> DB
    LEARN --> DB
    AUDIT --> DB
    CMS --> OBJ[Object Storage]
    WEB --> PH[PostHog / Product Analytics]
    API --> LOG[Error + Structured Logs]
```

All modules run inside one Express deployment initially. Keep module boundaries in code so future extraction is possible without starting with a distributed system.

### 10.2 Internal backend module boundaries

```text
server/src/
  app.js
  server.js
  config/
  middleware/
  shared/
    errors/
    validation/
    authz/
    pagination/
    logging/
  modules/
    auth/
    users/
    institutions/
    colleges/
    programmes/
    disciplines/
    curricula/
    subjects/
    units/
    chapters/
    topics/
    topic-content/
    pyqs/
    progress/
    bookmarks/
    analytics/
    admin/
    audit/
    consent/
  integrations/
    storage/
    analytics-provider/
    email/
  jobs/                 # added when async workload needs it
  tests/
```

Every module should contain its routes, controller, service, model (if private to that module), validators, policies and tests. Cross-module access should happen through service functions, not by importing another module's controller.

### 10.3 Future distributed architecture

Do not deploy this on day one. This is the planned decomposition if usage, team size or deployment constraints justify it.

```mermaid
flowchart TB
    CLIENT[React Web / Mobile Web] --> EDGE[CDN + WAF + Load Balancer]
    EDGE --> GATE[API Gateway / BFF]
    GATE --> AUTH[Identity Service]
    GATE --> ACADEMIC[Academic Catalog Service]
    GATE --> CONTENT[Content Service]
    GATE --> LEARNING[Learning Progress Service]
    GATE --> ANALYTICS[Event Ingestion Service]
    GATE --> ADMIN[Admin Operations Service]
    CONTENT --> QUEUE[Message Queue]
    LEARNING --> QUEUE
    QUEUE --> WORKERS[Background Workers]
    WORKERS --> FILES[Object Storage]
    AUTH --> DB1[(Identity DB / Collection Boundary)]
    ACADEMIC --> DB2[(Academic Data)]
    CONTENT --> DB2
    LEARNING --> DB3[(Learning Data)]
    ANALYTICS --> EVENTSTORE[(Analytics Store / Vendor)]
    ADMIN --> DB4[(Audit / Admin Data)]
    GATE --> CACHE[(Redis Cache / Rate Limits)]
```

### 10.4 Future service extraction candidates

| Candidate service | Owns | Extract only when |
|---|---|---|
| Identity service | Authentication, sessions, user identity and roles | Identity needs independent security/release ownership or scale |
| Academic catalog service | Institutions, colleges, programmes, subjects, units, chapters, topics | Catalog traffic and academic workflows need independent scale/ownership |
| Content service | Theory versions, PYQs, mappings, reviews and publication | Content workflow becomes a distinct high-throughput domain |
| Learning service | Student progress, bookmarks, attempts, learning sessions | Student writes become a separate scaling bottleneck |
| Event ingestion service | Event validation, batching, routing and analytics export | Analytics event volume affects API response performance |
| File processing worker/service | PDF validation, image processing, scanning and conversion | File jobs consume significant CPU or require independent worker scaling |
| Notification service | Email and in-app notifications | Notification workload and retry policies justify isolation |

**Rule:** a module is not a microservice merely because it has a separate folder. A service is independently deployable, has clear ownership, contracts, observability and failure behavior. Avoid service extraction solely for fashionable architecture.

### 10.5 Async jobs

Initially, synchronous CRUD operations are enough for academic content. Add a background queue when imports, exports, file scanning, analytics forwarding or large processing jobs can block normal API requests.

Candidate queue: BullMQ on Redis. Jobs must be idempotent because queues may retry or redeliver work. Use retry with exponential backoff, dead-letter/failure inspection, concurrency controls and a job ID/deduplication strategy.

Initial job types:
- `syllabus.import.validate`;
- `pyq.bulk-import.validate`;
- `file.scan`;
- `file.metadata.extract`;
- `analytics.event.forward`;
- `student.export.generate`;
- `account.deletion.execute`;
- `daily.metrics.aggregate`.

Do not introduce Kafka for the pilot. BullMQ is sufficient for the first asynchronous workflows. Consider a durable event streaming platform only after measured throughput and multi-consumer needs exceed the simple queue model.

---

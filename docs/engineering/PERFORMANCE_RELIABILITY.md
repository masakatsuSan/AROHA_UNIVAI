## 16. Performance and load handling

### 16.1 Initial capacity assumptions

Do not claim a fixed user capacity before load testing. Use these as provisional engineering test targets for the first pilot, then revise using real measurements:

- 100 concurrent active sessions in the first controlled load test;
- stress test at 3× the pilot target;
- p95 API latency target: under 500ms for normal cached/read endpoints and under 800ms for normal writes, excluding external storage, email and AI provider latency;
- monthly availability objective for the pilot: 99.5%, subject to hosting and vendor capabilities;
- no lost accepted progress updates during normal network retry behavior;
- static content and images served through CDN/object storage, not the Node process.

These are proposed SLOs, not guaranteed capacity figures. Confirm with k6 load testing and production monitoring.

### 16.2 Stateless API

- Do not keep user session state only in Node process memory.
- Store session state in secure signed cookies / durable session records as appropriate.
- Make API instances stateless so they can scale horizontally behind a load balancer.
- Use request IDs for tracing.
- Use graceful shutdown to stop accepting traffic and finish in-flight operations.

### 16.3 MongoDB performance

- Create indexes from observed query patterns.
- Use `.lean()` for read-only Mongoose queries where appropriate.
- Select only required fields.
- Avoid unbounded `.populate()` chains and N+1 query patterns.
- Paginate event, PYQ and admin lists.
- Keep hot catalogue reads cacheable.
- Use a replica set through the managed MongoDB service.
- Consider read replicas only when profiling indicates a read bottleneck.
- Consider sharding only after measured dataset size / throughput requires it and shard-key design is reviewed.
- Never add indexes blindly; monitor write overhead and query plans.

### 16.4 Cache strategy

Use Redis only when repeated reads or distributed rate limiting justify it. Initial candidates:
- published subject catalogue;
- published unit/chapter/topic tree;
- published topic content version;
- read-only public metadata.

Cache rules:
- cache keys include academic offering / curriculum version where relevant;
- invalidate on content publish or archive;
- never mix one student's private progress with another student's cache key;
- avoid caching admin permission decisions for long periods;
- set TTLs and observe hit rate before expanding cache usage.

### 16.5 Queue and background work

Use a queue for slow, retryable or bursty jobs. Do not make an HTTP request wait for bulk imports, file scans or exports. BullMQ supports queued jobs, retries, deduplication, rate limiting and configurable worker concurrency; see <https://docs.bullmq.io/>.

### 16.6 File delivery

- Upload files directly from browser to S3-compatible object storage using short-lived signed upload URLs.
- Validate metadata and object ownership after upload completion.
- Use non-guessable object keys.
- Serve public verified materials through CDN only when redistribution is permitted.
- Serve private materials through short-lived signed download URLs.
- Enforce file size and allowed MIME types.

AWS S3 documentation explains that presigned URLs grant time-limited upload/download access without giving the browser AWS credentials: <https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html>.

### 16.7 Load test scenarios

1. 100 students opening subject pages concurrently.
2. 100 students opening the same published topic.
3. 50 students requesting the same unit PYQ list.
4. 25 operators saving draft content concurrently.
5. 20 students submitting PYQ attempts concurrently.
6. 100 event batches arriving in a short burst.
7. Object-storage upload traffic independent of API throughput.
8. Read traffic while the review queue is publishing content.
9. Database failover / connection interruption simulation in staging.
10. Slow client / mobile network behavior and retry safety.

---

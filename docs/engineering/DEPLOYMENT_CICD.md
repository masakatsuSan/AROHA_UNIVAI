## 19. Deployment environments and CI/CD

### 19.1 Environments

| Environment | Purpose | Data |
|---|---|---|
| Local | Development | Synthetic / seeded test data |
| Development | Shared feature integration | Synthetic data only |
| Staging | Release candidate and UAT | Synthetic or explicitly consented test data |
| Production | Real students | Protected personal and academic data |

Never copy production personal data to local development by default.

### 19.2 Deployment topology for MVP

- Frontend: static hosting with CDN.
- Backend: one or more stateless Node/Express instances.
- Database: managed MongoDB Atlas.
- Files: S3-compatible object storage.
- Analytics: PostHog cloud or approved deployment.
- Email: transactional email provider.
- Monitoring: error tracking and structured logs.

Choose actual vendors after comparing region/data location, pricing, limits, support, backups and privacy terms. This document intentionally does not lock a provider without that comparison.

### 19.3 CI workflow

On every pull request:
1. install locked dependencies;
2. lint and format check;
3. run unit tests;
4. run API integration tests;
5. build client and server;
6. run dependency / secret scan;
7. require review before merging to main.

On approved release:
1. deploy to staging;
2. run smoke tests;
3. execute database migration / seed steps safely;
4. manual production approval;
5. deploy production;
6. run post-deploy health checks;
7. monitor error and latency metrics;
8. roll back if release health criteria fail.

### 19.4 Environment variables

```env
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=

SESSION_SECRET=
COOKIE_NAME=aroha_session

EMAIL_PROVIDER_API_KEY=
EMAIL_FROM=

STORAGE_ENDPOINT=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=
STORAGE_REGION=

POSTHOG_KEY=
POSTHOG_HOST=

SENTRY_DSN=
LOG_LEVEL=debug
```

Use separate credentials per environment. Never commit `.env` files. Rotate credentials if they are exposed.

---

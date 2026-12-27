# AROHA Pilot Release Checklist

## Pre-Release (T-7 days)

### Code Quality
- [ ] All tests pass (501 server, 39 client)
- [ ] Lint clean (ESLint, no errors)
- [ ] Build succeeds (client + server)
- [ ] Security tests pass (8 auth regression tests)
- [ ] No console.log/debugger in production code
- [ ] No TODO/FIXME in production paths

### Database
- [ ] Migration scripts reviewed and tested
- [ ] Indexes created for new queries (topic.chapterId, PYQ compound, PYQTopicMapping._modelType)
- [ ] Backup verified within 24 hours
- [ ] Restore drill completed successfully

### Performance
- [ ] Load test baseline established (target: 100 RPS, P95 < 500ms)
- [ ] Cache hit rate > 80% for catalogue endpoints
- [ ] No N+1 queries in critical paths
- [ ] Memory usage stable under load (< 512MB)

### Security
- [ ] Security regression tests pass (8 auth tests)
- [ ] Rate limits configured and tested
- [ ] CSP headers present
- [ ] Cookie flags (HttpOnly, Secure, SameSite) verified
- [ ] No sensitive data in logs
- [ ] Audit logs immutable (append-only)

### Monitoring
- [ ] Health endpoints responding
- [ ] Error alerting configured (5xx > 1% = alert)
- [ ] Latency alerting (P95 > 1s = alert)
- [ ] Database connection pool monitoring
- [ ] Cache hit rate monitoring

## Release Day (T-0)

### Deployment
- [ ] Staging deployed and verified
- [ ] Database migrations applied (dry-run first)
- [ ] Canary deployment to 5% traffic
- [ ] Monitor for 30 minutes
- [ ] Full rollout to 100%
- [ ] DNS/certificates updated

### Smoke Tests (Post-Deploy)
- [ ] `/health` returns 200
- [ ] `/api/v1/health` returns 200
- [ ] Student login → subject list → topic read
- [ ] Operator login → topic edit → publish
- [ ] Admin audit log access
- [ ] Search returns results
- [ ] Bookmarks work
- [ ] Analytics events firing

### Monitoring (First Hour)
- [ ] Error rate < 0.1%
- [ ] P95 latency < 500ms
- [ ] Cache hit rate > 70%
- [ ] No 5xx errors
- [ ] Database connections < 80% pool

## Post-Release (T+1 day)

### Verification
- [ ] All user journeys working
- [ ] Analytics data flowing
- [ ] Backup completed successfully
- [ ] No regression in existing features

### Documentation
- [ ] Release notes published
- [ ] API docs updated
- [ ] Known issues documented
- [ ] Rollback procedure tested

## Rollback Criteria
Trigger rollback if ANY:
- Error rate > 1% for 5 minutes
- P95 latency > 2s for 5 minutes
- Core user journey broken
- Data integrity issue
- Security incident

## Sign-Off
- [ ] Tech Lead: _________________ Date: _______
- [ ] QA Lead: _________________ Date: _______
- [ ] Product Owner: _________________ Date: _______
- [ ] DBA: _________________ Date: _______

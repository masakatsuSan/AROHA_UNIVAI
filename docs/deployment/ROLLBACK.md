# AROHA Rollback Procedures

## Overview
This document describes the procedures for rolling back the AROHA application in case of deployment issues.

## Rollback Triggers
- Critical bugs affecting core user journeys
- Performance regression > 2x baseline
- Data corruption or integrity issues
- Security vulnerability in production
- Failed health checks for > 5 minutes

## Rollback Procedure

### 1. Immediate Response (0-5 minutes)
1. Acknowledge incident in monitoring system
2. Alert on-call team via Slack/PagerDuty
3. Check deployment dashboard for error rates
4. Confirm rollback decision with team lead

### 2. Application Rollback (5-15 minutes)
```bash
# Option A: Kubernetes rollback (preferred)
kubectl rollout undo deployment/aroha-api -n aroha-prod
kubectl rollout status deployment/aroha-api -n aroha-prod --timeout=5m

# Option B: Docker tag rollback
docker pull aroha/api:previous-stable-tag
kubectl set image deployment/aroha-api aroha-api=aroha/api:previous-stable-tag -n aroha-prod
kubectl rollout status deployment/aroha-api -n aroha-prod --timeout=5m
```

### 3. Database Rollback (if needed, 15-30 minutes)
**⚠️ Only if data corruption confirmed**

```bash
# Stop application
kubectl scale deployment aroha-api --replicas=0 -n aroha-prod

# Restore from latest good backup
./scripts/restore.sh aroha-YYYYMMDD-HHMMSS.archive

# Verify data integrity
node scripts/verify-data-integrity.js

# Restart application
kubectl scale deployment aroha-api --replicas=3 -n aroha-prod
```

### 4. Verification (5-10 minutes)
1. Run smoke tests: `npm run test:smoke`
2. Check health endpoints: `curl https://api.aroha.edu/health`
3. Verify critical user journeys:
   - Student login → subject selection → topic reading
   - Operator login → topic editing → publishing
   - Admin audit log access
4. Monitor error rates for 10 minutes

### 5. Communication
- Post incident summary in #incidents channel
- Update status page
- Schedule post-mortem within 48 hours

## Rollback Decision Matrix

| Severity | Action | Timeline |
|----------|--------|----------|
| P0 - Critical (data loss, security) | Full rollback + DB restore | Immediate |
| P1 - Major (core journey broken) | App rollback | < 15 min |
| P2 - Minor (degraded performance) | App rollback + monitor | < 30 min |
| P3 - Cosmetic | Hotfix or next release | Next deploy |

## Contacts
- On-call: #oncall-aroha
- Team lead: @tech-lead
- DB admin: @dba-aroha

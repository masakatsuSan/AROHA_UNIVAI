## 18. Testing strategy and definition of done

### 18.1 Test layers

- **Unit tests:** validators, permissions, progress state transitions, PYQ mapping resolver.
- **Integration tests:** route + service + test database behavior.
- **Contract tests:** response schemas and role restrictions.
- **End-to-end tests:** register → onboard → subject → topic → PYQ → progress.
- **Content tests:** parent-child integrity, duplicate mappings, version publication.
- **Security tests:** object-level access, operator scope boundaries, privilege escalation, rate limits.
- **Visual / responsive tests:** phone, tablet and desktop layouts.
- **Load tests:** key read/write paths and burst events.

### 18.2 Critical acceptance scenarios

1. EE operator cannot edit a CSE-only topic without an explicit assignment.
2. ECE operator cannot view Student 360.
3. Student A cannot read Student B's progress or attempts.
4. Student cannot read draft or rejected theory content.
5. A published topic version cannot be mutated in place.
6. A question mapped to two topics appears only once on the unit page.
7. Topic page returns only valid topic-level questions by default.
8. Unit page includes valid topic/chapter/unit mappings and deduplicates.
9. Changing a student branch changes applicable subject offerings safely.
10. A student can resume the last topic after logout and login.
11. A content publish action updates the public read path and creates a revision/audit record.
12. Search with no result records a safe no-result event without collecting private text.
13. Admin access to Student 360 creates an audit record.
14. Mobile theory reader does not overflow horizontally.
15. Formula and figure blocks render safely and accessibly.

### 18.3 Release checklist

- [ ] Academic data reviewed against official syllabus documents.
- [ ] No draft content exposed to students.
- [ ] All operator scopes tested.
- [ ] Super Admin privilege and audit paths tested.
- [ ] All public pages have loading, empty and error states.
- [ ] All core mobile flows tested on Android browser.
- [ ] Event taxonomy validated in staging.
- [ ] No sensitive fields sent to analytics.
- [ ] Database backup and restore verified.
- [ ] Error monitoring enabled.
- [ ] Rate limits and upload controls enabled.
- [ ] Privacy notice and terms published.
- [ ] Support/contact process available.
- [ ] Rollback plan documented.

---

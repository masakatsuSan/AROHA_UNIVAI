## 15. Security, privacy and trust

### 15.1 Security baseline

Use OWASP API Security Top 10 as a review checklist. The most relevant risks for AROHA include broken object-level authorization, broken authentication, property-level authorization errors, unrestricted resource consumption, function-level authorization and security misconfiguration. Reference: <https://devguide.owasp.org/en/07-training-education/07-api-top-ten/>.

Required controls:
- server-side object ownership and scope checks;
- role and permission middleware;
- schema validation on every write;
- strict CORS allowlist;
- Helmet security headers;
- rate limits per IP, account and sensitive route;
- parameterized / Mongoose query construction; never pass arbitrary client operators to MongoDB;
- prevent mass assignment by allowlisting writable fields;
- secure cookies and CSRF controls appropriate to the auth design;
- upload MIME / extension / size validation;
- malware scanning before public publication where feasible;
- signed URLs with short expiry for private files;
- secrets kept in environment/secret manager, not Git;
- database backups and restore drills;
- audit trail for privileged access;
- dependency scanning and regular patching.

### 15.2 Privacy-by-design rules

- Collect the minimum personal information needed to provide the service.
- Separate identity records from behavioural analytics identifiers.
- Provide an understandable privacy notice and purpose description.
- Keep optional analytics processing distinct from essential account and service processing where required.
- Do not record passwords, form secrets or unrestricted student text in analytics.
- Session replay is off by default for the MVP; if introduced later, mask sensitive fields and conduct a privacy review.
- Student-level admin lookup is restricted to Super Admin and logged.
- Operators do not see student behavioural histories by default.
- Define data retention and deletion workflows before public launch.
- Provide a contact point for privacy queries and correction / deletion requests.

### 15.3 India DPDP readiness

The official Digital Personal Data Protection Rules, 2025 were notified in the Gazette on 13 November 2025. The Gazette's commencement clause staggers the start of provisions; Rules 3 and 5–16, 22 and 23 are stated to commence eighteen months after publication, i.e. 13 May 2027. The official Gazette also sets out requirements including clear notice, reasonable security safeguards, access logging, backups and breach handling. See the official Gazette: <https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf>.

Engineering actions:
- implement purpose-specific data inventory;
- maintain notice / consent version records as applicable;
- create a data principal request workflow;
- create a breach response playbook;
- contractually review processors and vendors;
- document retention and erasure rules;
- ensure audit and security logs can be retained according to applicable law;
- assess under-18 users and parental consent obligations with qualified legal advice.

This specification is engineering guidance, not legal advice. Obtain a legal review before production launch and re-check official notifications for changes.

### 15.4 Content integrity and copyright

- Store exact source and licence/permission notes.
- Label official, verified-contributor and unverified material separately.
- A question solution is not verified merely because a student has uploaded it.
- A topic-to-PYQ mapping must have an operator/reviewer and timestamp when verified.
- Keep a report / takedown / correction workflow.
- Maintain content revision history and source provenance.

---

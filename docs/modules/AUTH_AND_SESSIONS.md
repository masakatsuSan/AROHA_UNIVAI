## 14. User and session handling

### 14.1 Authentication policy

- Passwords hashed using Argon2id or bcrypt with an appropriate work factor.
- Email verification before sensitive account actions.
- Short-lived access credential and rotating refresh session.
- Refresh credential stored in a `Secure`, `HttpOnly`, appropriately configured `SameSite` cookie.
- Never put long-lived tokens in localStorage.
- Revoke sessions after password reset, account suspension or suspicious activity.
- Keep a session/device list only if there is a support and security use case.
- Rate-limit login, registration, email resend and password-reset endpoints.

### 14.2 Session lifecycle

- `session_started` when a new authenticated app session begins.
- Renew session under a defined refresh policy.
- Treat tab visibility and inactivity as analytics behavior, not as authentication expiry.
- `session_ended` on explicit logout or estimated inactivity closure.
- Handle network interruption without losing saved progress.

### 14.3 Student lifecycle

Recommended lifecycle states:
- `registered`;
- `onboarded`;
- `activated`;
- `retained`;
- `dormant`;
- `reactivated`;
- `suspended`;
- `deletion_pending`.

Use explicit definitions and time windows in configuration. Do not use labels to shame or pressure students.

### 14.4 Account controls

Student settings should include:
- change email / verify new email;
- change password;
- view academic profile;
- request correction of academic profile;
- manage optional analytics settings where applicable;
- request account export / deletion;
- view privacy notice and contact channel.

---

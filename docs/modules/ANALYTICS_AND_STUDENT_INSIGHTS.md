## 13. Event taxonomy and product intelligence

### 13.1 Event naming standard

Use lowercase `snake_case` event names with verb/object consistency.

Core events:

| Event | Trigger |
|---|---|
| `user_registered` | Account successfully created |
| `email_verified` | Email verified |
| `onboarding_completed` | Academic profile saved and validated |
| `subject_opened` | Subject detail opened |
| `unit_opened` | Unit overview opened |
| `chapter_opened` | Chapter overview opened |
| `topic_opened` | Topic reader opened |
| `theory_section_viewed` | A theory block becomes visible beyond a minimum visibility threshold |
| `theory_section_completed` | Student explicitly completes section or a defined completion action succeeds |
| `topic_progress_updated` | Server accepts progress change |
| `pyq_list_opened` | Topic / unit PYQ list opened |
| `pyq_opened` | Individual PYQ opened |
| `pyq_attempt_started` | Student starts attempt |
| `pyq_attempt_submitted` | Server accepts attempt |
| `solution_opened` | Solution opened |
| `topic_bookmarked` | Bookmark added |
| `search_performed` | Search submitted |
| `search_no_results` | Search has no matching result |
| `content_feedback_submitted` | Student reports academic content |
| `content_request_submitted` | Student requests missing topic / question |
| `session_started` | App session starts under defined session logic |
| `session_ended` | App session ends or inactivity timeout occurs |

### 13.2 Common event properties

```json
{
  "event": "topic_opened",
  "distinct_id": "PSEUDONYMOUS_INTERNAL_ID",
  "timestamp": "2026-12-16T08:30:00.000Z",
  "properties": {
    "session_id": "SESSION_ID",
    "subject_id": "SUBJECT_ID",
    "subject_offering_id": "OFFERING_ID",
    "unit_id": "UNIT_ID",
    "chapter_id": "CHAPTER_ID",
    "topic_id": "TOPIC_ID",
    "entry_point": "unit_page",
    "device_category": "mobile",
    "app_version": "1.0.0"
  }
}
```

Do not include:
- raw email / full name;
- password, cookies, tokens or secrets;
- unrestricted text typed by the student;
- private message contents;
- full answer content unless there is a documented need and a privacy review.

### 13.3 Active time estimation

Do not equate page-open time with study time.

Track approximate active time using:
- page visibility state;
- user input / interaction timestamps;
- idle timeout (initially 60–90 seconds, configurable);
- foreground-only timer;
- event flush on route change and periodic safe intervals.

Example event:

```json
{
  "event": "topic_engagement_recorded",
  "properties": {
    "topic_id": "TOPIC_ID",
    "active_duration_ms": 185000,
    "theory_sections_viewed": 4,
    "theory_completion_percent": 75
  }
}
```

This is an estimate of engagement, not proof of reading or comprehension. Label it accordingly in the admin UI.

### 13.4 Interest profile model

Interest tags should be explainable signals, not opaque labels.

Possible signals:
- repeated topic opens;
- active time above a sensible threshold;
- theory section completion;
- PYQ attempts;
- bookmarks;
- repeated searches;
- explicit student feedback or self-declared preferences.

Example derived record:

```json
{
  "userId": "USER_ID",
  "entityType": "topic",
  "entityId": "TOPIC_ID",
  "signalCounts": {
    "opens": 6,
    "sectionCompletions": 3,
    "pyqAttempts": 2,
    "bookmarks": 1
  },
  "activeDurationMs30d": 620000,
  "lastEngagedAt": "2026-12-16T08:30:00Z",
  "confidence": "medium",
  "derivedAt": "2026-12-16T09:00:00Z"
}
```

Show why a tag exists. Example: “High activity: 8 topic visits, 14 active minutes and 3 PYQ attempts in the last 30 days.” Do not label a student as interested based on one accidental page open.

### 13.5 Super Admin analytics views

1. **Overview:** WAL, DAU, WAU, MAU, registrations, activation and retention.
2. **Learning funnel:** registration → onboarding → subject → topic → theory → PYQ → return.
3. **Subject / unit / topic analytics:** opens, active time, completions, PYQ conversion and feedback.
4. **Content gaps:** no-result searches, missing topics, topics without mapped PYQs and unresolved reports.
5. **Student 360:** academic profile, learning state and audited timeline.
6. **Operator analytics:** content submitted, approved, returned and average review time.
7. **Quality analytics:** correction reports, mapping disputes and stale syllabus versions.

### 13.6 Product decisions from data

| Signal | Possible interpretation | Product response |
|---|---|---|
| High topic opens, low PYQ opens | PYQ connection may be hard to find or theory may be enough for the student | Inspect topic layout and interview users |
| High search no-result rate | Content gap or search vocabulary mismatch | Improve indexing or request content from operator |
| Repeated exits on one topic | Possible explanation problem, interruption or poor navigation | Compare cohorts and inspect feedback before editing theory |
| High PYQ opens, low attempts | Attempt UI may be confusing or question display may be enough | Test attempt flow |
| High repeat visits | Topic may be difficult or useful for revision | Inspect attempts, feedback and learning outcomes |
| Low return after first session | Weak activation or limited ongoing value | Improve resume flow and academic coverage |

One event is a clue, not proof. Use cohort patterns, feedback and actual question outcomes before changing academic material.

---

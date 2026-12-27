## 6. Information architecture and frontend route map

### 6.1 Public routes

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/login` | Login |
| `/register` | Registration |
| `/verify-email` | Email verification |
| `/privacy` | Privacy notice |
| `/terms` | Terms |
| `/subjects` | Public subject directory, if enabled |
| `/subjects/:subjectSlug` | Public subject overview |

### 6.2 Student routes

| Route | Purpose |
|---|---|
| `/app` | Student home / resume learning |
| `/app/onboarding` | Academic profile setup |
| `/app/subjects` | Applicable subjects |
| `/app/subjects/:subjectSlug` | Subject overview |
| `/app/subjects/:subjectSlug/units/:unitSlug` | Unit overview |
| `/app/chapters/:chapterSlug` | Chapter overview |
| `/app/topics/:topicSlug` | Topic theory reader |
| `/app/topics/:topicSlug/pyqs` | PYQs mapped to this topic |
| `/app/units/:unitSlug/pyqs` | Unit-level PYQs |
| `/app/pyqs/:pyqId` | PYQ detail and solution |
| `/app/progress` | Personal progress |
| `/app/bookmarks` | Saved topics and questions |
| `/app/settings` | Account and academic profile |

Use stable IDs internally; use human-readable slugs and course codes in public URLs where possible. The backend must resolve the slug and still enforce academic applicability and access rules.

### 6.3 Operator routes

| Route | Purpose |
|---|---|
| `/ops` | Operator home |
| `/ops/subjects` | Assigned subject list |
| `/ops/subjects/:subjectId` | Subject workspace |
| `/ops/units/:unitId` | Unit management |
| `/ops/chapters/:chapterId` | Chapter management |
| `/ops/topics/:topicId/edit` | Topic metadata editor |
| `/ops/topics/:topicId/content` | Theory editor |
| `/ops/topics/:topicId/pyqs` | Topic PYQ mapping |
| `/ops/pyqs` | Question bank management |
| `/ops/review-queue` | Review status / submitted changes |
| `/ops/revisions` | Content history |
| `/ops/profile` | Operator profile |

### 6.4 Super Admin routes

| Route | Purpose |
|---|---|
| `/super-admin` | Command centre |
| `/super-admin/users` | User search and management |
| `/super-admin/users/:userId` | Student 360 |
| `/super-admin/activity` | Activity explorer |
| `/super-admin/analytics` | Product analytics |
| `/super-admin/analytics/funnels` | Learning funnels |
| `/super-admin/analytics/retention` | Cohort retention |
| `/super-admin/analytics/interest` | Academic interest signals |
| `/super-admin/content-gaps` | Missing content and search gaps |
| `/super-admin/subjects` | Global subject management |
| `/super-admin/operators` | Operator management |
| `/super-admin/review-queue` | Global content review |
| `/super-admin/audit-logs` | Admin audit history |
| `/super-admin/settings` | Global settings |

### 6.5 Navigation behavior

**Desktop student shell**
- Left sidebar: Home, Subjects, Progress, Bookmarks.
- Main area: current page.
- Optional right panel on topic page: topic outline and progress.
- Top bar: AROHA mark, academic context, search, profile.

**Mobile student shell**
- Compact top bar.
- Bottom navigation: Home, Subjects, Progress, Saved, Profile.
- Topic reader uses a scrollable single column.
- Topic section navigation may use a collapsible bottom sheet or compact sticky tabs.

**Operator shell**
- Left sidebar: Assigned subjects, Review queue, Revisions.
- Main area: academic tree and editor.
- Preview mode toggle.

**Super Admin shell**
- Separate shell and colour accent to signal privileged operations.
- Navigation: Overview, Users, Analytics, Academic CMS, Operators, Audit, Settings.
- Destructive actions require confirmation and produce audit records.

---

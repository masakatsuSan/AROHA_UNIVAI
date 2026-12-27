## 3. Users, roles and permissions

### 3.1 User types

| Role | Primary job | Typical access |
|---|---|---|
| Student | Learn a subject and practise mapped PYQs | Own profile, academic content, own progress, own attempts and bookmarks |
| EE Operator | Maintain assigned EE/common academic content | Assigned subject content and question mapping |
| ECE Operator | Maintain assigned ECE/common academic content | Assigned subject content and question mapping |
| CSE Operator | Maintain assigned CSE/common academic content | Assigned subject content and question mapping |
| Super Admin | Operate the entire platform | All academic/admin areas, operator management, product analytics and audited student support access |

Additional optional roles later: content reviewer, support agent, institutional moderator. Do not create these until there is a real operational need.

### 3.2 Permission matrix

| Capability | Student | Subject operator | Super Admin |
|---|---:|---:|---:|
| View published academic content | Yes | Yes | Yes |
| View unpublished content | No | Assigned scopes | All |
| Create / edit units, chapters, topics | No | Assigned scopes | All |
| Create / edit theory | No | Assigned scopes | All |
| Add / edit PYQs | No | Assigned scopes | All |
| Submit content for review | No | Yes | Yes |
| Review / approve content | No | Only if separately granted | Yes |
| Publish content | No | Only if explicitly granted | Yes |
| Archive content | No | Restricted | Yes |
| View own progress and attempts | Yes | No by default | Yes, under audited support access |
| View individual student timeline | No | No | Yes, audited |
| View aggregated product analytics | No | No by default | Yes |
| Manage operators / assignments | No | No | Yes |
| Change global settings | No | No | Yes |
| View global audit log | No | Own relevant actions only | Yes |

### 3.3 Authorization model

Use role + scope + permission checks.

- `role` identifies the broad account type: `student`, `operator`, `super_admin`.
- `adminAssignments` determines what academic content an operator can touch.
- `permissions` determines which operations are allowed within that scope.
- `scope` may be `global`, `discipline`, or explicit `subject` IDs.

Do not hardcode access checks such as `if (user.discipline === 'EE')` throughout the codebase. Centralize authorization in middleware and service policy functions.

### 3.4 Operator assignment policy

- EE Ops is initially assigned EE subjects and selected common subjects.
- ECE Ops is initially assigned ECE subjects and selected common subjects.
- CSE Ops is initially assigned CSE subjects and selected common subjects.
- A common subject may have one primary owner and one reviewer.
- Super Admin can create, change, suspend or revoke assignments.
- Every assignment change creates an admin audit record.

---

# Feature-to-document map

| Feature | Module contract | UI/app-block contract | Role file | Engineering docs to consult |
|---|---|---|---|---|
| Registration/login | `modules` → Auth and sessions | `app-blocks/PUBLIC_AUTH_APP_BLOCKS.md` | Student / Admin | API, security, deployment |
| Academic onboarding | Student application | Student app blocks | Student | Academic catalogue, DB, API |
| Subject/unit/chapter/topic browsing | Student application + academic catalogue | Student app blocks | Student | DB, API, frontend |
| Operator content creation | Operator CMS + hierarchy workflow | Operator app blocks | EE/ECE/CSE operator | DB, API, security, tests |
| Theory writing | Topic content editor | Operator + student app blocks | Operator / Student | DB, API, file storage, testing |
| PYQ entry | PYQ question bank | Operator app blocks | Operator | DB, API, provenance, tests |
| PYQ mapping | PYQ mapping engine | Operator + student app blocks | Operator / Student | DB, API, tests |
| Review/publish | Review publishing versioning | Operator + Super Admin blocks | Super Admin | API, DB, audit, security |
| Student progress | Progress/bookmarks/resume | Student app blocks | Student | DB, API, analytics |
| Global analytics | Analytics and insights | Super Admin blocks | Super Admin | Analytics events, privacy, performance |
| Student 360 | Super Admin console | Super Admin blocks | Super Admin | Audit, security, privacy |
| File upload/PDF staging | File uploads/storage | Operator app blocks | Operator | Security, storage, deployment |

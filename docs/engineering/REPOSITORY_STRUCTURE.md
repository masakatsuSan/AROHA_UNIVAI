## 20. Repository structure

```text
aroha/
├── client/
│   ├── public/
│   │   ├── assets/
│   │   └── illustrations/
│   └── src/
│       ├── app/
│       │   ├── router.jsx
│       │   ├── providers.jsx
│       │   └── queryClient.js
│       ├── components/
│       │   ├── ui/
│       │   ├── navigation/
│       │   ├── academic/
│       │   ├── content/
│       │   └── analytics/
│       ├── features/
│       │   ├── auth/
│       │   ├── onboarding/
│       │   ├── student-home/
│       │   ├── subjects/
│       │   ├── topic-reader/
│       │   ├── pyqs/
│       │   ├── progress/
│       │   ├── bookmarks/
│       │   ├── operator-cms/
│       │   └── super-admin/
│       ├── hooks/
│       ├── lib/
│       ├── styles/
│       └── main.jsx
│
├── server/
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── shared/
│       ├── modules/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── academic-catalog/
│       │   ├── curriculum/
│       │   ├── subjects/
│       │   ├── topic-content/
│       │   ├── pyqs/
│       │   ├── progress/
│       │   ├── analytics/
│       │   ├── admin/
│       │   ├── audit/
│       │   └── consent/
│       ├── integrations/
│       ├── jobs/
│       ├── app.js
│       └── server.js
│
├── scripts/
│   ├── import-colleges.js
│   ├── import-subjects.js
│   ├── import-syllabus.js
│   └── validate-academic-tree.js
│
├── docs/
│   ├── AROHA_ENGINEERING_MASTER_SPEC.md
│   ├── API_CONTRACTS.md
│   ├── DATA_DICTIONARY.md
│   ├── EVENT_TAXONOMY.md
│   ├── RUNBOOK.md
│   └── CONTENT_EDITORIAL_GUIDE.md
│
├── .github/workflows/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Use one Git repository initially. A monorepo tool is not required until shared packages or multiple deployables justify it.

---

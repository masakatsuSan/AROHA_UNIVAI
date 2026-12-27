# Super Admin app blocks — UI contract

| Block | Purpose / data | Interactions | Required states |
|---|---|---|---|
| AdminShell | Global navigation and admin identity | Navigate global areas | permission mismatch |
| GlobalKpiGrid | DAU/WAU/MAU, activation, topic→PYQ, pending review | Change date window / drill down | no data, stale data label |
| FunnelChart | Onboarding→subject→topic→PYQ stages | Select stage/cohort | insufficient sample |
| RetentionView | Cohort return behavior | Select cohort/window | not enough history |
| CoverageMatrix | Subject/unit/topic content completeness | Filter and open gap | no published data |
| ContentGapQueue | Missing theory/PYQ, reports and search gaps | Assign/review/resolve | empty queue |
| OperatorManager | Invites, role status and assignment scopes | Invite/change/revoke/suspend | invite error, conflict |
| ReviewDecisionPanel | Draft-vs-live version and provenance | Approve/request changes/reject/publish | stale review version |
| UserSearch | Search users with permitted fields | Open profile/support action | no result |
| Student360Header | Academic profile and lifecycle | Start audited support view | access denied/reason required |
| StudentActivityTimeline | Privacy-filtered events | Filter by date/entity/event | no events |
| AuditLogExplorer | Actor/action/target/time/reason | Search/export permitted logs | no results |
| DataRequestQueue | Export/deletion/privacy requests | Approve/process/record outcome | pending/error/complete |

Sensitive panels should not load student-specific details until permission and audit reason requirements have passed. Do not render privileged information and then hide it with CSS.

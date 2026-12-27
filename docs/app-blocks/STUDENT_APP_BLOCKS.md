# Student app blocks — UI contract

| Block | Purpose / data | Interactions | Required states |
|---|---|---|---|
| StudentHeader | Current academic context, profile, navigation | Open profile/settings, change context where allowed | loading profile, missing profile |
| ResumeCard | Last accessible topic and progress | Continue learning | no history, target unavailable |
| SubjectCard | Applicable offering, code, semester, coverage | Open subject | no published topics |
| UnitNavigator | Unit order and completion summary | Expand/open unit, open unit PYQs | loading, empty unit |
| ChapterTopicList | Ordered chapters/topics | Open topic deep link | no topics published |
| TopicOutline | Ordered theory sections | Jump to section | missing/invalid section anchor |
| TheoryBlockRenderer | Published structured content version | Read, copy permitted formula text if supported | unsupported block, render error |
| FormulaBlock | LaTeX, definitions and units | Accessible math reading | invalid formula fallback |
| WorkedExample | Problem/steps/answer | Expand steps if collapsible | incomplete example label |
| FigureBlock | Asset, caption, alt text | Open zoom view if enabled | missing asset |
| TopicPYQList | Published mapped questions | Open PYQ | no mapped question state |
| PYQCard | Year/marks/number/status | Open question | unknown metadata labels |
| SolutionPanel | Verified solution or status | Reveal solution where policy allows | no solution, unverified solution warning |
| ProgressControl | Current topic/section progress | Mark completion/continue | saving, saved, failed |
| BookmarkAction | User-owned bookmark | Add/remove | loading, failed |
| ReportContentDialog | Report category, target entity, description | Submit report | validation, submitted, failure |
| SearchPanel | Applicable search results | Search/filter/open result | no result, network failure |

## Page composition
`/app`: StudentHeader + ResumeCard + Subject grid + recent progress.
`/app/subjects/:subjectSlug`: PageHeader + UnitNavigator + coverage metadata.
`/app/topics/:topicSlug`: breadcrumbs + TopicHeader + TopicOutline + TheoryBlockRenderer + TopicPYQList + progress actions.
`/app/pyqs/:pyqId`: breadcrumbs + question content + metadata + solution status/panel.

On narrow screens, the outline becomes a collapsible drawer or in-page navigation; it must not permanently consume the reading width.

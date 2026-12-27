# Student role specification

## Mission
A student uses AROHA to study their own applicable engineering curriculum, understand one topic at a time, and immediately practise the questions mapped to that topic.

## Student capabilities
- Register, verify email, log in and manage own account.
- Complete and update academic profile within supported catalogue options.
- View only published academic content applicable to their academic profile.
- Navigate subject, unit, chapter and topic hierarchy.
- Read theory, definitions, equations, derivations, examples and revision blocks.
- Open topic-mapped PYQs and view solution/verification status.
- Save progress and resume the last academic location.
- Bookmark content and search/report content once those P1 capabilities are enabled.

## Student must never be able to
- Read draft, in-review, rejected or archived content through public APIs.
- Modify subject, unit, chapter, topic, PYQ or answer content.
- Access another student's progress, profile or attempts.
- Call operator or Super Admin APIs successfully.
- Change their role or trust a client-supplied role/permission value.

## Primary journey
1. Register and verify email.
2. Select college, programme, branch, batch/curriculum and semester.
3. Open `/app` and see the next useful action: continue last topic or choose a subject.
4. Select a subject, then unit, chapter and topic.
5. Read structured theory; section progress is saved only through meaningful interactions.
6. Open the PYQs mapped to that topic.
7. Attempt a question or inspect its verified solution where available.
8. Leave and return; resume the correct academic location.

## Student home requirements
- Clear resume-learning card when progress exists.
- Applicable subjects, not a global unfiltered subject catalogue.
- Visible recent activity and progress that is useful, not gamified noise.
- Clear empty state for a new student or a curriculum with no published content.
- Report-content pathway when a mapping, equation or explanation looks wrong.

## Student data access
A student can read/update their own profile and own progress/attempt records. Access to any other student's records is denied. Analytics may process pseudonymous events; do not include passwords, tokens, private typed content or unnecessary personal data.

## Acceptance tests
- A student in branch A cannot access a subject offering that is not applicable to their curriculum unless the offering is explicitly shared.
- A student cannot fetch a draft topic by guessing its ID.
- Progress survives logout/login and a second device.
- Topic page shows only active published PYQ mappings.
- Mobile layout supports the full topic-to-PYQ journey without horizontal overflow.

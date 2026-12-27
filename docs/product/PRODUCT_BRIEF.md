## 0. Executive decision record

### 0.1 Product definition

AROHA is a structured academic learning system. Its primary job is to take a student from a university subject to a specific concept, teach that concept through a consistent theory format, and connect that exact concept to relevant previous-year questions (PYQs).

The primary learning path is:

**Institution → Programme → Branch / Discipline → Academic batch → Semester → Subject → Unit → Chapter → Topic → Theory → Worked examples → Topic-mapped PYQs → Progress**

The topic is the smallest first-class learning destination. The student should not have to search a full question paper to find questions relevant to a topic.

### 0.2 Locked decisions

| Area | Decision |
|---|---|
| Pilot academic grouping | Common engineering subjects first |
| Institution scope | MAKAUT engineering ecosystem |
| Initial operator disciplines | EE, ECE and CSE |
| Product architecture | Simple MERN application with clear internal modules |
| Frontend | React + Vite |
| Backend | Node.js + Express |
| Database | MongoDB Atlas + Mongoose |
| Language | JavaScript; use JSDoc and runtime validation rather than forcing TypeScript into the first build |
| Academic content hierarchy | Subject → Unit → Chapter → Topic |
| Topic learning experience | Theory and relevant PYQs are the core; worked examples, formulae, derivations and revision sections support theory |
| Subject operations | Three scoped operators: EE Ops, ECE Ops, CSE Ops |
| Global control | One Super Admin with all product and academic administration permissions |
| Product analytics | Explicit event taxonomy; PostHog is the initial analytics candidate |
| Student data | First-party academic records in MongoDB; analytics events are pseudonymous and purpose-limited |
| Media | Object storage + CDN; do not store PDF binaries in MongoDB |
| YouTube | Not part of v1 |
| Recommendations feed | Not part of v1 |
| Social feed / shorts / marketplace | Not part of v1 |
| AI tutor | Not a dependency for the first usable academic release; it may be added after topic and PYQ quality is reliable |

### 0.3 Non-negotiable product principles

1. **Academic correctness before feature count.** A smaller verified curriculum is better than a large inaccurate catalogue.
2. **Topic-first navigation.** Every topic has a clear theory destination and an exact PYQ mapping.
3. **No content ambiguity.** Draft, reviewed, published, verified and archived are distinct states.
4. **No hidden academic changes.** Published content is versioned; old versions remain auditable.
5. **Measure useful learning, not vanity traffic.** A meaningful action is completing a topic section or attempting a mapped question—not merely opening a page.
6. **Role boundaries are enforced on the server.** Hiding a button in React is not authorization.
7. **Privacy is a product requirement.** Super Admin visibility is powerful but audited and purpose-limited.
8. **Start simple, preserve seams.** Build a modular monolith first. Extract services only when evidence justifies the operational cost.

### 0.4 What AROHA is not in v1

- Not a YouTube learning aggregator.
- Not a generic resource or link recommendation feed.
- Not a social-media product.
- Not a student ERP, attendance, fee or hostel-management system.
- Not a college LMS replacement.
- Not a generic AI chatbot that answers without a defined academic source.
- Not a marketplace for selling notes.

---

## 1. Product outcomes and success measures

### 1.1 North Star metric

**Weekly Active Learners (WAL):** unique students who complete at least one meaningful academic action in a rolling seven-day window.

A meaningful academic action is one of:
- a topic theory section marked complete after a qualifying interaction;
- a topic marked theory-complete;
- a PYQ attempt submitted;
- a revision test completed, if that feature is added later.

A page view alone does not qualify.

### 1.2 Supporting metrics

| Metric | Definition | Why it matters |
|---|---|---|
| Activation rate | New registered students who complete onboarding and open a topic within the activation window | Checks first-session value |
| D1 / D7 / D30 retention | Students returning on day 1 / within 7 days / within 30 days after activation | Checks continuing value |
| Topic-to-PYQ conversion | Topic viewers who open at least one mapped PYQ | Checks whether theory connects to exam preparation |
| PYQ attempt rate | PYQ viewers who submit an attempt | Measures active practice |
| Topic completion rate | Students who complete a topic divided by students who start it | Finds difficult or weak learning journeys |
| Search no-result rate | Searches with no useful result divided by total searches | Finds missing curriculum content |
| Content coverage | Applicable topics with published theory and at least one mapped PYQ | Measures academic completeness |
| Content correction rate | Published content items needing correction per review period | Monitors content quality |
| Active study time | Estimated foreground, non-idle interaction time | Approximate engagement; not proof of comprehension |
| Admin throughput | Topics / questions reviewed and published per operator | Monitors editorial operations |

### 1.3 Product hypotheses to validate

- H1: Students are more likely to study when content is arranged in their exact syllabus sequence.
- H2: Topic-specific PYQs reduce the friction between understanding theory and exam practice.
- H3: A consistent topic template reduces cognitive overhead and makes content quality more predictable.
- H4: Search failures and repeated topic exits can reveal where academic coverage or explanations need improvement.
- H5: Students return more often when they can resume the exact topic or question where they previously stopped.

Do not treat these hypotheses as facts until measured with student cohorts and interviews.

---

## 2. Reference-product analysis and design boundary

### 2.1 IITM Scholar Hub: what to learn from it

The public IITM Scholar Hub homepage uses a low-friction entry point, a clear hero, direct tool access, subject-level PYQ entry points, and simple resource navigation. Its public page also identifies that linked collections are maintained by contributors rather than being official IIT Madras question collections. Review the current public reference at: <https://iitm-scholar-hub.vercel.app/>.

AROHA should learn from these product principles:
- clear landing page with one obvious starting action;
- quick route into a student's current academic task;
- subject-oriented navigation;
- compact cards and clean hierarchy;
- visible ownership and provenance of contributed material;
- short navigation paths and shareable deep links.

### 2.2 What not to copy

Do not copy source code, logos, illustrations, exact page composition, proprietary assets, copywriting, colour system, screenshots or pixel-perfect styling from IITM Scholar Hub. Re-create the underlying interaction principles with AROHA's own component system, information architecture and visual identity.

### 2.3 Duolingo-inspired interaction quality

Use Duolingo as inspiration for warmth, feedback, approachable illustration and visual delight—not as a source for copying its mascot, characters, proprietary artwork, sounds or exact UI.

AROHA should feel like a serious academic product made less intimidating through thoughtful visual design:
- own 3D objects representing concepts (book, circuit, atom, waveform, gear, matrix, logic gate);
- gentle progress feedback and meaningful completion states;
- short, purposeful motion;
- clear hierarchy and generous spacing;
- no endless reward loops or manipulative streak pressure.

---

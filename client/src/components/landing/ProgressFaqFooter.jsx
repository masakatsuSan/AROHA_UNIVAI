import { useState } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { AtmosphericWaves, CompletionRing } from './LandingVisuals.jsx';
import { usePrefersReducedMotion } from './DemoCursor.jsx';

const SUBJECT_BARS = [
  { name: 'Control Systems', pct: 82 },
  { name: 'Power Electronics', pct: 67 },
  { name: 'Machine II', pct: 54 },
];

const ACTIVITY_ITEMS = [
  { text: 'Completed: Transfer Function', time: '2h ago', dot: 'bg-[#2563EB]' },
  { text: 'Practised: 2019 PYQ', time: '3h ago', dot: 'bg-[#93C5FD]' },
  { text: 'Bookmarked: Stability Analysis', time: '4h ago', dot: 'bg-[#475569]' },
];

const FAQ_ITEMS = [
  {
    q: 'What is AROHA?',
    a: 'AROHA is a structured engineering learning platform built around your exact university syllabus. Every subject is organized into units, chapters, and topics with concise theory, formulas, diagrams, and topic-linked previous-year questions.',
  },
  {
    q: 'Which universities are supported?',
    a: 'AROHA launches MAKAUT-first (Maulana Abul Kalam Azad University of Technology, West Bengal). Additional university syllabi are planned as structured offerings expand.',
  },
  {
    q: 'Which engineering branches are available?',
    a: 'Initial coverage prioritizes Electrical Engineering (EE), Electronics & Communication Engineering (ECE), and Computer Science & Engineering (CSE), including core subjects like Control Systems, Power Electronics, and Signals & Systems.',
  },
  {
    q: 'How are topics and PYQs organized?',
    a: 'Each PYQ is stored once with verified year, marks, and source references, then mapped directly to every topic it tests. When you open a topic, you only see relevant theory and deduplicated questions for that concept.',
  },
  {
    q: 'Can I track my learning progress?',
    a: 'Yes. Every completed topic, bookmarked question, and practised PYQ updates your unit-wise and subject-wise progress ring so you always know what is left before exams.',
  },
  {
    q: 'How does AROHA pricing work?',
    a: 'AROHA offers four simple one-time passes with zero auto-renewals: Subject Pass (₹149 for 1 subject), Exam Sprint (₹299 for 4-week prep), Semester Pass (₹699 for all 5 subjects plus the full Exam Sprint), and Full Year Pass (₹1,299 for 2 semesters). Every pass includes a 7-day money-back guarantee.',
  },
];

export function ProgressFaqFooter({
  progressActive = false,
  progressVisited = true,
  faqVisited = true,
  ctaVisited = true,
  onExploreClick,
  onJumpSection,
}) {
  const [openIndex, setOpenIndex] = useState(0);
  const reduced = usePrefersReducedMotion();
  const animateProgress = progressActive || reduced;

  const handleFooterJump = (sectionId) => (event) => {
    if (!onJumpSection) return;
    event.preventDefault();
    onJumpSection(sectionId);
  };

  return (
    <>
      {/* Section 9 — Track Your Progress (Left Copy + 4-Card Asymmetric Bento Grid) */}
      <section
        id="progress"
        data-landing-section="8"
        className="aroha-wave-band overflow-x-clip px-4 py-20 sm:px-6 sm:py-28 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center"
      >
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-[0.58fr_1fr] lg:gap-14">
          {/* Left Copy */}
          <div className={`aroha-reveal space-y-6 ${progressVisited ? 'is-active' : ''}`}>
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#2563EB]">
                TRACK YOUR PROGRESS
              </p>
              <h2 className="aroha-heading mt-3 text-3xl leading-[1.15] sm:text-4xl">
                Know exactly where you stand.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#475569]">
                Track your learning journey, completed topics and practice performance in one place.
              </p>
            </div>
            <Link
              to="/app/progress"
              className="focus-ring inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-6 py-3 text-sm font-medium text-white shadow-cta transition duration-200 hover:-translate-y-px hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <span>View Analytics</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Right 4-Card Asymmetric Bento Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            {/* 1. Top-left: Weekly Completion */}
            <div
              className={`aroha-reveal aroha-reveal-delay-1 aroha-card-sm flex flex-col justify-between rounded-2xl p-5 sm:col-span-5 ${
                progressVisited ? 'is-active' : ''
              }`}
            >
              <p className="text-sm font-semibold text-[#0A1628]">Weekly Completion</p>
              <div className="my-4">
                <CompletionRing percent={68} isActive={animateProgress} />
              </div>
              <div className="grid grid-cols-2 divide-x divide-[#EBF2FF] border-t border-[#EBF2FF] pt-3 text-center">
                <div>
                  <p className="text-base font-semibold tabular-nums text-[#0A1628]">48</p>
                  <p className="text-[11px] text-[#475569]">Completed</p>
                </div>
                <div>
                  <p className="text-base font-semibold tabular-nums text-[#0A1628]">37</p>
                  <p className="text-[11px] text-[#475569]">Pending</p>
                </div>
              </div>
            </div>

            {/* 2. Top-right (wide): Subject-wise Progress */}
            <div
              className={`aroha-reveal aroha-reveal-delay-2 aroha-card-sm flex flex-col justify-between rounded-2xl p-5 sm:col-span-7 ${
                progressVisited ? 'is-active' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#0A1628]">Subject-wise Progress</p>
                <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB] whitespace-nowrap shrink-0">
                  In Progress
                </span>
              </div>

              <div className="mt-5 space-y-4">
                {SUBJECT_BARS.map((subj, idx) => (
                  <div key={subj.name}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-[#0A1628]">{subj.name}</span>
                      <span className="font-semibold tabular-nums text-[#2563EB]">{subj.pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EBF2FF]">
                      <div
                        className="h-full origin-left rounded-full bg-[#2563EB]"
                        style={{
                          transform: `scaleX(${animateProgress ? subj.pct / 100 : 0})`,
                          transition: reduced
                            ? 'none'
                            : `transform 950ms cubic-bezier(0.22, 1, 0.36, 1) ${140 + idx * 120}ms`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Bottom-left (wide): Recent Activity */}
            <div
              className={`aroha-reveal aroha-reveal-delay-3 aroha-card-sm rounded-2xl p-5 sm:col-span-7 ${
                progressVisited ? 'is-active' : ''
              }`}
            >
              <p className="text-sm font-semibold text-[#0A1628]">Recent Activity</p>
              <ul className="mt-4 space-y-3.5">
                {ACTIVITY_ITEMS.map((item) => (
                  <li key={item.text} className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.dot}`} aria-hidden="true" />
                      <span className="truncate font-medium text-[#0A1628]">{item.text}</span>
                    </div>
                    <span className="tabular-nums text-[#475569] whitespace-nowrap shrink-0">
                      {item.time}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 4. Bottom-right: Solid Royal Blue Goal Card */}
            <div
              className={`aroha-reveal aroha-reveal-delay-4 flex flex-col justify-between rounded-[22px] bg-[#2563EB] p-5 text-white shadow-[0_20px_48px_-16px_rgba(37,99,235,0.38)] sm:col-span-5 ${
                progressVisited ? 'is-active' : ''
              }`}
            >
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DBEAFE]">
                  GOAL
                </p>
                <p className="mt-2 font-display text-xl font-semibold leading-snug tracking-tight text-white">
                  On track for 70% this week
                </p>
              </div>
              <Link
                to="/app/progress"
                className="focus-ring mt-5 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#2563EB] shadow-control transition duration-200 hover:-translate-y-px hover:bg-[#EBF2FF] whitespace-nowrap shrink-0"
              >
                <span>Continue</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 10 — FAQ (Tonal Cards + Sculptural Question Mark) */}
      <section
        id="faq"
        data-landing-section="9"
        className="relative overflow-x-clip bg-gradient-to-b from-[#F6F9FF] via-[#EFF4FF]/80 to-[#F6F9FF] px-4 py-20 sm:px-6 sm:py-24 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-[#EBF2FF] opacity-70 blur-3xl"
        />

        <div className="relative mx-auto w-full max-w-6xl">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.78fr_1.22fr] lg:gap-14">
            {/* Left Column — Heading + Soft Ice-Blue Sculptural Question Mark */}
            <div className={`aroha-reveal ${faqVisited ? 'is-active' : ''}`}>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#2563EB]">
                FREQUENTLY ASKED QUESTIONS
              </p>
              <h2 className="aroha-heading mt-3 text-4xl leading-[1.06] sm:text-5xl lg:text-[3.25rem]">
                Questions?
                <br />
                Fair enough.
              </h2>
              <p className="mt-4 max-w-xs text-base leading-relaxed text-[#475569]">
                Find quick answers to common questions about AROHA.
              </p>

              {/* Soft translucent cool-blue 3D-style question mark visual */}
              <div
                aria-hidden="true"
                className="relative mt-8 hidden h-48 w-44 items-center justify-center sm:flex lg:ml-6"
              >
                <div className="absolute bottom-3 left-1/2 h-6 w-28 -translate-x-1/2 rounded-full bg-[#2563EB]/15 blur-lg" />
                <svg
                  viewBox="0 0 180 200"
                  className="relative h-44 w-40 drop-shadow-[0_18px_28px_rgba(37,99,235,0.18)]"
                  fill="none"
                >
                  <defs>
                    <linearGradient id="faqQBody" x1="25" y1="15" x2="145" y2="175" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#EBF2FF" />
                      <stop offset="48%" stopColor="#BFDBFE" />
                      <stop offset="100%" stopColor="#7BA8FA" />
                    </linearGradient>
                    <linearGradient id="faqQHighlight" x1="50" y1="20" x2="115" y2="120" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
                      <stop offset="100%" stopColor="#DBEAFE" stopOpacity="0" />
                    </linearGradient>
                    <radialGradient id="faqDot" cx="38%" cy="32%" r="65%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="52%" stopColor="#C7DDFF" />
                      <stop offset="100%" stopColor="#7BA8FA" />
                    </radialGradient>
                  </defs>
                  {/* Soft sculpted stem/hook */}
                  <path
                    d="M52 62C52 38 71 24 94 24C118 24 135 39 135 61C135 83 119 92 103 102C94 108 91 115 91 128"
                    stroke="url(#faqQBody)"
                    strokeWidth="26"
                    strokeLinecap="round"
                  />
                  {/* Gloss specular rim */}
                  <path
                    d="M54 58C55 39 73 27 94 27C112 27 126 37 130 53"
                    stroke="url(#faqQHighlight)"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  {/* Sculpted sphere dot */}
                  <circle cx="91" cy="166" r="15.5" fill="url(#faqDot)" />
                </svg>
              </div>
            </div>

            {/* Right Column — Soft Rounded Tonal Accordion Cards */}
            <div className={`aroha-reveal aroha-reveal-delay-1 space-y-3 ${faqVisited ? 'is-active' : ''}`}>
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div
                    key={item.q}
                    className={`rounded-2xl transition-all duration-200 ${
                      isOpen
                        ? 'bg-[#EBF2FF]/85 shadow-[0_14px_34px_-16px_rgba(37,99,235,0.2)] ring-1 ring-[#2563EB]/20'
                        : 'bg-white/95 shadow-[0_8px_24px_-14px_rgba(37,99,235,0.1)] ring-1 ring-[#E2ECFF]/75 hover:bg-white hover:shadow-[0_14px_32px_-16px_rgba(37,99,235,0.14)]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                      className="focus-ring flex w-full items-center justify-between gap-4 rounded-2xl px-6 py-4 text-left"
                    >
                      <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#0A1628] sm:text-base">
                        {item.q}
                      </span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#2563EB]">
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        )}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 pr-12">
                        <p className="text-sm leading-relaxed text-[#475569]">
                          {item.a}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Full-Width Tonal CTA Strip */}
          <div
            className={`aroha-reveal aroha-reveal-delay-2 mt-12 flex flex-col items-start justify-between gap-5 rounded-[24px] bg-gradient-to-r from-[#EBF2FF] via-[#F2F6FF] to-[#EBF2FF] px-7 py-6 shadow-[0_16px_40px_-20px_rgba(37,99,235,0.16)] ring-1 ring-[#E2ECFF]/80 sm:flex-row sm:items-center sm:px-9 ${
              faqVisited ? 'is-active' : ''
            }`}
          >
            <div>
              <p className="text-base font-semibold text-[#0A1628]">
                Still have questions?
              </p>
              <p className="mt-0.5 text-sm text-[#475569]">
                Reach out to us or start exploring right away.
              </p>
            </div>
            <Link
              to="/app"
              className="focus-ring inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-6 py-3 text-sm font-medium text-white shadow-cta transition duration-200 hover:-translate-y-px hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <span>Explore AROHA</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Section 11 — Closing CTA & Minimal Footer */}
      <section
        id="start"
        data-landing-section="10"
        className="relative flex flex-col justify-between overflow-x-clip bg-gradient-to-b from-[#F6F9FF] via-[#F2F6FF] to-[#EBF2FF] px-4 pt-24 sm:px-6 sm:pt-32 lg:min-h-[100svh]"
      >
        <AtmosphericWaves position="bottom" />

        <div className={`aroha-reveal relative mx-auto my-auto max-w-3xl pb-20 text-center sm:pb-24 ${ctaVisited ? 'is-active' : ''}`}>
          <p className="text-xs font-semibold tracking-[0.14em] text-[#2563EB]">
            READY TO START?
          </p>
          <h2 className="aroha-heading mt-4 text-4xl leading-[1.08] sm:text-5xl lg:text-[3.25rem]">
            Make your next study session count.
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-base text-[#475569] sm:text-lg">
            Less wandering. More understanding. One topic at a time.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-4">
            <Link
              to="/app"
              className="focus-ring inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-8 py-3.5 text-sm font-medium text-white shadow-cta transition duration-200 hover:-translate-y-px hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <span>Start learning with AROHA</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#how-it-works"
              onClick={(e) => {
                if (onExploreClick) {
                  e.preventDefault();
                  onExploreClick();
                }
              }}
              className="focus-ring text-sm font-medium text-[#0A1628] transition hover:text-[#2563EB]"
            >
              Explore how it works
            </a>
          </div>
        </div>

        <footer className="relative border-t border-[#E2ECFF]">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 py-8 text-xs text-[#475569] sm:flex-row">
            <Link to="/" className="text-base font-semibold tracking-tight text-[#0A1628]">
              AROHA
            </Link>
            <div className="flex flex-col items-center gap-2 sm:items-end">
              <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-2">
                <a href="#how-it-works" onClick={handleFooterJump('how-it-works')} className="hover:text-[#2563EB]">How it works</a>
                <span aria-hidden="true">·</span>
                <a href="#explore" onClick={handleFooterJump('explore')} className="hover:text-[#2563EB]">Explore</a>
                <span aria-hidden="true">·</span>
                <a href="#pricing" onClick={handleFooterJump('pricing')} className="hover:text-[#2563EB]">Pricing</a>
                <span aria-hidden="true">·</span>
                <a href="#faq" onClick={handleFooterJump('faq')} className="hover:text-[#2563EB]">FAQ</a>
                <span aria-hidden="true">·</span>
                <Link to="/app/settings" className="hover:text-[#2563EB]">Contact</Link>
              </nav>
              <p>© 2026 AROHA. All rights reserved.</p>
            </div>
          </div>
        </footer>
      </section>
    </>
  );
}

ProgressFaqFooter.propTypes = {
  progressActive: PropTypes.bool,
  progressVisited: PropTypes.bool,
  faqActive: PropTypes.bool,
  faqVisited: PropTypes.bool,
  ctaActive: PropTypes.bool,
  ctaVisited: PropTypes.bool,
  onExploreClick: PropTypes.func,
  onJumpSection: PropTypes.func,
};

import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  FileText,
  Layers,
  LayoutDashboard,
  Maximize2,
  Pause,
  Play,
  Target,
  Volume2,
} from 'lucide-react';
import { AtmosphericWaves, ResponseCurvePlot } from './LandingVisuals.jsx';
import { DemoCursor, useDemoSequence } from './DemoCursor.jsx';

const HERO_TABS = ['Concepts', 'Problems', 'PYQs'];

const HERO_TAB_CONTENT = {
  Concepts: {
    heading: 'Linear Time-Invariant (LTI) Systems',
    body: 'An LTI system obeys both superposition and time-invariance. Its output for any arbitrary input signal is completely determined by convolving the input with the system impulse response.',
    takeaway: 'Key Takeaways: Superposition · Time-invariance · Convolution integral',
  },
  Problems: {
    heading: 'Worked Impulse-Response Problem',
    body: 'Given an RC network with impulse response h(t) = e^(−t) u(t) and unit step input x(t) = u(t), evaluate the integral from τ = 0 to t to obtain the transient response y(t) = 1 − e^(−t).',
    takeaway: 'Key Takeaways: Set limits 0 to t · Check initial value y(0) = 0',
  },
  PYQs: {
    heading: 'Mapped University Question · 2023',
    body: 'State the conditions for linearity and causality of a continuous-time system and compute the convolution of x(t) = u(t) with h(t) = e^(−2t) u(t).',
    takeaway: 'Key Takeaways: 5 marks · Appeared in 4 recent MAKAUT papers',
  },
};

const SIDEBAR_ITEMS = [
  { label: 'Overview', icon: LayoutDashboard, active: false },
  { label: 'Topics', icon: BookOpen, active: false },
  { label: 'Practice', icon: Target, active: true },
  { label: 'Progress', icon: BarChart3, active: false },
];

export function HeroAndProblem({
  heroActive = true,
  heroVisited = true,
  problemActive = false,
  problemVisited = true,
  onExploreClick,
}) {
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const heroCardRef = useRef(null);
  const heroTabRefs = useRef([]);

  const { clicking: heroClicking, reduced } = useDemoSequence({
    active: heroActive && autoPlay,
    stepCount: HERO_TABS.length,
    intervalMs: 2800,
    startDelayMs: 900,
    onStep: (idx) => setActiveTabIndex(idx),
  });

  const activeTab = HERO_TABS[activeTabIndex];
  const content = HERO_TAB_CONTENT[activeTab];

  const handleManualTab = (idx) => {
    setAutoPlay(false);
    setActiveTabIndex(idx);
  };

  const targetTabRef = { current: heroTabRefs.current[activeTabIndex] || null };

  return (
    <>
      {/* Section 1 — Hero */}
      <section
        id="hero"
        data-landing-section="0"
        className="aroha-atmosphere relative overflow-x-clip px-4 pb-16 pt-28 sm:px-6 sm:pb-24 sm:pt-32 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center lg:py-20"
      >
        <AtmosphericWaves position="top" />

        <div className={`aroha-reveal relative mx-auto max-w-4xl text-center ${heroVisited ? 'is-active' : ''}`}>
          <h1 className="aroha-heading mx-auto max-w-3xl text-4xl leading-[1.1] sm:text-5xl lg:text-[3.5rem]">
            Fuck the uni syllabus and your 2× YouTube binges.
          </h1>
          <p className="mx-auto mt-6 max-w-xl font-sans text-lg text-[#475569] sm:text-xl">
            Learn what actually matters. One topic at a time.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-6">
            <Link
              to="/app"
              className="focus-ring inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-7 py-3.5 text-sm font-medium text-white shadow-cta transition duration-200 hover:-translate-y-px hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <span>Explore AROHA</span>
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
              className="focus-ring group inline-flex items-center gap-1.5 text-sm font-medium text-[#0A1628] transition duration-200 hover:text-[#2563EB] whitespace-nowrap shrink-0"
            >
              <span>See how it works</span>
              <ArrowUpRight className="h-4 w-4 text-[#2563EB] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Wide Uncropped App Walkthrough Window */}
        <div
          className={`aroha-reveal aroha-reveal-delay-1 relative mx-auto mt-12 w-full max-w-5xl sm:mt-14 ${
            heroVisited ? 'is-active' : ''
          }`}
        >
          <div
            ref={heroCardRef}
            className="relative overflow-hidden rounded-[28px] bg-white shadow-elevated ring-1 ring-[#E2ECFF]/65"
          >
            <DemoCursor
              containerRef={heroCardRef}
              targetRef={targetTabRef}
              visible={heroActive && autoPlay && !reduced}
              clicking={heroClicking}
            />

            <div className="grid grid-cols-1 md:grid-cols-[204px_1fr]">
              {/* Slim Left Sidebar */}
              <aside className="hidden flex-col bg-[#F4F7FF] p-4 md:flex">
                <div className="mb-6 px-2.5 text-sm font-semibold tracking-tight text-[#0A1628]">
                  AROHA
                </div>
                <nav aria-label="Walkthrough sidebar" className="space-y-1">
                  {SIDEBAR_ITEMS.map(({ label, icon: Icon, active }) => (
                    <div
                      key={label}
                      className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-white text-[#2563EB] shadow-control'
                          : 'text-[#475569]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="whitespace-nowrap">{label}</span>
                    </div>
                  ))}
                </nav>
                <div className="mt-auto rounded-xl bg-white p-3.5 shadow-control">
                  <p className="text-[11px] font-medium text-[#0A1628]">Semester 4 · MAKAUT</p>
                  <p className="mt-0.5 text-[10px] text-[#475569] tabular-nums">68% syllabus complete</p>
                </div>
              </aside>

              {/* Main Content Area */}
              <div className="p-5 sm:p-7">
                <p className="text-[11px] font-medium text-[#475569]">
                  Mechanical &amp; Electrical Engineering · Engineering Mathematics · Signal Systems
                </p>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-semibold tracking-tight text-[#0A1628] sm:text-2xl">
                    Topic 1 — Fundamentals of Systems
                  </h2>
                  <span className="text-xs font-medium text-[#475569] tabular-nums">
                    15 min read
                  </span>
                </div>

                {/* Interactive Tabs */}
                <div className="relative mt-5 inline-flex items-center gap-1 rounded-xl bg-[#F2F6FF] p-1">
                  {HERO_TABS.map((tab, idx) => (
                    <button
                      key={tab}
                      ref={(el) => {
                        heroTabRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => handleManualTab(idx)}
                      className={`focus-ring relative z-10 rounded-lg px-4 py-1.5 text-xs font-medium transition-all duration-200 whitespace-nowrap shrink-0 ${
                        activeTabIndex === idx
                          ? 'bg-white text-[#2563EB] shadow-control'
                          : 'text-[#475569] hover:text-[#0A1628]'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div className="mt-6 grid grid-cols-1 items-center gap-5 lg:grid-cols-[1.15fr_1fr]">
                  <div className="space-y-4">
                    <div key={activeTab} className="transition-opacity duration-300">
                      <h3 className="text-sm font-semibold text-[#0A1628]">{content.heading}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                        {content.body}
                      </p>
                    </div>

                    {/* Clean Equation Box */}
                    <div className="rounded-xl bg-[#EBF2FF]/70 px-4 py-3.5 text-center">
                      <span className="font-serif text-base text-[#0A1628] sm:text-lg">
                        <span className="italic">y(t)</span> = ∫{' '}
                        <span className="italic">x(τ) h(t − τ) dτ</span>
                      </span>
                    </div>
                  </div>

                  <ResponseCurvePlot isActive={heroActive || heroVisited} />
                </div>

                {/* Bottom Key Takeaways Bar */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#EBF2FF] pt-4">
                  <p className="text-xs font-medium text-[#475569]">
                    {content.takeaway}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleManualTab((activeTabIndex + 1) % HERO_TABS.length)}
                    className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-medium text-white shadow-cta transition duration-200 hover:-translate-y-px hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                  >
                    <span>Next Topic</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2 — The Problem */}
      <section
        id="problem"
        data-landing-section="1"
        className="bg-gradient-to-b from-[#F6F9FF] via-[#F2F6FF]/85 to-[#F6F9FF] px-4 py-20 sm:px-6 sm:py-28 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center"
      >
        <div className="mx-auto w-full max-w-5xl">
          <div className={`aroha-reveal mx-auto max-w-2xl text-center ${problemVisited ? 'is-active' : ''}`}>
            <p className="text-xs font-semibold tracking-[0.14em] text-[#2563EB]">
              THE PROBLEM
            </p>
            <h2 className="aroha-heading mt-3 text-3xl leading-[1.12] sm:text-4xl lg:text-[2.85rem]">
              Scattered resources. Incomplete learning.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-[#475569] sm:text-[17px]">
              From endless 2× lectures to messy notes, studying today feels more confusing than ever.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 items-stretch gap-7 md:grid-cols-2">
            {/* Left Card — Unstructured Video Content (Layered Collage) */}
            <div
              className={`aroha-reveal aroha-reveal-delay-1 flex flex-col justify-between rounded-[28px] bg-white p-7 shadow-[0_24px_60px_-24px_rgba(37,99,235,0.12),0_4px_16px_-6px_rgba(37,99,235,0.05)] ring-1 ring-[#E2ECFF]/70 sm:p-9 ${
                problemVisited ? 'is-active' : ''
              }`}
            >
              <div className="relative mx-auto flex h-[230px] w-full max-w-[390px] items-center justify-center sm:h-[248px]">
                {/* Faded stacked document sheet behind */}
                <div
                  aria-hidden="true"
                  className="absolute bottom-3 left-14 h-36 w-28 -rotate-6 rounded-2xl bg-[#F2F6FF] ring-1 ring-[#E2ECFF]/80"
                >
                  <div className="space-y-2 p-3.5 pt-5">
                    <div className="h-1.5 w-14 rounded-full bg-[#DBEAFE]" />
                    <div className="h-1.5 w-20 rounded-full bg-[#E2ECFF]" />
                    <div className="h-1.5 w-16 rounded-full bg-[#E2ECFF]" />
                    <div className="h-1.5 w-12 rounded-full bg-[#EBF2FF]" />
                  </div>
                </div>

                {/* Right video player thumbnail window */}
                <div
                  className={`absolute right-0 top-12 w-[54%] overflow-hidden rounded-2xl bg-white p-1.5 shadow-[0_18px_40px_-16px_rgba(10,22,40,0.16)] ring-1 ring-[#E2ECFF]/80 transition-transform duration-500 ${
                    problemActive ? 'aroha-float-late rotate-[2.5deg]' : 'rotate-[2.5deg]'
                  }`}
                >
                  <div className="relative flex h-28 flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br from-[#1E3A5F] via-[#0F2442] to-[#0A1628] p-3">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-[radial-gradient(circle_at_70%_25%,rgba(147,197,253,0.22),transparent_60%)]"
                    />
                    <div className="relative flex flex-1 items-center justify-center">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white ring-1 ring-white/30 backdrop-blur-sm">
                        <Play className="ml-0.5 h-4 w-4 fill-white" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/20">
                      <div className="h-full w-2/5 rounded-full bg-[#2563EB]" />
                    </div>
                  </div>
                </div>

                {/* Primary floating lecture card */}
                <div
                  className={`relative z-10 -ml-10 -mt-12 w-[66%] rounded-2xl bg-white p-4 shadow-[0_20px_48px_-16px_rgba(37,99,235,0.16),0_4px_12px_-4px_rgba(10,22,40,0.06)] ring-1 ring-[#E2ECFF]/80 ${
                    problemActive ? 'aroha-float-slow' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-7 shrink-0 items-center justify-center rounded-md bg-[#2563EB] text-white">
                      <Play className="ml-0.5 h-3 w-3 fill-white" aria-hidden="true" />
                    </span>
                    <span className="text-lg font-bold tracking-tight tabular-nums text-[#0A1628]">
                      2.5h
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-medium text-[#475569]">
                    Control Systems Lecture
                  </p>

                  {/* Animated playback bar */}
                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EBF2FF]">
                      <div
                        className={`aroha-problem-bar h-full w-full rounded-full bg-[#2563EB] ${
                          problemActive ? 'is-active' : ''
                        }`}
                      />
                    </div>
                  </div>

                  {/* Mini player controls */}
                  <div className="mt-2.5 flex items-center justify-between text-[#475569]">
                    <div className="flex items-center gap-2">
                      <Pause className="h-3 w-3 fill-current" aria-hidden="true" />
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    </div>
                    <div className="flex items-center gap-2">
                      <Volume2 className="h-3 w-3" aria-hidden="true" />
                      <Maximize2 className="h-3 w-3" aria-hidden="true" />
                    </div>
                  </div>
                </div>

                {/* Tilted floating Notes (3).txt chip */}
                <div
                  className={`absolute bottom-5 left-2 z-20 inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-medium text-[#0A1628] shadow-[0_14px_30px_-10px_rgba(37,99,235,0.16)] ring-1 ring-[#E2ECFF]/80 ${
                    problemActive ? 'aroha-float-mid -rotate-3' : '-rotate-3'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>Notes (3).txt</span>
                </div>
              </div>

              <h3 className="mt-5 text-center text-lg font-semibold tracking-[-0.01em] text-[#0A1628]">
                Unstructured Video Content
              </h3>
            </div>

            {/* Right Card — Documents & Textbooks (Layered Collage) */}
            <div
              className={`aroha-reveal aroha-reveal-delay-2 flex flex-col justify-between rounded-[28px] bg-white p-7 shadow-[0_24px_60px_-24px_rgba(37,99,235,0.12),0_4px_16px_-6px_rgba(37,99,235,0.05)] ring-1 ring-[#E2ECFF]/70 sm:p-9 ${
                problemVisited ? 'is-active' : ''
              }`}
            >
              <div className="relative mx-auto flex h-[230px] w-full max-w-[390px] items-center justify-center sm:h-[248px]">
                {/* Faded stacked document sheets behind */}
                <div
                  aria-hidden="true"
                  className="absolute left-12 top-11 h-40 w-32 -rotate-6 rounded-2xl bg-[#F2F6FF] ring-1 ring-[#E2ECFF]/80"
                >
                  <div className="space-y-2 p-4 pt-6">
                    <div className="h-1.5 w-16 rounded-full bg-[#DBEAFE]" />
                    <div className="h-1.5 w-20 rounded-full bg-[#E2ECFF]" />
                    <div className="h-1.5 w-14 rounded-full bg-[#E2ECFF]" />
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className="absolute right-8 top-8 h-36 w-28 rotate-6 rounded-2xl bg-[#F4F7FF] ring-1 ring-[#E2ECFF]/80"
                >
                  <div className="space-y-2 p-3.5 pt-5">
                    <div className="h-1.5 w-14 rounded-full bg-[#DBEAFE]" />
                    <div className="h-1.5 w-16 rounded-full bg-[#E2ECFF]" />
                    <div className="h-1.5 w-12 rounded-full bg-[#E2ECFF]" />
                  </div>
                </div>

                {/* Tilted floating PDF Card */}
                <div
                  className={`absolute left-3 top-6 z-10 flex items-center gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-[0_18px_40px_-14px_rgba(37,99,235,0.16)] ring-1 ring-[#E2ECFF]/80 ${
                    problemActive ? 'aroha-float-slow -rotate-3' : '-rotate-3'
                  }`}
                >
                  <span className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-[10px] font-bold tracking-wide text-white shadow-[0_6px_14px_-4px_rgba(37,99,235,0.42)]">
                    PDF
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#0A1628]">PYQ_2019.pdf</p>
                    <p className="text-[11px] tabular-nums text-[#475569]">2.4 MB</p>
                  </div>
                </div>

                {/* 3 Cascading Floating Textbook Strips */}
                <div className="relative z-20 ml-auto mt-16 w-[66%] space-y-2.5 sm:w-[62%]">
                  {['Control Systems', 'Power Electronics', 'Electrical Machines'].map((book, idx) => (
                    <div
                      key={book}
                      className={`flex items-center gap-2.5 rounded-xl bg-white px-4 py-2.5 shadow-[0_12px_28px_-12px_rgba(37,99,235,0.14)] ring-1 ring-[#E2ECFF]/80 transition-all duration-500 ${
                        problemActive && idx === 1
                          ? '-translate-x-1.5 bg-[#F8FAFF]'
                          : idx === 2
                            ? 'translate-x-1'
                            : ''
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" aria-hidden="true" />
                      <span className="truncate text-xs font-medium text-[#0A1628] sm:text-[13px]">
                        {book}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <h3 className="mt-5 text-center text-lg font-semibold tracking-[-0.01em] text-[#0A1628]">
                Documents &amp; Textbooks
              </h3>
            </div>
          </div>

          <p
            className={`aroha-reveal aroha-reveal-delay-3 mt-10 text-center text-sm font-medium text-[#475569] ${
              problemVisited ? 'is-active' : ''
            }`}
          >
            Multiple platforms. No clear structure. And still, you&rsquo;re not sure what to focus on.
          </p>
        </div>
      </section>
    </>
  );
}

HeroAndProblem.propTypes = {
  heroActive: PropTypes.bool,
  heroVisited: PropTypes.bool,
  problemActive: PropTypes.bool,
  problemVisited: PropTypes.bool,
  onExploreClick: PropTypes.func,
};

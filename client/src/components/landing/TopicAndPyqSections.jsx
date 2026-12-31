import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import {
  ArrowRight,
  BarChart3,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Eye,
  FileQuestion,
  FileText,
  Home,
  Layers,
  Target,
} from 'lucide-react';
import { TransferBlockDiagram } from './LandingVisuals.jsx';
import { DemoCursor, useDemoSequence } from './DemoCursor.jsx';

const TOPIC_TABS = ['Theory', 'Diagrams', 'PYQs'];

const PYQ_OPTIONS = [
  { key: 'A', label: '0' },
  { key: 'B', label: '1/K' },
  { key: 'C', label: '1' },
  { key: 'D', label: 'K' },
];

const FILTER_LABELS = {
  years: ['All Years', '2023', '2022', '2021'],
  marks: ['All Marks', '2 Marks', '5 Marks', '10 Marks'],
  difficulty: ['All Difficulty', 'Easy', 'Medium'],
};

export function TopicAndPyqSections({
  topicActive = false,
  topicVisited = true,
  pyqActive = false,
  pyqVisited = true,
}) {
  // Section 6 — Topic-Wise Learning demo state
  const [topicStep, setTopicStep] = useState(0); // 0:Theory, 1:Diagrams, 2:PYQs, 3:Save Note
  const [topicAuto, setTopicAuto] = useState(true);
  const [topicTab, setTopicTab] = useState('Theory');
  const [noteSaved, setNoteSaved] = useState(false);
  const topicCardRef = useRef(null);
  const topicTabRefs = useRef([]);
  const saveNoteRef = useRef(null);

  // Section 7 — Previous-Year Questions demo state
  const [pyqStep, setPyqStep] = useState(0); // 0:Year pill, 1:Option A, 2:Show Solution, 3:Bookmark
  const [pyqAuto, setPyqAuto] = useState(true);
  const [selectedOption, setSelectedOption] = useState(null);
  const [showSolution, setShowSolution] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [yearIdx, setYearIdx] = useState(0);
  const [marksIdx, setMarksIdx] = useState(0);
  const [diffIdx, setDiffIdx] = useState(0);
  const pyqCardRef = useRef(null);
  const yearFilterRef = useRef(null);
  const optionARef = useRef(null);
  const showSolutionRef = useRef(null);
  const bookmarkRef = useRef(null);

  const { clicking: topicClicking, reduced } = useDemoSequence({
    active: topicActive && topicAuto,
    stepCount: 4,
    intervalMs: 2400,
    startDelayMs: 800,
    onStep: (idx) => {
      setTopicStep(idx);
      if (idx === 0) {
        setTopicTab('Theory');
        setNoteSaved(false);
      } else if (idx === 1) {
        setTopicTab('Diagrams');
      } else if (idx === 2) {
        setTopicTab('PYQs');
      } else if (idx === 3) {
        setNoteSaved(true);
      }
    },
  });

  const { clicking: pyqClicking } = useDemoSequence({
    active: pyqActive && pyqAuto,
    stepCount: 4,
    intervalMs: 2500,
    startDelayMs: 800,
    onStep: (idx) => {
      setPyqStep(idx);
      if (idx === 0) {
        setYearIdx((y) => (y === 1 ? 0 : 1));
        setSelectedOption(null);
        setShowSolution(false);
        setBookmarked(false);
      } else if (idx === 1) {
        setSelectedOption('A');
      } else if (idx === 2) {
        setShowSolution(true);
      } else if (idx === 3) {
        setBookmarked(true);
      }
    },
  });

  const topicTargetRef =
    topicStep === 3
      ? saveNoteRef
      : { current: topicTabRefs.current[Math.min(2, topicStep)] || null };

  const pyqTargetRef =
    pyqStep === 0
      ? yearFilterRef
      : pyqStep === 1
        ? optionARef
        : pyqStep === 2
          ? showSolutionRef
          : bookmarkRef;

  return (
    <>
      {/* Section 6 — Topic-Wise Learning (Copy LEFT · UI Card RIGHT) */}
      <section
        id="topic-learning"
        data-landing-section="5"
        className="aroha-wave-band overflow-x-clip px-4 py-20 sm:px-6 sm:py-28 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center"
      >
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_1.54fr] lg:gap-14">
          {/* Left Copy */}
          <div className={`aroha-reveal space-y-6 ${topicVisited ? 'is-active' : ''}`}>
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#2563EB]">
                TOPIC-WISE LEARNING
              </p>
              <h2 className="aroha-heading mt-3 text-3xl leading-[1.15] sm:text-4xl">
                Deepen your understanding.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#475569]">
                Structured theory, concise explanations and relevant PYQs — all in one place.
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  icon: FileText,
                  title: 'Clear Theory',
                  desc: 'Definitions, formulas, and key points without filler paragraphs.',
                },
                {
                  icon: Eye,
                  title: 'Visual Concepts',
                  desc: 'Clean block diagrams and curves aligned to each derivation.',
                },
                {
                  icon: FileQuestion,
                  title: 'Topic-Specific PYQs',
                  desc: 'Only questions tied directly to the topic you are reading.',
                },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#2563EB]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#0A1628]">{title}</p>
                    <p className="text-sm text-[#475569]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right UI Card */}
          <div
            ref={topicCardRef}
            className={`aroha-reveal aroha-reveal-delay-1 relative overflow-hidden rounded-[26px] bg-white shadow-glass ${
              topicVisited ? 'is-active' : ''
            }`}
          >
            <DemoCursor
              containerRef={topicCardRef}
              targetRef={topicTargetRef}
              visible={topicActive && topicAuto && !reduced}
              clicking={topicClicking}
            />

            <div className="grid grid-cols-1 sm:grid-cols-[152px_1fr]">
              <aside className="hidden flex-col bg-[#F4F7FF] p-4 sm:flex">
                <div className="mb-5 px-2 text-xs font-semibold tracking-tight text-[#0A1628]">
                  AROHA
                </div>
                <div className="space-y-1 text-xs font-medium">
                  {[
                    { label: 'Overview', icon: Home, active: false },
                    { label: 'Topics', icon: BookOpen, active: true },
                    { label: 'PYQs', icon: FileQuestion, active: false },
                    { label: 'Progress', icon: BarChart3, active: false },
                  ].map(({ label, icon: Icon, active }) => (
                    <div
                      key={label}
                      className={`flex items-center gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                        active
                          ? 'bg-white text-[#2563EB] shadow-control'
                          : 'text-[#475569]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="whitespace-nowrap">{label}</span>
                    </div>
                  ))}
                </div>
              </aside>

              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium text-[#475569]">
                      Control Systems · Unit 1
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-[#0A1628]">
                      Transfer Function
                    </h3>
                  </div>
                  <button
                    ref={saveNoteRef}
                    type="button"
                    onClick={() => {
                      setTopicAuto(false);
                      setNoteSaved((s) => !s);
                    }}
                    className={`focus-ring inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 whitespace-nowrap shrink-0 ${
                      noteSaved
                        ? 'bg-[#EBF2FF] text-[#2563EB] shadow-control'
                        : 'bg-[#F4F7FF] text-[#475569] hover:bg-[#EBF2FF]/75 hover:text-[#0A1628]'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${noteSaved ? 'fill-[#2563EB]' : ''}`} aria-hidden="true" />
                    <span>{noteSaved ? 'Saved' : 'Save Note'}</span>
                  </button>
                </div>

                {/* Tabs */}
                <div className="mt-4 inline-flex items-center gap-1 rounded-xl bg-[#F2F6FF] p-1">
                  {TOPIC_TABS.map((tab, idx) => (
                    <button
                      key={tab}
                      ref={(el) => {
                        topicTabRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => {
                        setTopicAuto(false);
                        setTopicTab(tab);
                      }}
                      className={`focus-ring rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all duration-200 whitespace-nowrap shrink-0 ${
                        topicTab === tab
                          ? 'bg-white text-[#2563EB] shadow-control'
                          : 'text-[#475569] hover:text-[#0A1628]'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#475569]">
                  {topicTab === 'Theory' &&
                    'The transfer function of an LTI system is the ratio of the Laplace transform of the output to the Laplace transform of the input, assuming all initial conditions are zero.'}
                  {topicTab === 'Diagrams' &&
                    'Series blocks multiply directly while parallel branches sum. Reduce inner feedback loops before computing overall gain.'}
                  {topicTab === 'PYQs' &&
                    'MAKAUT frequently asks for the closed-loop transfer function using block diagram reduction alongside Mason’s gain formula.'}
                </p>

                {/* Formula Box */}
                <div className="mt-4 rounded-xl bg-[#EBF2FF]/75 px-4 py-3 text-center">
                  <span className="font-serif text-base font-semibold italic text-[#0A1628]">
                    G(s) = C(s) / R(s)
                  </span>
                </div>

                {/* Block Diagram */}
                <div className="mt-3">
                  <TransferBlockDiagram />
                </div>

                {/* Key Points */}
                <div className="mt-4">
                  <p className="text-xs font-semibold text-[#0A1628]">Key Points</p>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#475569]">
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
                      <span>Defined strictly under zero initial conditions</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
                      <span>Independent of input magnitude or waveform</span>
                    </li>
                  </ul>
                </div>

                {/* Quick Recall Strip */}
                <div className="mt-4 rounded-xl bg-[#EBF2FF] px-3.5 py-2.5 text-xs text-[#0A1628]">
                  <span className="font-semibold text-[#2563EB]">Quick Recall:</span>{' '}
                  Poles determine system stability; zeros shape transient response.
                </div>

                {/* Footer Buttons */}
                <div className="mt-5 flex items-center justify-between border-t border-[#EBF2FF] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setTopicAuto(false);
                      setTopicTab((prev) => {
                        const idx = TOPIC_TABS.indexOf(prev);
                        return TOPIC_TABS[(idx + TOPIC_TABS.length - 1) % TOPIC_TABS.length];
                      });
                    }}
                    className="focus-ring rounded-full bg-[#F4F7FF] px-4 py-1.5 text-xs font-medium text-[#475569] transition hover:bg-[#EBF2FF] hover:text-[#0A1628] whitespace-nowrap shrink-0"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTopicAuto(false);
                      setTopicTab((prev) => {
                        const idx = TOPIC_TABS.indexOf(prev);
                        return TOPIC_TABS[(idx + 1) % TOPIC_TABS.length];
                      });
                    }}
                    className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-1.5 text-xs font-medium text-white shadow-cta transition duration-200 hover:-translate-y-px hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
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

      {/* Section 7 — Previous-Year Questions (UI Card LEFT · Copy RIGHT) */}
      <section
        id="pyqs"
        data-landing-section="6"
        className="bg-[#F6F9FF] px-4 py-20 sm:px-6 sm:py-28 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center"
      >
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-[1.54fr_1fr] lg:gap-14">
          {/* Left UI Card */}
          <div
            ref={pyqCardRef}
            className={`aroha-reveal relative overflow-hidden rounded-[26px] bg-white shadow-glass ring-1 ring-[#E2ECFF]/65 ${
              pyqVisited ? 'is-active' : ''
            }`}
          >
            <DemoCursor
              containerRef={pyqCardRef}
              targetRef={pyqTargetRef}
              visible={pyqActive && pyqAuto && !reduced}
              clicking={pyqClicking}
            />

            <div className="grid grid-cols-1 sm:grid-cols-[152px_1fr]">
              <aside className="hidden flex-col bg-[#F4F7FF] p-4 sm:flex">
                <div className="mb-5 px-2 text-xs font-semibold tracking-tight text-[#0A1628]">
                  AROHA
                </div>
                <div className="space-y-1 text-xs font-medium">
                  {[
                    { label: 'Overview', icon: Home, active: false },
                    { label: 'Topics', icon: BookOpen, active: false },
                    { label: 'PYQs', icon: FileQuestion, active: true },
                    { label: 'Progress', icon: BarChart3, active: false },
                  ].map(({ label, icon: Icon, active }) => (
                    <div
                      key={label}
                      className={`flex items-center gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                        active
                          ? 'bg-white text-[#2563EB] shadow-control'
                          : 'text-[#475569]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="whitespace-nowrap">{label}</span>
                    </div>
                  ))}
                </div>
              </aside>

              <div className="p-5 sm:p-7">
                <p className="text-[11px] font-medium text-[#475569]">
                  PYQs · Control Systems · Unit 1
                </p>

                {/* Filter Pills */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    ref={yearFilterRef}
                    type="button"
                    onClick={() => {
                      setPyqAuto(false);
                      setYearIdx((i) => (i + 1) % FILTER_LABELS.years.length);
                    }}
                    className={`focus-ring rounded-full px-3.5 py-1.5 text-xs font-medium transition whitespace-nowrap shrink-0 ${
                      yearIdx > 0
                        ? 'bg-[#EBF2FF] text-[#2563EB] shadow-control'
                        : 'bg-[#F2F6FF] text-[#0A1628] hover:bg-[#EBF2FF] hover:text-[#2563EB]'
                    }`}
                  >
                    {FILTER_LABELS.years[yearIdx]}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPyqAuto(false);
                      setMarksIdx((i) => (i + 1) % FILTER_LABELS.marks.length);
                    }}
                    className="focus-ring rounded-full bg-[#F2F6FF] px-3.5 py-1.5 text-xs font-medium text-[#0A1628] transition hover:bg-[#EBF2FF] hover:text-[#2563EB] whitespace-nowrap shrink-0"
                  >
                    {FILTER_LABELS.marks[marksIdx]}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPyqAuto(false);
                      setDiffIdx((i) => (i + 1) % FILTER_LABELS.difficulty.length);
                    }}
                    className="focus-ring rounded-full bg-[#F2F6FF] px-3.5 py-1.5 text-xs font-medium text-[#0A1628] transition hover:bg-[#EBF2FF] hover:text-[#2563EB] whitespace-nowrap shrink-0"
                  >
                    {FILTER_LABELS.difficulty[diffIdx]}
                  </button>
                </div>

                {/* Question Card */}
                <div className="mt-5 rounded-2xl bg-[#F8FAFF] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB] tabular-nums">
                      MAKAUT · 2023
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#475569] shadow-control">
                      Medium
                    </span>
                  </div>

                  <p className="mt-3 text-sm font-medium leading-relaxed text-[#0A1628]">
                    For a unity feedback system with open-loop transfer function
                  </p>
                  <div className="my-3 flex items-center justify-center rounded-xl bg-white py-2.5 font-serif text-base text-[#0A1628] shadow-control">
                    <span className="italic mr-2">G(s) =</span>
                    <span className="inline-flex flex-col items-center leading-tight">
                      <span className="border-b border-[#0A1628] px-2 pb-0.5 italic">K</span>
                      <span className="pt-0.5 italic">s(s + 1)</span>
                    </span>
                  </div>
                  <p className="text-sm text-[#475569]">
                    Find the steady state error for a unit step input.
                  </p>

                  {/* Interactive Options */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {PYQ_OPTIONS.map((opt) => {
                      const isChosen = selectedOption === opt.key;
                      const isCorrect = showSolution && opt.key === 'A';
                      return (
                        <button
                          key={opt.key}
                          ref={opt.key === 'A' ? optionARef : undefined}
                          type="button"
                          onClick={() => {
                            setPyqAuto(false);
                            setSelectedOption(opt.key);
                          }}
                          className={`focus-ring flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm transition-all duration-200 ${
                            isCorrect
                              ? 'bg-[#EBF2FF] font-semibold text-[#0A1628] shadow-control ring-1 ring-[#2563EB]/25'
                              : isChosen
                                ? 'bg-[#EBF2FF] font-medium text-[#2563EB] shadow-control ring-1 ring-[#2563EB]/20'
                                : 'bg-white text-[#0A1628] shadow-control hover:bg-[#EBF2FF]/60'
                          }`}
                        >
                          <span className="tabular-nums">
                            {opt.key}. {opt.label}
                          </span>
                          {isCorrect && (
                            <CheckCircle2 className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {showSolution && (
                    <div className="mt-4 rounded-xl bg-[#EBF2FF]/80 p-3.5 text-xs leading-relaxed text-[#0A1628] transition-all duration-300">
                      <p className="font-semibold text-[#2563EB]">Step-by-step Solution</p>
                      <p className="mt-1 text-[#475569]">
                        Because <span className="font-serif italic text-[#0A1628]">G(s)</span> has one pole at the origin (Type 1 system), the position error constant is{' '}
                        <span className="font-serif italic text-[#0A1628]">Kₚ = lim G(s) = ∞</span>. Therefore{' '}
                        <span className="font-serif italic text-[#0A1628]">eₛₛ = 1 / (1 + Kₚ) = 0</span> (Option A).
                      </p>
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2">
                    <button
                      ref={bookmarkRef}
                      type="button"
                      onClick={() => {
                        setPyqAuto(false);
                        setBookmarked((b) => !b);
                      }}
                      className={`focus-ring inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 whitespace-nowrap shrink-0 ${
                        bookmarked
                          ? 'bg-[#EBF2FF] text-[#2563EB] shadow-control'
                          : 'bg-white text-[#475569] shadow-control hover:text-[#0A1628]'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-[#2563EB]' : ''}`} aria-hidden="true" />
                      <span>{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                    </button>

                    <button
                      ref={showSolutionRef}
                      type="button"
                      onClick={() => {
                        setPyqAuto(false);
                        setShowSolution((s) => !s);
                      }}
                      className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-1.5 text-xs font-medium text-white shadow-cta transition duration-200 hover:-translate-y-px hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                    >
                      <span>{showSolution ? 'Hide Solution' : 'Show Solution'}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Copy */}
          <div className={`aroha-reveal aroha-reveal-delay-1 space-y-6 ${pyqVisited ? 'is-active' : ''}`}>
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#2563EB]">
                PREVIOUS-YEAR QUESTIONS
              </p>
              <h2 className="aroha-heading mt-3 text-3xl leading-[1.15] sm:text-4xl">
                Practice what your university actually asks.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#475569]">
                Relevant PYQs. Topic-linked. With step-by-step solutions.
              </p>
            </div>

            <div className="space-y-3.5">
              {[
                { icon: Target, title: 'MAKAUT Specific', desc: 'Verified year, marks, and paper metadata.' },
                { icon: Layers, title: 'Topic Mapped', desc: 'Stored once and linked to exact syllabus topics.' },
                { icon: CheckCircle2, title: 'Track Practice', desc: 'Bookmark tough questions for revision.' },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EBF2FF] text-[#2563EB]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#0A1628]">{title}</p>
                    <p className="text-sm text-[#475569]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <Link
              to="/app/pyqs"
              className="focus-ring inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-6 py-3 text-sm font-medium text-white shadow-cta transition duration-200 hover:-translate-y-px hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <span>Explore PYQs</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

TopicAndPyqSections.propTypes = {
  topicActive: PropTypes.bool,
  topicVisited: PropTypes.bool,
  pyqActive: PropTypes.bool,
  pyqVisited: PropTypes.bool,
};

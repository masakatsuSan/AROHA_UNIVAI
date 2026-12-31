import { useState, useRef } from 'react';
import PropTypes from 'prop-types';
import {
  BarChart3,
  BookOpen,
  Check,
  Code2,
  Cpu,
  FileQuestion,
  Home,
  Users,
  Zap,
} from 'lucide-react';
import { DampedCurvePlot } from './LandingVisuals.jsx';
import { DemoCursor, useDemoSequence } from './DemoCursor.jsx';

const SOLUTION_TABS = ['Theory', 'PYQs', 'Practice'];

const SOLUTION_TAB_NOTES = {
  Theory: 'A linear time-invariant system is BIBO stable if and only if every bounded input produces a bounded output, requiring all closed-loop poles to lie strictly in the left half of the s-plane.',
  PYQs: 'MAKAUT 2022 · 10 Marks: Construct the Routh array for s⁴ + 2s³ + 3s² + 4s + 5 = 0 and determine the number of roots in the right-half s-plane.',
  Practice: 'Check the first column sign changes of the Routh table for stability boundary K values before moving to root locus sketching.',
};

const BRANCHES = [
  {
    id: 'ee',
    name: 'Electrical Engineering',
    short: 'EE',
    icon: Zap,
    subjects: 'Control Systems · Power Electronics · Electrical Machines',
  },
  {
    id: 'ece',
    name: 'Electronics & Comm.',
    short: 'ECE',
    icon: Cpu,
    subjects: 'Signals & Systems · Digital Electronics · Analog Circuits',
  },
  {
    id: 'cse',
    name: 'Computer Science',
    short: 'CSE',
    icon: Code2,
    subjects: 'Data Structures · Algorithms · Operating Systems',
  },
];

const SYLLABUS_FEATURES = [
  'University-Aligned Syllabus',
  'Branch-Specific Content',
  'Semester-Wise Structure',
  'Track Your Progress',
];

export function SolutionAndSyllabus({
  solutionActive = false,
  solutionVisited = true,
  exploreActive = false,
  exploreVisited = true,
}) {
  const [solutionTabIdx, setSolutionTabIdx] = useState(0);
  const [solutionAuto, setSolutionAuto] = useState(true);
  const solutionCardRef = useRef(null);
  const solutionTabRefs = useRef([]);

  const [selectedUni, setSelectedUni] = useState('makaut');
  const [selectedBranchIdx, setSelectedBranchIdx] = useState(0);
  const [exploreAuto, setExploreAuto] = useState(true);
  const exploreCardRef = useRef(null);
  const branchRefs = useRef([]);

  const { clicking: solutionClicking, reduced } = useDemoSequence({
    active: solutionActive && solutionAuto,
    stepCount: SOLUTION_TABS.length,
    intervalMs: 2700,
    startDelayMs: 750,
    onStep: (idx) => setSolutionTabIdx(idx),
  });

  const { clicking: exploreClicking } = useDemoSequence({
    active: exploreActive && exploreAuto && selectedUni === 'makaut',
    stepCount: BRANCHES.length,
    intervalMs: 2400,
    startDelayMs: 850,
    onStep: (idx) => setSelectedBranchIdx(idx),
  });

  const solutionTab = SOLUTION_TABS[solutionTabIdx];
  const activeBranchObj = BRANCHES[selectedBranchIdx] || BRANCHES[0];

  const solutionTargetRef = { current: solutionTabRefs.current[solutionTabIdx] || null };
  const branchTargetRef = { current: branchRefs.current[selectedBranchIdx] || null };

  const handleSolutionTab = (idx) => {
    setSolutionAuto(false);
    setSolutionTabIdx(idx);
  };

  const handleSelectUni = (uni) => {
    setExploreAuto(false);
    setSelectedUni(uni);
  };

  const handleSelectBranch = (idx) => {
    setExploreAuto(false);
    setSelectedBranchIdx(idx);
  };

  return (
    <>
      {/* Section 4 — The Solution (UI Card LEFT · Copy RIGHT) */}
      <section
        id="how-it-works"
        data-landing-section="3"
        className="aroha-wave-band overflow-x-clip px-4 py-20 sm:px-6 sm:py-28 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center"
      >
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-[1.54fr_1fr] lg:gap-14">
          {/* Left UI Card */}
          <div
            ref={solutionCardRef}
            className={`aroha-reveal relative overflow-hidden rounded-[26px] bg-white shadow-glass ${
              solutionVisited ? 'is-active' : ''
            }`}
          >
            <DemoCursor
              containerRef={solutionCardRef}
              targetRef={solutionTargetRef}
              visible={solutionActive && solutionAuto && !reduced}
              clicking={solutionClicking}
            />

            <div className="grid grid-cols-1 sm:grid-cols-[164px_1fr]">
              <aside className="hidden flex-col bg-[#F4F7FF] p-4 sm:flex">
                <div className="mb-5 px-2 text-xs font-semibold tracking-tight text-[#0A1628]">
                  AROHA
                </div>
                <div className="space-y-1 text-xs font-medium">
                  {[
                    { label: 'Home', icon: Home, active: false },
                    { label: 'Syllabus', icon: BookOpen, active: true },
                    { label: 'PYQs', icon: FileQuestion, active: false },
                    { label: 'Community', icon: Users, active: false },
                    { label: 'Analytics', icon: BarChart3, active: false },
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
                  Engineering · Control Systems · Unit 1
                </p>
                <h3 className="mt-1.5 font-display text-xl font-semibold tracking-tight text-[#0A1628]">
                  System Stability — Unit 1
                </h3>

                <div className="mt-4 inline-flex items-center gap-1 rounded-xl bg-[#F2F6FF] p-1">
                  {SOLUTION_TABS.map((tab, idx) => (
                    <button
                      key={tab}
                      ref={(el) => {
                        solutionTabRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => handleSolutionTab(idx)}
                      className={`focus-ring rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all duration-200 whitespace-nowrap shrink-0 ${
                        solutionTabIdx === idx
                          ? 'bg-white text-[#2563EB] shadow-control'
                          : 'text-[#475569] hover:text-[#0A1628]'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#475569]">
                  {SOLUTION_TAB_NOTES[solutionTab]}
                </p>

                <div className="my-4 rounded-xl bg-[#EBF2FF]/75 px-4 py-3 text-center">
                  <span className="font-serif text-sm font-semibold text-[#0A1628]">
                    Routh-Hurwitz: <span className="italic">Re(s) &lt; 0</span>
                  </span>
                </div>

                <DampedCurvePlot isActive={solutionActive || solutionVisited} />
              </div>
            </div>
          </div>

          {/* Right Copy */}
          <div className={`aroha-reveal aroha-reveal-delay-1 space-y-6 ${solutionVisited ? 'is-active' : ''}`}>
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#2563EB]">
                THE AROHA SOLUTION
              </p>
              <h2 className="aroha-heading mt-3 text-3xl leading-[1.15] sm:text-4xl">
                One platform. Complete syllabus.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#475569]">
                Structured theory, relevant PYQs and focused practice — all in one place.
              </p>
            </div>

            <ul className="space-y-4">
              {[
                { title: 'University First', desc: 'Built around your exact syllabus' },
                { title: 'PYQs Included', desc: 'Topic-wise & unit-wise' },
                { title: 'Focused Learning', desc: 'Read, solve, and track' },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-white">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#0A1628]">{item.title}</p>
                    <p className="text-sm text-[#475569]">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Section 5 — University & Syllabus */}
      <section
        id="explore"
        data-landing-section="4"
        className="bg-[#F6F9FF] px-4 py-20 sm:px-6 sm:py-28 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center"
      >
        <div className="mx-auto w-full max-w-5xl">
          <div className={`aroha-reveal mx-auto max-w-2xl text-center ${exploreVisited ? 'is-active' : ''}`}>
            <p className="text-xs font-semibold tracking-[0.14em] text-[#2563EB]">
              YOUR UNIVERSITY · YOUR SYLLABUS
            </p>
            <h2 className="aroha-heading mt-3 text-3xl leading-[1.15] sm:text-4xl lg:text-[2.65rem]">
              Your university. Your syllabus. Your academic world.
            </h2>
            <p className="mt-4 text-base text-[#475569] sm:text-lg">
              MAKAUT and top engineering branches, structured for your success.
            </p>
          </div>

          {/* Elevated Two-Group Selector Surface (Tonal Layering) */}
          <div
            ref={exploreCardRef}
            className={`aroha-reveal aroha-reveal-delay-1 relative mt-12 overflow-hidden rounded-[28px] bg-white shadow-[0_24px_64px_-22px_rgba(37,99,235,0.12),0_4px_20px_-6px_rgba(37,99,235,0.05)] ring-1 ring-[#E2ECFF]/70 ${
              exploreVisited ? 'is-active' : ''
            }`}
          >
            <DemoCursor
              containerRef={exploreCardRef}
              targetRef={branchTargetRef}
              visible={exploreActive && exploreAuto && selectedUni === 'makaut' && !reduced}
              clicking={exploreClicking}
            />

            <div className="grid grid-cols-1 gap-9 p-6 sm:p-9 md:grid-cols-[0.84fr_1.16fr] md:gap-10">
              {/* Left Group — University */}
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#475569]">
                  UNIVERSITY
                </p>
                <div className="mt-4 space-y-3" role="radiogroup" aria-label="Select university">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedUni === 'makaut'}
                    onClick={() => handleSelectUni('makaut')}
                    className={`focus-ring group flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-4 text-left transition-all duration-200 ${
                      selectedUni === 'makaut'
                        ? 'bg-[#EBF2FF] shadow-[0_10px_28px_-14px_rgba(37,99,235,0.22)] ring-1 ring-[#2563EB]/20'
                        : 'bg-[#F4F7FF] hover:bg-[#EBF2FF]/65'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0A1628]">
                        MAKAUT (West Bengal)
                      </p>
                      <p className="mt-0.5 text-xs text-[#475569]">Active pilot curriculum</p>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
                        selectedUni === 'makaut'
                          ? 'bg-[#2563EB] text-white shadow-[0_4px_10px_-2px_rgba(37,99,235,0.4)]'
                          : 'bg-white ring-1 ring-[#CBD5E1]/80 group-hover:ring-[#93C5FD]'
                      }`}
                    >
                      {selectedUni === 'makaut' && <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedUni === 'other'}
                    onClick={() => handleSelectUni('other')}
                    className={`focus-ring group flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-4 text-left transition-all duration-200 ${
                      selectedUni === 'other'
                        ? 'bg-[#EBF2FF] shadow-[0_10px_28px_-14px_rgba(37,99,235,0.22)] ring-1 ring-[#2563EB]/20'
                        : 'bg-[#F4F7FF] hover:bg-[#EBF2FF]/65'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0A1628]">
                        Other Universities
                      </p>
                      <p className="mt-0.5 text-xs text-[#475569]">Expanding semester by semester</p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                        selectedUni === 'other'
                          ? 'bg-white text-[#2563EB] shadow-control'
                          : 'bg-white/80 text-[#2563EB]'
                      }`}
                    >
                      Coming Soon
                    </span>
                  </button>
                </div>
              </div>

              {/* Right Group — Branch */}
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#475569]">
                  BRANCH
                </p>
                <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3" role="radiogroup" aria-label="Select branch">
                  {BRANCHES.map(({ id, name, short, icon: Icon }, idx) => {
                    const isSelected = selectedBranchIdx === idx;
                    return (
                      <button
                        key={id}
                        ref={(el) => {
                          branchRefs.current[idx] = el;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleSelectBranch(idx)}
                        className={`focus-ring group flex flex-col items-start justify-between rounded-2xl p-4 text-left transition-all duration-200 ${
                          isSelected
                            ? 'bg-[#EBF2FF] shadow-[0_12px_30px_-14px_rgba(37,99,235,0.24)] ring-1 ring-[#2563EB]/20 -translate-y-0.5'
                            : 'bg-[#F4F7FF] hover:bg-[#EBF2FF]/65 hover:-translate-y-0.5'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 ${
                              isSelected
                                ? 'bg-[#2563EB] text-white shadow-[0_6px_14px_-4px_rgba(37,99,235,0.42)]'
                                : 'bg-white text-[#2563EB] shadow-control'
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#2563EB] shadow-control"
                            >
                              <Check className="h-3 w-3" strokeWidth={2.5} />
                            </span>
                          )}
                        </div>
                        <div className="mt-5">
                          <p className="text-sm font-semibold text-[#0A1628]">{name}</p>
                          <p className="mt-0.5 text-xs font-medium text-[#475569]">({short})</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Subtle Tonal Selection Summary Strip */}
            <div className="bg-[#F6F9FF]/90 px-6 py-4 text-center sm:px-9">
              <p className="text-xs text-[#475569]">
                {selectedUni === 'other' ? (
                  'Additional universities are on the roadmap. Choose MAKAUT to preview the active structured syllabus.'
                ) : (
                  <>
                    <span className="font-semibold text-[#2563EB]">Selected:</span>{' '}
                    <span className="font-medium text-[#0A1628]">
                      MAKAUT · {activeBranchObj.name} ({activeBranchObj.short})
                    </span>{' '}
                    — {activeBranchObj.subjects}
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Bottom 4-Column Feature Strip */}
          <div className={`aroha-reveal aroha-reveal-delay-2 mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 ${exploreVisited ? 'is-active' : ''}`}>
            {SYLLABUS_FEATURES.map((item) => (
              <div
                key={item}
                className="rounded-xl px-4 py-3 text-center transition-colors hover:bg-white/70"
              >
                <p className="text-sm font-medium text-[#0A1628]">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

SolutionAndSyllabus.propTypes = {
  solutionActive: PropTypes.bool,
  solutionVisited: PropTypes.bool,
  exploreActive: PropTypes.bool,
  exploreVisited: PropTypes.bool,
};

import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { HeroAndProblem } from '../components/landing/HeroAndProblem.jsx';
import { MakautLogoMarquee } from '../components/landing/MakautLogoMarquee.jsx';
import { SolutionAndSyllabus } from '../components/landing/SolutionAndSyllabus.jsx';
import { TopicAndPyqSections } from '../components/landing/TopicAndPyqSections.jsx';
import { PricingSection, PRICING_PLANS } from '../components/landing/PricingSection.jsx';
import { ProgressFaqFooter } from '../components/landing/ProgressFaqFooter.jsx';

const LANDING_SECTIONS = [
  { id: 'hero', label: 'Overview' },
  { id: 'problem', label: 'The Problem' },
  { id: 'institutions', label: 'Campuses' },
  { id: 'how-it-works', label: 'The Solution' },
  { id: 'explore', label: 'University & Branch' },
  { id: 'topic-learning', label: 'Topic Learning' },
  { id: 'pyqs', label: 'Previous-Year Qs' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'progress', label: 'Progress' },
  { id: 'faq', label: 'FAQ' },
  { id: 'start', label: 'Get Started' },
];

const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);
const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

function isEditableTarget(el) {
  if (!el) return false;
  const tag = el.tagName?.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') return true;
  if (el.isContentEditable) return true;
  return Boolean(el.closest?.('input, textarea, select, [contenteditable="true"]'));
}

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState(0);
  const [visitedSections, setVisitedSections] = useState(() => new Set([0]));
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistBranch, setWaitlistBranch] = useState('CSE');
  const [waitlistError, setWaitlistError] = useState('');
  const [waitlistSaved, setWaitlistSaved] = useState(null);
  const { hash } = useLocation();
  const selectedPlan = PRICING_PLANS.find((plan) => plan.id === selectedPlanId) || null;

  const mainRef = useRef(null);
  const activeSectionRef = useRef(0);
  const isAnimatingRef = useRef(false);
  const rafRef = useRef(null);
  const lastWheelAtRef = useRef(0);
  const lastWheelDirRef = useRef(0);
  const gestureConsumedRef = useRef(false);
  const lockUntilRef = useRef(0);

  const markSectionActive = useCallback((idx) => {
    const clamped = Math.max(0, Math.min(LANDING_SECTIONS.length - 1, idx));
    activeSectionRef.current = clamped;
    setActiveSection(clamped);
    setVisitedSections((prev) => {
      if (prev.has(clamped)) return prev;
      const next = new Set(prev);
      next.add(clamped);
      return next;
    });
  }, []);

  const getSectionElements = useCallback(() => {
    const root = mainRef.current;
    if (!root) return [];
    return Array.from(root.querySelectorAll('[data-landing-section]'));
  }, []);

  const goToSection = useCallback(
    (rawIndex, { instant = false } = {}) => {
      const sections = getSectionElements();
      if (sections.length === 0) return;

      const targetIndex = Math.max(0, Math.min(sections.length - 1, rawIndex));
      const targetEl = sections[targetIndex];
      if (!targetEl) return;

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const rect = targetEl.getBoundingClientRect();
      const targetY = Math.max(0, Math.min(maxScroll, window.scrollY + rect.top));
      const startY = window.scrollY;
      const distance = Math.abs(targetY - startY);

      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const prevIndex = activeSectionRef.current;
      markSectionActive(targetIndex);

      if (instant || prefersReduced || distance < 4) {
        window.scrollTo(0, targetY);
        isAnimatingRef.current = false;
        lockUntilRef.current = performance.now() + 180;
        return;
      }

      const isSingleStep = Math.abs(targetIndex - prevIndex) <= 1;
      const duration = Math.min(1020, Math.max(760, distance * (isSingleStep ? 0.78 : 0.36)));
      const ease = isSingleStep ? easeOutQuint : easeInOutQuart;
      const startTime = performance.now();

      isAnimatingRef.current = true;
      lockUntilRef.current = startTime + duration + 180;

      const step = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const eased = ease(progress);
        window.scrollTo(0, startY + (targetY - startY) * eased);

        if (progress < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          window.scrollTo(0, targetY);
          rafRef.current = null;
          isAnimatingRef.current = false;
          lockUntilRef.current = performance.now() + 160;
        }
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [getSectionElements, markSectionActive]
  );

  const handleNavJump = useCallback(
    (sectionId) => (event) => {
      event.preventDefault();
      setMobileOpen(false);
      const idx = LANDING_SECTIONS.findIndex((s) => s.id === sectionId);
      if (idx !== -1) {
        goToSection(idx);
      }
    },
    [goToSection]
  );

  const handleSelectPlan = (planId) => {
    setSelectedPlanId(planId);
    setWaitlistError('');
    setWaitlistSaved(null);
  };

  const handleWaitlistSubmit = (event) => {
    event.preventDefault();
    const cleaned = waitlistEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setWaitlistError('Enter a valid email address to reserve early access.');
      return;
    }
    setWaitlistError('');
    const entry = {
      email: cleaned,
      branch: waitlistBranch,
      planId: selectedPlan?.id || 'semester_699',
      planName: selectedPlan?.name || 'Semester Pass',
      submittedAt: new Date().toISOString(),
    };
    try {
      const existing = JSON.parse(localStorage.getItem('aroha_waitlist') || '[]');
      const next = Array.isArray(existing)
        ? [entry, ...existing.filter((item) => item?.email !== cleaned || item?.planId !== entry.planId)].slice(0, 20)
        : [entry];
      localStorage.setItem('aroha_waitlist', JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
    setWaitlistSaved(entry);
    setWaitlistEmail('');
  };

  // Track navbar elevation
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Track active section cleanly on mobile, resize, or programmatic scrolls
  useEffect(() => {
    const sections = getSectionElements();
    if (sections.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isAnimatingRef.current) return;
        let best = null;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (!best || entry.intersectionRatio > best.intersectionRatio) {
            best = entry;
          }
        }
        if (best) {
          const idx = Number(best.target.getAttribute('data-landing-section'));
          if (Number.isInteger(idx) && idx !== activeSectionRef.current) {
            markSectionActive(idx);
          }
        }
      },
      {
        threshold: [0.35, 0.55, 0.75],
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [getSectionElements, markSectionActive]);

  // Buttery one-section-at-a-time wheel lock on desktop (consumes arbitrary multi-scrolls/inertia)
  useEffect(() => {
    const onWheel = (event) => {
      if (window.innerWidth < 1024) return;
      if (event.ctrlKey || event.metaKey) return;
      if (
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }

      const absY = Math.abs(event.deltaY);
      const absX = Math.abs(event.deltaX);
      if (absX > absY || absY < 4) return;

      const sections = getSectionElements();
      if (sections.length === 0) return;

      const now = performance.now();
      const direction = event.deltaY > 0 ? 1 : -1;
      const gap = now - lastWheelAtRef.current;

      // Reset consumed state only after wheel stream pauses
      if (gap > 160) {
        gestureConsumedRef.current = false;
      }
      lastWheelAtRef.current = now;

      const currentIdx = activeSectionRef.current;
      const currentEl = sections[currentIdx];

      // Allow internal scrolling inside a section taller than the viewport until edge is reached
      if (currentEl && !isAnimatingRef.current) {
        const rect = currentEl.getBoundingClientRect();
        const isTaller = rect.height > window.innerHeight + 24;
        if (isTaller) {
          const nearBottom = rect.bottom <= window.innerHeight + 14;
          const nearTop = rect.top >= -14;
          if ((direction > 0 && !nearBottom) || (direction < 0 && !nearTop)) {
            return;
          }
        }
      }

      event.preventDefault();

      // Already transitioning or waiting for momentum decay
      if (isAnimatingRef.current) return;
      if (now < lockUntilRef.current && direction === lastWheelDirRef.current) return;
      if (gestureConsumedRef.current && direction === lastWheelDirRef.current) return;

      const nextIdx = Math.max(0, Math.min(sections.length - 1, currentIdx + direction));
      if (nextIdx === currentIdx) return;

      lastWheelDirRef.current = direction;
      gestureConsumedRef.current = true;
      goToSection(nextIdx);
    };

    const onKeyDown = (event) => {
      if (window.innerWidth < 1024) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      const currentIdx = activeSectionRef.current;
      if (event.key === 'ArrowDown' || event.key === 'PageDown' || (event.key === ' ' && !event.shiftKey)) {
        if (event.key === ' ' && event.target?.tagName?.toLowerCase() === 'a') return;
        event.preventDefault();
        if (!isAnimatingRef.current) goToSection(currentIdx + 1);
      } else if (event.key === 'ArrowUp' || event.key === 'PageUp' || (event.key === ' ' && event.shiftKey)) {
        event.preventDefault();
        if (!isAnimatingRef.current) goToSection(currentIdx - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        goToSection(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        goToSection(LANDING_SECTIONS.length - 1);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [getSectionElements, goToSection]);

  // Honor initial URL hash (e.g. /#pricing)
  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const idx = LANDING_SECTIONS.findIndex((s) => s.id === id);
    if (idx !== -1) {
      const t = window.setTimeout(() => goToSection(idx, { instant: true }), 40);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [hash, goToSection]);

  const isVisited = (idx) => visitedSections.has(idx);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F6F9FF] font-sans text-[#0A1628]">
      {/* Single Sticky Top Navbar */}
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-white/90 shadow-[0_10px_32px_-16px_rgba(37,99,235,0.16)] backdrop-blur-md'
            : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => goToSection(0)}
            className="focus-ring text-xl font-semibold tracking-tight text-[#0A1628] whitespace-nowrap shrink-0"
          >
            AROHA
          </button>

          <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
            <a
              href="#how-it-works"
              onClick={handleNavJump('how-it-works')}
              className={`focus-ring text-sm font-medium transition whitespace-nowrap shrink-0 ${
                activeSection === 3 ? 'text-[#2563EB]' : 'text-[#475569] hover:text-[#0A1628]'
              }`}
            >
              How it works
            </a>
            <a
              href="#explore"
              onClick={handleNavJump('explore')}
              className={`focus-ring text-sm font-medium transition whitespace-nowrap shrink-0 ${
                activeSection === 4 ? 'text-[#2563EB]' : 'text-[#475569] hover:text-[#0A1628]'
              }`}
            >
              Explore
            </a>
            <a
              href="#pricing"
              onClick={handleNavJump('pricing')}
              className={`focus-ring text-sm font-medium transition whitespace-nowrap shrink-0 ${
                activeSection === 7 ? 'text-[#2563EB]' : 'text-[#475569] hover:text-[#0A1628]'
              }`}
            >
              Pricing
            </a>
            <a
              href="#faq"
              onClick={handleNavJump('faq')}
              className={`focus-ring text-sm font-medium transition whitespace-nowrap shrink-0 ${
                activeSection === 9 ? 'text-[#2563EB]' : 'text-[#475569] hover:text-[#0A1628]'
              }`}
            >
              FAQ
            </a>
            <Link
              to="/app"
              className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-5 py-2 text-sm font-medium text-white shadow-cta transition duration-200 hover:-translate-y-px hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <span>Get started</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="landing-mobile-nav"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#0A1628] hover:bg-[#EBF2FF] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <nav
            id="landing-mobile-nav"
            aria-label="Mobile navigation"
            className="border-t border-[#E2ECFF]/80 bg-white/95 px-4 py-4 shadow-glass-sm backdrop-blur-md md:hidden"
          >
            <div className="flex flex-col gap-3">
              <a
                href="#how-it-works"
                onClick={handleNavJump('how-it-works')}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#475569] hover:bg-[#EBF2FF] hover:text-[#0A1628]"
              >
                How it works
              </a>
              <a
                href="#explore"
                onClick={handleNavJump('explore')}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#475569] hover:bg-[#EBF2FF] hover:text-[#0A1628]"
              >
                Explore
              </a>
              <a
                href="#pricing"
                onClick={handleNavJump('pricing')}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#475569] hover:bg-[#EBF2FF] hover:text-[#0A1628]"
              >
                Pricing
              </a>
              <a
                href="#faq"
                onClick={handleNavJump('faq')}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#475569] hover:bg-[#EBF2FF] hover:text-[#0A1628]"
              >
                FAQ
              </a>
              <Link
                to="/app"
                onClick={() => setMobileOpen(false)}
                className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1D4ED8]"
              >
                <span>Get started</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main ref={mainRef}>
        <HeroAndProblem
          heroActive={activeSection === 0}
          heroVisited={isVisited(0)}
          problemActive={activeSection === 1}
          problemVisited={isVisited(1)}
          onExploreClick={() => goToSection(3)}
        />

        <div data-landing-section="2" id="institutions">
          <MakautLogoMarquee
            isActive={activeSection === 2}
            isVisited={isVisited(2)}
          />
        </div>

        <SolutionAndSyllabus
          solutionActive={activeSection === 3}
          solutionVisited={isVisited(3)}
          exploreActive={activeSection === 4}
          exploreVisited={isVisited(4)}
        />

        <TopicAndPyqSections
          topicActive={activeSection === 5}
          topicVisited={isVisited(5)}
          pyqActive={activeSection === 6}
          pyqVisited={isVisited(6)}
        />

        <div
          data-landing-section="7"
          id="pricing"
          className="lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center bg-gradient-to-b from-[#F6F9FF] via-[#EBF2FF]/70 to-[#F6F9FF]"
        >
          <PricingSection
            selectedPlanId={selectedPlanId}
            onSelectPlan={handleSelectPlan}
            isActive={activeSection === 7}
            isVisited={isVisited(7)}
          />
          {selectedPlan && (
            <div
              role="status"
              aria-live="polite"
              className="px-4 pb-10 sm:px-6"
            >
              <div className="mx-auto max-w-4xl rounded-[24px] bg-white px-6 py-6 shadow-glass ring-1 ring-[#E2ECFF]/70 sm:px-8">
                {waitlistSaved ? (
                  <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
                    <div>
                      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
                        WAITLIST CONFIRMED
                      </p>
                      <p className="mt-1 font-sans text-sm text-[#0A1628]">
                        We saved <span className="font-semibold">{waitlistSaved.email}</span> for{' '}
                        <span className="font-semibold">{waitlistSaved.planName}</span> ({waitlistSaved.branch}).
                        We will notify you as soon as passes open.
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setWaitlistSaved(null);
                          setSelectedPlanId(null);
                        }}
                        className="focus-ring font-sans text-xs font-medium text-[#475569] transition hover:text-[#0A1628]"
                      >
                        Close
                      </button>
                      <Link
                        to="/app"
                        className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-5 py-2 font-sans text-xs font-medium text-white shadow-cta transition hover:bg-[#1D4ED8] whitespace-nowrap"
                      >
                        <span>Explore AROHA</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleWaitlistSubmit}
                    className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
                    noValidate
                  >
                    <div className="min-w-0">
                      <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
                        EARLY ACCESS WAITLIST
                      </p>
                      <p className="mt-1 font-sans text-sm text-[#475569]">
                        Selected{' '}
                        <span className="font-semibold text-[#0A1628]">{selectedPlan.name}</span>{' '}
                        (<span className="font-semibold tabular-nums text-[#0A1628]">{selectedPlan.price}</span>{' '}
                        · {selectedPlan.sublabel}). Reserve your spot below.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                      <label className="sr-only" htmlFor="waitlist-email">
                        Email address
                      </label>
                      <input
                        id="waitlist-email"
                        type="email"
                        required
                        value={waitlistEmail}
                        onChange={(e) => {
                          setWaitlistEmail(e.target.value);
                          if (waitlistError) setWaitlistError('');
                        }}
                        placeholder="your.email@college.edu.in"
                        className="aroha-input h-10 w-full sm:w-60"
                      />
                      <label className="sr-only" htmlFor="waitlist-branch">
                        Department
                      </label>
                      <select
                        id="waitlist-branch"
                        value={waitlistBranch}
                        onChange={(e) => setWaitlistBranch(e.target.value)}
                        className="aroha-input h-10 w-full sm:w-28"
                      >
                        <option value="CSE">CSE</option>
                        <option value="ECE">ECE</option>
                        <option value="EE">EE</option>
                        <option value="Other">Other</option>
                      </select>
                      <button
                        type="submit"
                        className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#2563EB] px-5 font-sans text-xs font-medium text-white shadow-cta transition hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                      >
                        <span>Join Waitlist</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedPlanId(null)}
                        className="focus-ring font-sans text-xs font-medium text-[#475569] transition hover:text-[#0A1628] whitespace-nowrap"
                      >
                        Clear
                      </button>
                    </div>
                  </form>
                )}
                {waitlistError && (
                  <p role="alert" className="mt-2 font-sans text-xs font-medium text-[#0A1628]">
                    {waitlistError}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <ProgressFaqFooter
          progressActive={activeSection === 8}
          progressVisited={isVisited(8)}
          faqActive={activeSection === 9}
          faqVisited={isVisited(9)}
          ctaActive={activeSection === 10}
          ctaVisited={isVisited(10)}
          onExploreClick={() => goToSection(3)}
          onJumpSection={(sectionId) => {
            const idx = LANDING_SECTIONS.findIndex((s) => s.id === sectionId);
            if (idx !== -1) goToSection(idx);
          }}
        />
      </main>
    </div>
  );
}
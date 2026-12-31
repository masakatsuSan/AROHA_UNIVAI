import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';

/**
 * Checks whether the user prefers reduced motion.
 */
export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduced(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return reduced;
}

/**
 * Measures a target element inside a container ref and renders a smooth
 * Royal-Blue pointer cursor that glides between interactive elements
 * strictly when `visible` is true.
 */
export function DemoCursor({ containerRef, targetRef, visible, clicking = false }) {
  const [pos, setPos] = useState(null);

  useEffect(() => {
    if (!visible) return undefined;

    const measure = () => {
      const container = containerRef?.current;
      const target = targetRef?.current;
      if (!container || !target) return;
      const cRect = container.getBoundingClientRect();
      const tRect = target.getBoundingClientRect();
      const x = tRect.left - cRect.left + tRect.width * 0.56;
      const y = tRect.top - cRect.top + tRect.height * 0.6;
      setPos({ x, y });
    };

    const rafId = requestAnimationFrame(measure);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
    };
  }, [containerRef, targetRef, visible]);

  if (!pos) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 z-30 hidden sm:block"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        opacity: visible ? 1 : 0,
        transition:
          'transform 680ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease',
        willChange: 'transform, opacity',
      }}
    >
      {/* Subtle click ripple ring */}
      <span
        className="absolute -left-3.5 -top-3.5 block h-7 w-7 rounded-full bg-[#2563EB]/20 ring-1 ring-[#2563EB]/35"
        style={{
          transform: clicking ? 'scale(1.18)' : 'scale(0.35)',
          opacity: clicking ? 0.95 : 0,
          transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease',
        }}
      />
      {/* Crisp pointer arrow */}
      <svg
        width="20"
        height="22"
        viewBox="0 0 20 22"
        fill="none"
        className="drop-shadow-[0_4px_10px_rgba(37,99,235,0.28)]"
        style={{
          transform: clicking ? 'scale(0.84) translate(-1px, -1px)' : 'scale(1)',
          transformOrigin: 'top left',
          transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <path
          d="M2 2L17.5 10.6L10.3 12.1L7.3 19L2 2Z"
          fill="#2563EB"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

DemoCursor.propTypes = {
  containerRef: PropTypes.shape({ current: PropTypes.any }).isRequired,
  targetRef: PropTypes.shape({ current: PropTypes.any }).isRequired,
  visible: PropTypes.bool.isRequired,
  clicking: PropTypes.bool,
};

/**
 * Simple step runner that triggers `onStep` only while `active` is true,
 * pulsing a `clicking` flag slightly before advancing to mimic a human click.
 */
export function useDemoSequence({
  active,
  stepCount,
  intervalMs = 2600,
  startDelayMs = 650,
  clickLeadMs = 190,
  onStep,
}) {
  const reduced = usePrefersReducedMotion();
  const [clicking, setClicking] = useState(false);

  useEffect(() => {
    if (!active || reduced || stepCount <= 1) {
      setClicking(false);
      return undefined;
    }

    let cancelled = false;
    let stepIndex = 0;
    const timers = [];

    const schedule = (fn, delay) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn();
      }, delay);
      timers.push(id);
    };

    const runCycle = (isFirst) => {
      const wait = isFirst ? startDelayMs : intervalMs;
      schedule(() => {
        setClicking(true);
        schedule(() => {
          stepIndex = (stepIndex + 1) % stepCount;
          onStep(stepIndex);
          schedule(() => {
            setClicking(false);
            runCycle(false);
          }, 220);
        }, clickLeadMs);
      }, wait);
    };

    runCycle(true);

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      setClicking(false);
    };
    // Intentionally omit onStep reference so parent inline callbacks don't restart the sequence
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduced, stepCount, intervalMs, startDelayMs, clickLeadMs]);

  return { clicking, reduced };
}

import PropTypes from 'prop-types';

export function ResponseCurvePlot({ compact = false, isActive = true }) {
  const height = compact ? 116 : 148;
  return (
    <div className="w-full rounded-2xl bg-[#F4F7FF] p-3.5">
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[#475569]">
        <span>Unit step response y(t)</span>
        <span className="tabular-nums text-[#2563EB]">t in seconds</span>
      </div>
      <svg
        viewBox="0 0 360 120"
        className="w-full"
        style={{ height }}
        role="img"
        aria-label="Linear system step response curve settling smoothly to steady state"
      >
        <defs>
          <linearGradient id="arohaResponseFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g stroke="#DBEAFE" strokeWidth="1">
          <line x1="24" y1="24" x2="344" y2="24" strokeDasharray="3 4" />
          <line x1="24" y1="54" x2="344" y2="54" strokeDasharray="3 4" />
          <line x1="24" y1="84" x2="344" y2="84" strokeDasharray="3 4" />
          <line x1="24" y1="104" x2="344" y2="104" />
          <line x1="24" y1="12" x2="24" y2="104" />
        </g>
        <line x1="24" y1="42" x2="344" y2="42" stroke="#93C5FD" strokeWidth="1" strokeDasharray="4 4" />
        <path
          d="M24,104 C44,104 54,18 82,22 C108,26 116,58 144,50 C172,42 182,36 212,41 C242,45 270,42 344,42 L344,104 Z"
          fill="url(#arohaResponseFill)"
          style={{
            opacity: isActive ? 1 : 0.25,
            transition: 'opacity 900ms ease 260ms',
          }}
        />
        <path
          d="M24,104 C44,104 54,18 82,22 C108,26 116,58 144,50 C172,42 182,36 212,41 C242,45 270,42 344,42"
          fill="none"
          stroke="#2563EB"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`aroha-draw-path ${isActive ? 'is-active' : ''}`}
        />
        <circle
          cx="82"
          cy="22"
          r="3.5"
          fill="#FFFFFF"
          stroke="#2563EB"
          strokeWidth="2"
          style={{
            opacity: isActive ? 1 : 0,
            transition: 'opacity 400ms ease 600ms',
          }}
        />
        <g fill="#475569" fontSize="9.5" fontFamily="Inter, sans-serif">
          <text x="10" y="45">1.0</text>
          <text x="10" y="106">0</text>
          <text x="24" y="116">0s</text>
          <text x="176" y="116">2s</text>
          <text x="328" y="116">4s</text>
        </g>
      </svg>
    </div>
  );
}

ResponseCurvePlot.propTypes = {
  compact: PropTypes.bool,
  isActive: PropTypes.bool,
};

export function DampedCurvePlot({ isActive = true }) {
  return (
    <div className="w-full rounded-2xl bg-[#F4F7FF] p-3.5">
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[#475569]">
        <span>Damped oscillation response</span>
        <span className="tabular-nums text-[#2563EB]">BIBO Stable</span>
      </div>
      <svg
        viewBox="0 0 360 116"
        className="h-28 w-full"
        role="img"
        aria-label="Damped response curve converging within stability envelope"
      >
        <defs>
          <linearGradient id="arohaDampedFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g stroke="#DBEAFE" strokeWidth="1">
          <line x1="20" y1="58" x2="346" y2="58" />
          <line x1="20" y1="12" x2="20" y2="104" />
        </g>
        <path
          d="M20,16 Q140,26 346,56"
          fill="none"
          stroke="#93C5FD"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />
        <path
          d="M20,100 Q140,90 346,60"
          fill="none"
          stroke="#93C5FD"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />
        <path
          d="M20,58 C36,10 56,10 72,58 C88,98 106,96 122,58 C138,28 156,30 172,58 C188,80 206,78 222,58 C238,44 254,46 270,58 C286,66 306,62 346,58"
          fill="url(#arohaDampedFill)"
          style={{
            opacity: isActive ? 1 : 0.2,
            transition: 'opacity 900ms ease 250ms',
          }}
        />
        <path
          d="M20,58 C36,10 56,10 72,58 C88,98 106,96 122,58 C138,28 156,30 172,58 C188,80 206,78 222,58 C238,44 254,46 270,58 C286,66 306,62 346,58"
          fill="none"
          stroke="#2563EB"
          strokeWidth="2.4"
          strokeLinecap="round"
          className={`aroha-draw-path ${isActive ? 'is-active' : ''}`}
        />
      </svg>
    </div>
  );
}

DampedCurvePlot.propTypes = {
  isActive: PropTypes.bool,
};

export function TransferBlockDiagram() {
  return (
    <div className="w-full rounded-2xl bg-[#F4F7FF] px-4 py-4">
      <div className="mb-2 text-[11px] font-medium text-[#475569]">Open-loop block representation</div>
      <div className="flex items-center justify-center gap-2 sm:gap-3">
        <span className="font-serif text-sm italic text-[#0A1628] whitespace-nowrap">R(s)</span>
        <svg viewBox="0 0 42 14" className="h-3.5 w-8 sm:w-10 shrink-0" aria-hidden="true">
          <line x1="0" y1="7" x2="35" y2="7" stroke="#2563EB" strokeWidth="1.8" />
          <polygon points="34,3 42,7 34,11" fill="#2563EB" />
        </svg>
        <div className="rounded-xl bg-white px-5 py-2.5 text-center shadow-control ring-1 ring-[#2563EB]/25">
          <span className="font-serif text-sm font-semibold italic text-[#0A1628]">G(s)</span>
        </div>
        <svg viewBox="0 0 42 14" className="h-3.5 w-8 sm:w-10 shrink-0" aria-hidden="true">
          <line x1="0" y1="7" x2="35" y2="7" stroke="#2563EB" strokeWidth="1.8" />
          <polygon points="34,3 42,7 34,11" fill="#2563EB" />
        </svg>
        <span className="font-serif text-sm italic text-[#0A1628] whitespace-nowrap">C(s)</span>
      </div>
    </div>
  );
}

export function CompletionRing({ percent = 68, isActive = true }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const displayPct = isActive ? percent : 0;
  const offset = circumference - (displayPct / 100) * circumference;

  return (
    <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
      <svg viewBox="0 0 96 96" className="h-24 w-24 -rotate-90" aria-hidden="true">
        <circle cx="48" cy="48" r={radius} fill="none" stroke="#EBF2FF" strokeWidth="9" />
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="#2563EB"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 1100ms cubic-bezier(0.22, 1, 0.36, 1) 120ms',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-semibold tabular-nums text-[#0A1628]">{percent}%</span>
        <span className="text-[10px] font-medium text-[#475569]">Overall</span>
      </div>
    </div>
  );
}

CompletionRing.propTypes = {
  percent: PropTypes.number,
  isActive: PropTypes.bool,
};

export function AtmosphericWaves({ position = 'bottom' }) {
  return (
    <svg
      viewBox="0 0 1440 280"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 w-full select-none ${
        position === 'top' ? 'top-0 h-64 rotate-180 opacity-80' : 'bottom-0 h-64 opacity-90'
      }`}
    >
      <path
        d="M0,120 C240,190 460,40 740,120 C1020,200 1240,70 1440,130 L1440,280 L0,280 Z"
        fill="#EBF2FF"
        fillOpacity="0.65"
      />
      <path
        d="M0,170 C280,100 540,235 840,155 C1100,85 1290,195 1440,150 L1440,280 L0,280 Z"
        fill="#DBEAFE"
        fillOpacity="0.45"
      />
    </svg>
  );
}

AtmosphericWaves.propTypes = {
  position: PropTypes.oneOf(['top', 'bottom']),
};

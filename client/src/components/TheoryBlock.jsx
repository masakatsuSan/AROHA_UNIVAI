import PropTypes from 'prop-types';

const BLOCK_LABELS = {
  objectives: 'Learning Objectives',
  concept: 'Concept',
  definition: 'Definition',
  formula: 'Formula',
  derivation: 'Derivation',
  workedExample: 'Worked Example',
  figure: 'Figure',
  mistake: 'Common mistake',
  examRelevance: 'Exam relevance',
  revision: 'Revision note',
};

const BLOCK_STYLES = {
  objectives: 'border-transparent bg-[#EBF2FF]/70',
  concept: 'border-[#E2ECFF]/60 bg-white shadow-glass-sm',
  definition: 'border-transparent bg-[#F4F7FF]',
  formula: 'border-transparent bg-[#F4F7FF]',
  derivation: 'border-transparent bg-[#F8FAFF]',
  workedExample: 'border-[#E2ECFF]/60 bg-white shadow-glass-sm',
  figure: 'border-[#E2ECFF]/60 bg-white shadow-glass-sm',
  mistake: 'border-[#E2ECFF]/80 bg-[#F4F7FF]',
  examRelevance: 'border-transparent bg-[#EBF2FF]/60',
  revision: 'border-transparent bg-[#EBF2FF]/80',
};

const MATH_PATTERN = /(\$\$.+?\$\$|\$.+?\$|\\\[.+?\\\]|\\\(.+?\\\))/gs;

function renderInlineMath(text, keyPrefix) {
  if (typeof text !== 'string') {
    return <span className="text-[#475569]">{''}</span>;
  }
  const parts = [];
  let lastIndex = 0;
  let match;
  let idx = 0;
  MATH_PATTERN.lastIndex = 0;
  while ((match = MATH_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <span key={`${keyPrefix}-t-${idx}`}>{text.slice(lastIndex, match.index)}</span>
      );
    }
    const raw = match[0];
    let inner = raw;
    if (inner.startsWith('$$') && inner.endsWith('$$') && inner.length > 4) {
      inner = inner.slice(2, -2);
    } else if (inner.startsWith('\\[') && inner.endsWith('\\]') && inner.length > 4) {
      inner = inner.slice(2, -2);
    } else if (inner.startsWith('\\(') && inner.endsWith('\\)') && inner.length > 4) {
      inner = inner.slice(2, -2);
    } else if (inner.startsWith('$') && inner.endsWith('$') && inner.length > 2) {
      inner = inner.slice(1, -1);
    }
    parts.push(
      <code
        key={`${keyPrefix}-m-${idx}`}
        className="math-inline mx-1 rounded-md bg-[#EBF2FF]/85 px-2 py-0.5 font-display text-[0.98em] font-medium text-[#0A1628]"
        aria-label={`Equation: ${inner}`}
      >
        {inner}
      </code>
    );
    lastIndex = match.index + raw.length;
    idx += 1;
  }
  if (lastIndex < text.length) {
    parts.push(<span key={`${keyPrefix}-t-${idx}`}>{text.slice(lastIndex)}</span>);
  }
  if (parts.length === 0) {
    parts.push(<span key={`${keyPrefix}-t-${idx}`}>{text}</span>);
  }
  return parts;
}

export function TheoryBlock({ block }) {
  const type = block?.type;
  const label = BLOCK_LABELS[type] || 'Topic content';
  const containerStyle = BLOCK_STYLES[type] || BLOCK_STYLES.concept;
  const isFormula = type === 'formula';

  let body;
  if (typeof block?.content !== 'string' || block.content.trim() === '') {
    body = <p className="text-sm text-[#94A3B8]">Content unavailable for this block.</p>;
  } else if (type === 'figure') {
    body = (
      <figure>
        <div className="rounded-xl border border-dashed border-[#93C5FD] bg-[#F8FAFF] p-5 text-center">
          <svg
            viewBox="0 0 280 84"
            className="mx-auto h-20 w-full max-w-[280px]"
            fill="none"
            aria-hidden="true"
          >
            <line x1="16" y1="42" x2="72" y2="42" stroke="#2563EB" strokeWidth="1.75" />
            <circle cx="84" cy="42" r="12" stroke="#2563EB" strokeWidth="1.75" fill="#EBF2FF" />
            <line x1="96" y1="42" x2="128" y2="42" stroke="#2563EB" strokeWidth="1.75" />
            <rect x="128" y="24" width="68" height="36" rx="8" stroke="#2563EB" strokeWidth="1.75" fill="#FFFFFF" />
            <line x1="196" y1="42" x2="264" y2="42" stroke="#2563EB" strokeWidth="1.75" />
            <path d="M228 42V70H84V54" stroke="#93C5FD" strokeWidth="1.5" strokeDasharray="4 4" />
            <text x="162" y="46" textAnchor="middle" fill="#0A1628" fontSize="11" fontFamily="Inter, sans-serif">
              G(s)
            </text>
          </svg>
        </div>
        <figcaption className="mt-3 text-sm text-[#475569]">
          {renderInlineMath(block.content, `fig-${block.order ?? 0}`)}
        </figcaption>
      </figure>
    );
  } else if (type === 'objectives') {
    body = (
      <ul className="list-disc list-inside space-y-1.5 text-sm leading-relaxed text-[#475569]">
        <li>{renderInlineMath(block.content, `obj-${block.order ?? 0}`)}</li>
      </ul>
    );
  } else if (isFormula) {
    body = (
      <div className="aroha-math-box text-base leading-relaxed">
        {renderInlineMath(block.content, `b-${block.order ?? 0}`)}
      </div>
    );
  } else {
    body = (
      <div className="text-[15px] leading-relaxed text-[#475569]">
        {renderInlineMath(block.content, `b-${block.order ?? 0}`)}
      </div>
    );
  }

  return (
    <section
      className={`mb-6 rounded-2xl border p-6 ${containerStyle}`}
      aria-label={label}
    >
      <h2 className="aroha-eyebrow mb-3">{label}</h2>
      {body}
    </section>
  );
}

TheoryBlock.propTypes = {
  block: PropTypes.shape({
    type: PropTypes.string.isRequired,
    content: PropTypes.string,
    order: PropTypes.number,
  }).isRequired,
};

export default TheoryBlock;
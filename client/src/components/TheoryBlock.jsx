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
  objectives: 'border-blue-200 bg-blue-50',
  concept: 'border-gray-200 bg-white',
  definition: 'border-indigo-200 bg-indigo-50/60',
  formula: 'border-amber-200 bg-amber-50/70',
  derivation: 'border-violet-200 bg-violet-50/60',
  workedExample: 'border-emerald-200 bg-emerald-50/60',
  figure: 'border-gray-200 bg-white',
  mistake: 'border-rose-200 bg-rose-50/70',
  examRelevance: 'border-sky-200 bg-sky-50/70',
  revision: 'border-gray-200 bg-gray-50',
};

const MATH_PATTERN = /(\$\$.+?\$\$|\$.+?\$|\\\[.+?\\\]|\\\(.+?\\\))/gs;

function renderInlineMath(text, keyPrefix) {
  if (typeof text !== 'string') {
    return <span className="text-gray-700">{''}</span>;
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
    // Strip surrounding delimiters for a readable equation span.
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
        className="math-inline mx-1 rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[0.95em] text-gray-900"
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

  let body;
  if (typeof block?.content !== 'string' || block.content.trim() === '') {
    body = <p className="text-sm text-gray-500">Content unavailable for this block.</p>;
  } else if (type === 'figure') {
    body = (
      <figure>
        <div className="rounded-md border border-dashed border-gray-300 bg-white p-4 text-center">
          <span className="text-sm text-gray-500">Figure</span>
        </div>
        <figcaption className="mt-2 text-sm text-gray-600">
          {renderInlineMath(block.content, `fig-${block.order ?? 0}`)}
        </figcaption>
      </figure>
    );
  } else if (type === 'objectives') {
    body = (
      <ul className="list-disc list-inside space-y-1 text-gray-800">
        <li>{renderInlineMath(block.content, `obj-${block.order ?? 0}`)}</li>
      </ul>
    );
  } else {
    body = <div className="text-gray-800">{renderInlineMath(block.content, `b-${block.order ?? 0}`)}</div>;
  }

  return (
    <section
      className={`mb-6 rounded-lg border p-5 ${containerStyle}`}
      aria-label={label}
    >
      <h2 className="mb-3 text-lg font-bold text-gray-900">{label}</h2>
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
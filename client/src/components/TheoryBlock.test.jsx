import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import TheoryBlock, { TheoryBlock as Named } from '../components/TheoryBlock.jsx';

describe('TheoryBlock', () => {
  it('renders a concept block with its label', () => {
    render(<TheoryBlock block={{ type: 'concept', content: 'A core idea.', order: 0 }} />);
    expect(screen.getByText('Concept')).toBeInTheDocument();
    expect(screen.getByText('A core idea.')).toBeInTheDocument();
  });

  it('renders every supported block type with its label', () => {
    const cases = [
      ['objectives', 'Learning Objectives'],
      ['concept', 'Concept'],
      ['definition', 'Definition'],
      ['formula', 'Formula'],
      ['derivation', 'Derivation'],
      ['workedExample', 'Worked Example'],
      ['figure', 'Figure'],
      ['mistake', 'Common mistake'],
      ['examRelevance', 'Exam relevance'],
      ['revision', 'Revision note'],
    ];
    for (const [type, label] of cases) {
      const { unmount } = render(
        <TheoryBlock block={{ type, content: `body of ${type}`, order: 0 }} />
      );
      expect(screen.getByRole('heading', { name: label })).toBeInTheDocument();
      expect(screen.getByText(`body of ${type}`)).toBeInTheDocument();
      unmount();
    }
  });

  it('renders inline math inside $...$ delimiters', () => {
    render(
      <TheoryBlock block={{ type: 'formula', content: 'Energy is $E = mc^2$ total.', order: 0 }} />
    );
    const eq = screen.getByLabelText('Equation: E = mc^2');
    expect(eq).toBeInTheDocument();
    expect(screen.getByText(/total/)).toBeInTheDocument();
  });

  it('renders display math inside $...$...$', () => {
    render(
      <TheoryBlock block={{ type: 'derivation', content: 'Result: $$a^2 + b^2 = c^2$$ done', order: 0 }} />
    );
    expect(screen.getByLabelText('Equation: a^2 + b^2 = c^2')).toBeInTheDocument();
  });

  it('renders figure content as a caption', () => {
    render(<TheoryBlock block={{ type: 'figure', content: 'Figure 1: Circuit diagram', order: 0 }} />);
    expect(screen.getByText('Figure 1: Circuit diagram')).toBeInTheDocument();
  });

  it('shows a safe fallback for non-string content', () => {
    render(<TheoryBlock block={{ type: 'concept', content: null, order: 0 }} />);
    expect(screen.getByText(/Content unavailable/i)).toBeInTheDocument();
  });

  it('shows a safe fallback for empty content', () => {
    render(<TheoryBlock block={{ type: 'concept', content: '   ', order: 0 }} />);
    expect(screen.getByText(/Content unavailable/i)).toBeInTheDocument();
  });

  it('renders nested named export identically', () => {
    render(<Named block={{ type: 'revision', content: 'Review this.', order: 1 }} />);
    expect(screen.getByText('Revision note')).toBeInTheDocument();
    expect(screen.getByText('Review this.')).toBeInTheDocument();
  });
});
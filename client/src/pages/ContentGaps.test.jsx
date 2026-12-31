import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ContentGaps } from '../pages/ContentGaps.jsx';
import { api } from '../api.js';

vi.mock('../api.js', () => ({
  api: {
    getContentGapSummary: vi.fn(),
  },
}));

vi.mock('../contexts/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: { email: 'admin@example.com', role: 'super_admin' },
    logout: vi.fn(),
  }),
}));

function renderWithRouter(ui) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('ContentGaps', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getContentGapSummary.mockResolvedValue({
      data: {
        totalGaps: 5,
        categories: {
          missing_theory: { count: 2, items: [{ topicId: 't1', reason: 'missing_published_theory' }] },
          missing_pyq: { count: 1, items: [] },
          unverified_pyq: { count: 1, items: [] },
          broken_mapping: { count: 1, items: [] },
          no_result_search: { count: 0, items: [] },
          content_feedback: { count: 0, items: [] },
        },
      },
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders content gap summary', async () => {
    renderWithRouter(<ContentGaps />);
    await waitFor(() => {
      expect(screen.getByText('Gap Summary')).toBeInTheDocument();
      expect(screen.getByText('5')).toBeInTheDocument();
    });
  });

  it('shows loading state', () => {
    api.getContentGapSummary.mockImplementation(() => new Promise(() => {}));
    renderWithRouter(<ContentGaps />);
    expect(screen.getByText('Loading content gap report...')).toBeInTheDocument();
  });

  it('shows error state on failure', async () => {
    api.getContentGapSummary.mockRejectedValue(new Error('Network error'));
    renderWithRouter(<ContentGaps />);
    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });
});

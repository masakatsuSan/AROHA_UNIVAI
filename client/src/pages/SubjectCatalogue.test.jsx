import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SubjectCatalogue } from '../pages/SubjectCatalogue.jsx';
import { api } from '../api.js';

vi.mock('../api.js', () => ({
  api: {
    listApplicableSubjectOfferings: vi.fn(),
  },
}));

vi.mock('../contexts/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { email: 'test@example.com' }, loading: false }),
}));

function renderWithRouter(ui) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('SubjectCatalogue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows empty state when no offerings', async () => {
    api.listApplicableSubjectOfferings.mockResolvedValue({ data: { items: [] } });

    renderWithRouter(<SubjectCatalogue />);

    await waitFor(() => {
      expect(screen.getByText(/No subjects available/i)).toBeInTheDocument();
    });
  });

  it('lists applicable subjects', async () => {
    api.listApplicableSubjectOfferings.mockResolvedValue({
      data: {
        items: [
          { _id: 'so1', subjectId: { _id: 's1', title: 'Data Structures', subjectCode: 'CS201' }, semesterNumber: 3 },
          { _id: 'so2', subjectId: { _id: 's2', title: 'Algorithms', subjectCode: 'CS301' }, semesterNumber: 4 },
        ],
      },
    });

    renderWithRouter(<SubjectCatalogue />);

    await waitFor(() => {
      expect(screen.getByText('Data Structures')).toBeInTheDocument();
      expect(screen.getByText('Algorithms')).toBeInTheDocument();
      expect(screen.getByText('CS201')).toBeInTheDocument();
    });
  });

  it('shows error state on fetch failure', async () => {
    api.listApplicableSubjectOfferings.mockRejectedValue(new Error('Network error'));

    renderWithRouter(<SubjectCatalogue />);

    await waitFor(() => {
      expect(screen.getByText(/Could not load your subjects/i)).toBeInTheDocument();
    });
  });
});

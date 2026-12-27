import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HomePage } from '../pages/HomePage.jsx';
import { api } from '../api.js';

vi.mock('../api.js', () => ({
  api: {
    getOnboardingProfile: vi.fn(),
    listApplicableSubjectOfferings: vi.fn(),
    getResume: vi.fn(),
  },
}));

vi.mock('../contexts/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: { email: 'test@example.com' },
    loading: false,
  }),
}));

function renderWithRouter(ui) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getResume.mockResolvedValue({ data: { hasResume: false, resume: null } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows onboarding prompt when profile not completed', async () => {
    api.getOnboardingProfile.mockResolvedValue({
      data: { profile: { status: 'pending' } },
    });
    api.listApplicableSubjectOfferings.mockResolvedValue({
      data: { items: [] },
    });

    renderWithRouter(<HomePage />);

    await waitFor(() => {
      expect(screen.getByText(/Complete onboarding/i)).toBeInTheDocument();
    });
  });

  it('shows resume placeholder when no offerings', async () => {
    api.getOnboardingProfile.mockResolvedValue({
      data: { profile: { status: 'completed' } },
    });
    api.listApplicableSubjectOfferings.mockResolvedValue({
      data: { items: [] },
    });

    renderWithRouter(<HomePage />);

    await waitFor(() => {
      expect(screen.getByText(/No available subjects yet/i)).toBeInTheDocument();
    });
  });

  it('shows subject list when offerings exist', async () => {
    api.getOnboardingProfile.mockResolvedValue({
      data: { profile: { status: 'completed' } },
    });
    api.listApplicableSubjectOfferings.mockResolvedValue({
      data: {
        items: [
          { _id: 'so1', subjectId: { _id: 's1', title: 'Data Structures', subjectCode: 'CS201' }, semesterNumber: 3 },
          { _id: 'so2', subjectId: { _id: 's2', title: 'Algorithms', subjectCode: 'CS301' }, semesterNumber: 4 },
        ],
      },
    });

    renderWithRouter(<HomePage />);

    await waitFor(() => {
      expect(screen.getByText('Data Structures')).toBeInTheDocument();
      expect(screen.getByText('Algorithms')).toBeInTheDocument();
    });
  });

  it('shows error state on fetch failure', async () => {
    api.getOnboardingProfile.mockRejectedValue(new Error('Network error'));
    api.listApplicableSubjectOfferings.mockResolvedValue({ data: { items: [] } });

    renderWithRouter(<HomePage />);

    await waitFor(() => {
      expect(screen.getByText(/Could not load your dashboard/i)).toBeInTheDocument();
    });
  });

  it('shows a resume card deep-linking to the last published topic', async () => {
    api.getOnboardingProfile.mockResolvedValue({
      data: { profile: { status: 'completed' } },
    });
    api.listApplicableSubjectOfferings.mockResolvedValue({ data: { items: [] } });
    api.getResume.mockResolvedValue({
      data: {
        hasResume: true,
        resume: {
          subjectOfferingId: 'so1',
          topicId: 't1',
          topicSlug: 'intro',
          chapterSlug: 'chapter-1',
          topicTitle: 'Intro Topic',
        },
      },
    });

    renderWithRouter(<HomePage />);

    await waitFor(() => {
      expect(screen.getByText('Intro Topic')).toBeInTheDocument();
    });
    const link = screen.getByRole('link', { name: 'Intro Topic' });
    expect(link).toHaveAttribute(
      'href',
      '/subjects/so1/chapter/chapter-1/topic/intro'
    );
  });

  it('falls back to the subject list when there is no resume', async () => {
    api.getOnboardingProfile.mockResolvedValue({
      data: { profile: { status: 'completed' } },
    });
    api.listApplicableSubjectOfferings.mockResolvedValue({
      data: {
        items: [
          { _id: 'so1', subjectId: { _id: 's1', title: 'Data Structures' }, semesterNumber: 3 },
        ],
      },
    });
    api.getResume.mockResolvedValue({ data: { hasResume: false, resume: null } });

    renderWithRouter(<HomePage />);

    await waitFor(() => {
      expect(screen.getByText('Data Structures')).toBeInTheDocument();
    });
    expect(screen.queryByText(/Pick up where you left off/i)).not.toBeInTheDocument();
  });
});

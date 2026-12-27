import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ChapterTopicBrowser } from '../pages/ChapterTopicBrowser.jsx';
import { api } from '../api.js';

vi.mock('../api.js', () => ({
  api: {
    getStudentCatalog: vi.fn(),
  },
}));

vi.mock('../contexts/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { email: 'test@example.com' }, loading: false }),
}));

const tree = [
  {
    _id: 'u1',
    unitNumber: 1,
    title: 'Unit 1',
    description: 'First unit',
    chapters: [
      {
        _id: 'c1',
        chapterNumber: 1,
        title: 'Chapter 1',
        slug: 'chapter-1',
        displayOrder: 0,
        description: 'First chapter',
        topics: [
          { _id: 't1', title: 'Intro', slug: 'intro', displayOrder: 0, estimatedStudyMinutes: 10 },
          { _id: 't2', title: 'Basics', slug: 'basics', displayOrder: 1, estimatedStudyMinutes: 20 },
        ],
      },
      {
        _id: 'c2',
        chapterNumber: 2,
        title: 'Chapter 2',
        slug: 'chapter-2',
        displayOrder: 1,
        description: 'Second chapter',
        topics: [],
      },
    ],
  },
];

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/subjects/:offeringId/chapter/:chapterSlug" element={<ChapterTopicBrowser />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ChapterTopicBrowser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists topics for the requested chapter', async () => {
    api.getStudentCatalog.mockResolvedValue({ data: { tree } });
    renderAt('/subjects/so1/chapter/chapter-1');
    await waitFor(() => {
      expect(screen.getByText('Chapter 1')).toBeInTheDocument();
    });
    expect(screen.getByText('Intro')).toBeInTheDocument();
    expect(screen.getByText('Basics')).toBeInTheDocument();
    // The other chapter is a different route; its (empty) topic list must not show.
    expect(screen.queryByText(/No topics available in this chapter yet/i)).not.toBeInTheDocument();
  });

  it('shows empty state when chapter has no topics', async () => {
    api.getStudentCatalog.mockResolvedValue({ data: { tree } });
    renderAt('/subjects/so1/chapter/chapter-2');
    await waitFor(() => {
      expect(screen.getByText(/No topics available in this chapter yet/i)).toBeInTheDocument();
    });
  });

  it('shows unavailable state for unknown chapter without leaking drafts', async () => {
    api.getStudentCatalog.mockResolvedValue({ data: { tree } });
    renderAt('/subjects/so1/chapter/does-not-exist');
    await waitFor(() => {
      expect(screen.getByText(/Chapter not available/i)).toBeInTheDocument();
    });
    expect(screen.queryByText('Intro')).not.toBeInTheDocument();
  });

  it('shows error state on fetch failure', async () => {
    api.getStudentCatalog.mockRejectedValue(new Error('Network error'));
    renderAt('/subjects/so1/chapter/chapter-1');
    await waitFor(() => {
      expect(screen.getByText(/Could not load chapter/i)).toBeInTheDocument();
    });
  });
});
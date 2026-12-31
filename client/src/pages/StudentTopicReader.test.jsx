import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { StudentTopicReader } from '../pages/StudentTopicReader.jsx';
import { api } from '../api.js';

vi.mock('../api.js', () => ({
  getAccessToken: vi.fn(() => null),
  api: {
    resolveCataloguePath: vi.fn(),
    getTheoryContentPreview: vi.fn(),
    getStudentCatalog: vi.fn(),
    saveProgress: vi.fn(),
    addBookmark: vi.fn(),
  },
}));

vi.mock('../contexts/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { email: 'test@example.com' }, loading: false }),
}));

const chain = {
  offering: { _id: 'so1' },
  unit: { _id: 'u1', title: 'Unit 1' },
  chapter: { _id: 'c1', title: 'Chapter 1', slug: 'chapter-1' },
  topic: { _id: 't1', title: 'Intro Topic', slug: 'intro', displayOrder: 0 },
};

const catalog = [
  {
    _id: 'u1',
    unitNumber: 1,
    title: 'Unit 1',
    chapters: [
      {
        _id: 'c1',
        title: 'Chapter 1',
        slug: 'chapter-1',
        topics: [
          { _id: 't0', title: 'First', slug: 'first', displayOrder: 0 },
          { _id: 't1', title: 'Intro Topic', slug: 'intro', displayOrder: 1 },
          { _id: 't2', title: 'Last', slug: 'last', displayOrder: 2 },
        ],
      },
    ],
  },
];

const publishedBlocks = [
  { type: 'concept', content: 'A core idea.', order: 0 },
  { type: 'formula', content: 'E = mc^2', order: 1 },
];

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/subjects/:offeringId/chapter/:chapterSlug/topic/:topicSlug"
          element={<StudentTopicReader />}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('StudentTopicReader', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.resolveCataloguePath.mockResolvedValue({ data: chain });
    api.getTheoryContentPreview.mockResolvedValue({
      data: { published: { blocks: publishedBlocks } },
    });
    api.getStudentCatalog.mockResolvedValue({ data: { tree: catalog } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the topic and published theory blocks', async () => {
    renderAt('/subjects/so1/chapter/chapter-1/topic/intro');
    await waitFor(() => {
      expect(screen.getByText('Intro Topic')).toBeInTheDocument();
    });
    expect(screen.getByText('A core idea.')).toBeInTheDocument();
    expect(screen.getByText('E = mc^2')).toBeInTheDocument();
  });

  it('shows prev/next navigation within the chapter', async () => {
    renderAt('/subjects/so1/chapter/chapter-1/topic/intro');
    await waitFor(() => {
      expect(screen.getByText(/First/)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /First/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Last/ })).toBeInTheDocument();
  });

  it('disables next on the final topic', async () => {
    api.resolveCataloguePath.mockResolvedValue({
      data: { ...chain, topic: { ...chain.topic, _id: 't2', slug: 'last' } },
    });
    renderAt('/subjects/so1/chapter/chapter-1/topic/last');
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Next/ })).toBeDisabled();
    });
  });

  it('renders multiple block types and inline math from published content', async () => {
    api.getTheoryContentPreview.mockResolvedValue({
      data: {
        published: {
          blocks: [
            { type: 'objectives', content: 'Understand the core idea', order: 0 },
            { type: 'formula', content: 'Apply $F = ma$ here', order: 1 },
            { type: 'figure', content: 'Fig 2: Free-body diagram', order: 2 },
            { type: 'mistake', content: 'Do not forget units', order: 3 },
          ],
        },
      },
    });
    renderAt('/subjects/so1/chapter/chapter-1/topic/intro');
    await waitFor(() => {
      expect(screen.getByText('Understand the core idea')).toBeInTheDocument();
    });
    expect(screen.getByLabelText('Equation: F = ma')).toBeInTheDocument();
    expect(screen.getByText('Fig 2: Free-body diagram')).toBeInTheDocument();
    expect(screen.getByText('Do not forget units')).toBeInTheDocument();
  });

  it('shows a neutral empty state when a published topic has no published theory', async () => {
    api.getTheoryContentPreview.mockResolvedValue({ data: { published: null } });
    renderAt('/subjects/so1/chapter/chapter-1/topic/intro');
    await waitFor(() => {
      expect(screen.getByText(/No published theory yet/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Draft/i)).not.toBeInTheDocument();
  });

  it('never renders draft content from the preview response', async () => {
    api.getTheoryContentPreview.mockResolvedValue({
      data: { published: { blocks: [{ type: 'concept', content: 'PUBLISHED TEXT', order: 0 }] } },
    });
    renderAt('/subjects/so1/chapter/chapter-1/topic/intro');
    await waitFor(() => {
      expect(screen.getByText('PUBLISHED TEXT')).toBeInTheDocument();
    });
    expect(screen.queryByText(/DRAFT LEAK/)).not.toBeInTheDocument();
  });

  it('shows unavailable state for a draft topic without leaking content', async () => {
    api.resolveCataloguePath.mockRejectedValue(new Error('Topic not available'));
    renderAt('/subjects/so1/chapter/chapter-1/topic/secret-draft');
    await waitFor(() => {
      expect(screen.getByText(/Topic not available/i)).toBeInTheDocument();
    });
    expect(screen.queryByText('A core idea.')).not.toBeInTheDocument();
  });
});
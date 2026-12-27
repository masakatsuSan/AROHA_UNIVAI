import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Student360 } from '../pages/Student360.jsx';
import { api } from '../api.js';

vi.mock('../api.js', () => ({
  api: {
    recordStudent360Access: vi.fn(),
    listStudent360AccessLogs: vi.fn(),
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

describe('Student360', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.recordStudent360Access.mockResolvedValue({
      data: {
        access: {
          actorId: 'admin-1',
          targetStudentId: 'student-1',
          reason: 'Reviewing student progress',
        },
        student: {
          _id: 'student-1',
          email: 'student@example.com',
          role: 'student',
        },
        profile: null,
        progress: [],
        recentEvents: [],
        bookmarks: [],
        reports: [],
      },
    });
    api.listStudent360AccessLogs.mockResolvedValue({
      data: { logs: [], total: 0 },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the access form', () => {
    renderWithRouter(<Student360 />);
    expect(screen.getByLabelText(/Target Student ID/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Reason for Access/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Record Access/i })).toBeInTheDocument();
  });

  it('records access and displays student 360 data', async () => {
    renderWithRouter(<Student360 />);
    fireEvent.change(screen.getByLabelText(/Target Student ID/i), {
      target: { value: 'student-1' },
    });
    fireEvent.change(screen.getByLabelText(/Reason for Access/i), {
      target: { value: 'Academic review' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Record Access/i }));

    await waitFor(() => {
      expect(api.recordStudent360Access).toHaveBeenCalledWith({
        targetStudentId: 'student-1',
        reason: 'Academic review',
      });
    });

    await waitFor(() => {
      expect(screen.getByText('student@example.com')).toBeInTheDocument();
    });
  });

  it('shows error when missing student ID or reason', async () => {
    renderWithRouter(<Student360 />);
    fireEvent.click(screen.getByRole('button', { name: /Record Access/i }));
    await waitFor(() => {
      expect(screen.getByText(/Student ID and reason are required/i)).toBeInTheDocument();
    });
  });

  it('loads access logs', async () => {
    api.listStudent360AccessLogs.mockResolvedValue({
      data: {
        logs: [
          {
            _id: 'log-1',
            reason: 'Reviewing progress',
            actorId: 'admin-1',
            targetStudentId: 'student-1',
            createdAt: new Date().toISOString(),
          },
        ],
        total: 1,
      },
    });
    renderWithRouter(<Student360 />);
    await waitFor(() => {
      expect(screen.getByText(/Reviewing progress/i)).toBeInTheDocument();
    });
  });
});

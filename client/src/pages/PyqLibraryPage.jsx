import { useState, useEffect } from 'react';
import { ArrowRight, Bookmark, Search } from 'lucide-react';
import { api } from '../api.js';
import { guestApi } from '../lib/guestCatalogue.js';
import { useAuth } from '../contexts/AuthContext.jsx';

function difficultyStyle(difficulty) {
  if (difficulty === 'easy') return 'bg-[#EBF2FF] text-[#2563EB]';
  if (difficulty === 'medium') return 'bg-[#F8FAFF] text-[#475569] border border-[#CBD5E1]';
  if (difficulty === 'hard') return 'bg-[#0A1628] text-white';
  return 'bg-[#F8FAFF] text-[#475569]';
}

export function PyqLibraryPage() {
  const { user } = useAuth();
  const [pyqs, setPyqs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState(null);
  const [bookmarkMsg, setBookmarkMsg] = useState('');
  const [filters, setFilters] = useState({
    q: '',
    contentType: 'pyq',
    subjectOfferingId: '',
    year: '',
    marks: '',
    difficulty: '',
  });
  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    let mounted = true;
    async function loadSubjects() {
      try {
        const client = user ? api : guestApi;
        const res = await client.listApplicableSubjectOfferings();
        if (!mounted) return;
        setSubjects(res.data?.items || []);
      } catch (err) {
        console.error('Failed to load subjects:', err);
      }
    }
    loadSubjects();
    return () => { mounted = false; };
  }, [user]);

  useEffect(() => {
    const trimmedQ = filters.q.trim();
    if (user && !trimmedQ) {
      setPyqs([]);
      setTotal(0);
      setError(null);
      setLoading(false);
      return;
    }

    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const params = {
          q: trimmedQ,
          contentType: filters.contentType || 'pyq',
          page,
          limit: 20,
        };
        if (filters.subjectOfferingId) params.subjectOfferingId = filters.subjectOfferingId;
        if (filters.year) params.year = filters.year;
        if (filters.marks) params.marks = filters.marks;
        if (filters.difficulty) params.difficulty = filters.difficulty;

        const client = user ? api : guestApi;
        const res = await client.searchPyqs(params);
        if (!mounted) return;
        setPyqs(res.data?.items || []);
        setTotal(res.data?.total || 0);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [filters, page, user]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      q: '',
      contentType: 'pyq',
      subjectOfferingId: '',
      year: '',
      marks: '',
      difficulty: '',
    });
    setPage(1);
  };

  const handleBookmark = async (pyqId) => {
    try {
      const client = user ? api : guestApi;
      await client.addBookmark({ entityType: 'pyq', entityId: pyqId });
      setBookmarkMsg('Question bookmarked.');
      setTimeout(() => setBookmarkMsg(''), 3000);
    } catch (err) {
      setBookmarkMsg(err.message || 'Could not bookmark question.');
      setTimeout(() => setBookmarkMsg(''), 3000);
    }
  };

  const hasActiveFilters = Object.values(filters).some((v) => v && v !== 'pyq');
  const hasQuery = !user || filters.q.trim().length > 0;

  return (
    <div className="space-y-10">
      <section aria-labelledby="heading-pyq-library" className="border-b border-[#E2ECFF] pb-8">
        <p className="aroha-eyebrow">PYQ Practice Bank</p>
        <h2 id="heading-pyq-library" className="aroha-heading mt-3 text-3xl sm:text-4xl">
          Previous-Year Questions
        </h2>
        <p className="mt-3 max-w-xl text-base text-[#475569]">
          Search and filter topic-linked MAKAUT questions by subject, year, marks, and difficulty.
        </p>
      </section>

      {/* Filter Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
        }}
        className="aroha-card-sm space-y-5 p-6"
      >
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <label htmlFor="pyq-search" className="sr-only">
            Search Questions
          </label>
          <input
            id="pyq-search"
            type="text"
            value={filters.q}
            onChange={(e) => handleFilterChange('q', e.target.value)}
            placeholder="Search by concept or keyword (e.g., Laplace, Routh, K-map)..."
            className="aroha-input pl-11"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="sr-only" htmlFor="pyq-subject">Subject</label>
          <select
            id="pyq-subject"
            value={filters.subjectOfferingId}
            onChange={(e) => handleFilterChange('subjectOfferingId', e.target.value)}
            className="rounded-full border border-[#E2ECFF] bg-[#F8FAFF] px-4 py-2 text-xs font-medium text-[#0A1628] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.subjectId?.title || 'Subject'}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="pyq-year">Year</label>
          <select
            id="pyq-year"
            value={filters.year}
            onChange={(e) => handleFilterChange('year', e.target.value)}
            className="rounded-full border border-[#E2ECFF] bg-[#F8FAFF] px-4 py-2 text-xs font-medium text-[#0A1628] focus:border-[#2563EB] focus:outline-none tabular-nums"
          >
            <option value="">All Years</option>
            <option value="2024">2024</option>
            <option value="2023">2023</option>
            <option value="2022">2022</option>
            <option value="2021">2021</option>
          </select>

          <label className="sr-only" htmlFor="pyq-marks">Marks</label>
          <select
            id="pyq-marks"
            value={filters.marks}
            onChange={(e) => handleFilterChange('marks', e.target.value)}
            className="rounded-full border border-[#E2ECFF] bg-[#F8FAFF] px-4 py-2 text-xs font-medium text-[#0A1628] focus:border-[#2563EB] focus:outline-none tabular-nums"
          >
            <option value="">All Marks</option>
            <option value="2">2 Marks</option>
            <option value="5">5 Marks</option>
            <option value="10">10 Marks</option>
            <option value="15">15 Marks</option>
          </select>

          <label className="sr-only" htmlFor="pyq-difficulty">Difficulty</label>
          <select
            id="pyq-difficulty"
            value={filters.difficulty}
            onChange={(e) => handleFilterChange('difficulty', e.target.value)}
            className="rounded-full border border-[#E2ECFF] bg-[#F8FAFF] px-4 py-2 text-xs font-medium text-[#0A1628] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="">All Difficulty</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="ml-auto text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
            >
              Clear filters
            </button>
          )}
        </div>
      </form>

      {bookmarkMsg && (
        <div role="status" className="rounded-xl border border-[#E2ECFF] bg-[#EBF2FF] px-4 py-2.5 text-sm font-medium text-[#2563EB]">
          {bookmarkMsg}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <p className="text-sm text-[#475569]">Searching PYQs...</p>
        </div>
      ) : error ? (
        <div className="aroha-card-sm p-8 text-center">
          <p className="font-medium text-[#0A1628]">Could not load PYQs</p>
          <p className="mt-2 text-sm text-[#475569]">{error}</p>
        </div>
      ) : !hasQuery ? (
        <div className="aroha-card-sm p-12 text-center">
          <p className="font-medium text-[#0A1628]">Enter a search term to find PYQs</p>
          <p className="mt-2 text-sm text-[#475569]">
            Search verified previous-year questions by keyword, then refine by subject, year, marks, or difficulty.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="aroha-eyebrow tabular-nums">Results · {total}</p>
            {hasActiveFilters && (
              <span className="text-xs font-medium text-[#2563EB]">Filters active</span>
            )}
          </div>

          {pyqs.length === 0 ? (
            <div className="aroha-card-sm p-12 text-center">
              <p className="font-medium text-[#0A1628]">No PYQs found</p>
              <p className="mt-2 text-sm text-[#475569]">
                Try adjusting your filters or search terms.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {pyqs.map((pyq) => {
                const id = pyq._id || pyq.id;
                const isExpanded = expandedId === id;
                return (
                  <article key={id} className="aroha-card-sm p-6 sm:p-7">
                    <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums">
                      <span className="rounded-full bg-[#EBF2FF] px-3 py-1 text-[#2563EB]">
                        MAKAUT · {pyq.year || 'Unknown'}
                      </span>
                      {pyq.session && (
                        <span className="rounded-full border border-[#E2ECFF] bg-[#F8FAFF] px-3 py-1 text-[#475569]">
                          {pyq.session}
                        </span>
                      )}
                      {pyq.marks != null && (
                        <span className="rounded-full border border-[#E2ECFF] bg-[#F8FAFF] px-3 py-1 text-[#475569]">
                          {pyq.marks} marks
                        </span>
                      )}
                      {pyq.difficulty && (
                        <span className={`rounded-full px-3 py-1 capitalize ${difficultyStyle(pyq.difficulty)}`}>
                          {pyq.difficulty}
                        </span>
                      )}
                    </div>

                    <p className="text-[15px] leading-relaxed text-[#0A1628] whitespace-pre-wrap">
                      {pyq.questionText}
                    </p>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECFF] pt-5">
                      <button
                        type="button"
                        onClick={() => handleBookmark(id)}
                        className="aroha-btn-secondary py-2"
                      >
                        <Bookmark className="h-4 w-4 text-[#475569]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Bookmark</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : id)}
                        className="aroha-btn-primary py-2"
                        aria-expanded={isExpanded}
                      >
                        <span>{isExpanded ? 'Hide Solution' : 'Show Solution'}</span>
                        <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-5 rounded-xl border border-[#E2ECFF] bg-[#F4F7FF] p-5">
                        <p className="aroha-eyebrow mb-2">Solution</p>
                        <p className="text-sm leading-relaxed text-[#0A1628] whitespace-pre-wrap">
                          {pyq.solution || 'No verified solution published yet.'}
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {total > 20 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="aroha-btn-secondary py-2"
              >
                Previous
              </button>
              <span className="text-xs font-medium text-[#475569] tabular-nums">Page {page}</span>
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                disabled={page * 20 >= total}
                className="aroha-btn-secondary py-2"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PyqLibraryPage;
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export function PyqLibraryPage() {
  const [pyqs, setPyqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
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
        const res = await api.listApplicableSubjectOfferings();
        if (!mounted) return;
        setSubjects(res.data?.items || []);
      } catch (err) {
        console.error('Failed to load subjects:', err);
      }
    }
    loadSubjects();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        const params = {
          q: filters.q,
          contentType: filters.contentType,
          subjectOfferingId: filters.subjectOfferingId,
          year: filters.year,
          marks: filters.marks,
          difficulty: filters.difficulty,
          page,
          limit: 20,
        };
        const res = await api.searchPyqs(params);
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
  }, [filters, page]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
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

  const hasActiveFilters = Object.values(filters).some(v => v && v !== 'pyq');

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-gray-600">Loading PYQs...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-red-600 mb-2">Could not load PYQs</p>
        <p className="text-sm text-gray-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section aria-labelledby="heading-pyq-library">
        <h2 id="heading-pyq-library" className="text-2xl font-semibold text-gray-900">
          PYQ Library
        </h2>
        <p className="mt-1 text-gray-600">
          Search and browse previous-year questions across your subjects.
        </p>
      </section>

      <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Search Questions</label>
            <input
              type="text"
              value={filters.q}
              onChange={(e) => handleFilterChange('q', e.target.value)}
              placeholder="Search question text..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
            <select
              value={filters.subjectOfferingId}
              onChange={(e) => handleFilterChange('subjectOfferingId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.subjectId?.title || 'Subject'} {s.semesterNumber ? `(Sem ${s.semesterNumber})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
            <input
              type="number"
              value={filters.year}
              onChange={(e) => handleFilterChange('year', e.target.value)}
              placeholder="e.g., 2023"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Marks</label>
            <select
              value={filters.marks}
              onChange={(e) => handleFilterChange('marks', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="">All Marks</option>
              <option value="1">1 Mark</option>
              <option value="2">2 Marks</option>
              <option value="5">5 Marks</option>
              <option value="10">10 Marks</option>
              <option value="15">15 Marks</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
            <select
              value={filters.difficulty}
              onChange={(e) => handleFilterChange('difficulty', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div className="flex items-end">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="w-full px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-md hover:bg-gray-100"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </form>

      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">
          Results ({total})
        </h3>
        {hasActiveFilters && (
          <span className="text-sm text-blue-600">Filters active</span>
        )}
      </div>

      {pyqs.length === 0 ? (
        <div className="p-12 bg-white border border-gray-200 rounded-lg text-center">
          <p className="text-gray-700 font-medium text-lg mb-2">No PYQs found</p>
          <p className="text-sm text-gray-600 mb-6">
            {hasActiveFilters
              ? 'Try adjusting your filters or search terms.'
              : 'No previous-year questions are available for your subjects yet.'}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {pyqs.map((pyq) => (
              <Link
                key={pyq._id}
                to={`/app/pyqs/${pyq._id}`}
                className="block p-5 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-sm transition"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 mb-2 line-clamp-3">
                      {pyq.questionText}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {pyq.year || 'Year unknown'}
                      </span>
                      {pyq.session && (
                        <span className="text-gray-500 bg-gray-100 px-2 py-1 rounded">
                          {pyq.session}
                        </span>
                      )}
                      <span className="text-gray-500 bg-gray-100 px-2 py-1 rounded font-mono">
                        {pyq.marks} marks
                      </span>
                      <span className={`px-2 py-1 rounded font-mono text-xs ${
                        pyq.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                        pyq.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {pyq.difficulty || 'N/A'}
                      </span>
                      {pyq.subjectId && (
                        <span className="text-gray-500 bg-gray-100 px-2 py-1 rounded text-xs">
                          {pyq.subjectId?.title || 'Subject'}
                        </span>
                      )}
                      {pyq.topicMappings && pyq.topicMappings.length > 0 && (
                        <span className="text-gray-500 bg-gray-100 px-2 py-1 rounded text-xs">
                          {pyq.topicMappings.length} topic(s)
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-gray-400 ml-4">→</span>
                </div>
              </Link>
            ))}
          </div>

          {total > page * 20 && (
            <div className="flex justify-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="flex items-center px-4 text-sm text-gray-600">
                Page {page}
              </span>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={page * 20 >= total}
                className="px-4 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default PyqLibraryPage;
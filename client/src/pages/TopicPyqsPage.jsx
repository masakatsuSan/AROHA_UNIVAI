import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { analytics } from '../analytics.js';

export function TopicPyqsPage() {
  const { offeringId, chapterSlug, topicSlug } = useParams();
  const [topic, setTopic] = useState(null);
  const [pyqs, setPyqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [revisionList, setRevisionList] = useState(new Set());
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const chain = await api.resolveCataloguePath({
          subjectOfferingId: offeringId,
          unitSlug: undefined,
          chapterSlug,
          topicSlug,
        });
        if (!mounted) return;
        const resolved = chain.data;
        setTopic(resolved.topic || null);

        const pyqsRes = await api.getPyqsByTopic(resolved.topic._id);
        if (!mounted) return;
        setPyqs(pyqsRes.data?.items || []);
        analytics.track('pyq_opened', {
          subjectOfferingId: offeringId,
          topicId: resolved.topic._id,
          topicSlug: resolved.topic.slug,
          pyqCount: pyqsRes.data?.items?.length || 0,
        });
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [offeringId, chapterSlug, topicSlug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-gray-600">Loading PYQs...</p>
      </div>
    );
  }

  if (error || !topic) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-gray-700 mb-1 font-medium">PYQs not available</p>
        <p className="text-sm text-gray-500 mb-4">
          This topic may be unpublished or removed. Drafts are never shown to students.
        </p>
        <button
          onClick={() => navigate(`/subjects/${offeringId}/chapter/${chapterSlug}`)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium"
        >
          Back to chapter
        </button>
      </div>
    );
  }

  const currentPyq = pyqs[currentIndex];
  const totalPyqs = pyqs.length;

  const handleBookmark = async (pyqId) => {
    try {
      const res = await api.addBookmark({ entityType: 'pyq', entityId: pyqId });
      alert('Bookmarked!');
      console.log('Bookmarked:', res.data);
    } catch (err) {
      console.error('Bookmark failed:', err);
    }
  };

  const handleMarkRevision = (pyqId) => {
    setRevisionList(prev => {
      const next = new Set(prev);
      if (next.has(pyqId)) next.delete(pyqId);
      else next.add(pyqId);
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/subjects/${offeringId}/chapter/${chapterSlug}/topic/${topicSlug}`)}
              className="text-sm text-gray-600 hover:text-gray-800"
            >
              ← Topic
            </button>
            <div>
              <p className="text-sm text-gray-500">
                {topic?.chapter?.title || 'Chapter'} · Topic {topic.displayOrder + 1}
              </p>
              <h1 className="text-xl font-bold text-gray-900">{topic.title} — PYQs</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        {totalPyqs === 0 ? (
          <div className="rounded-lg border border-gray-200 bg-white p-12 text-center">
            <p className="text-gray-700 font-medium text-lg mb-2">No PYQs for this topic yet</p>
            <p className="text-sm text-gray-600">
              Previous-year questions will appear here once they are mapped to this topic.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Previous-Year Questions ({totalPyqs})
              </h2>
              <div className="text-sm text-gray-500">
                Question {currentIndex + 1} of {totalPyqs}
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6">
              {currentPyq && (
                <>
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded">
                      {currentPyq.year || 'Year unknown'}
                    </span>
                    {currentPyq.session && (
                      <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {currentPyq.session}
                      </span>
                    )}
                    <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded">
                      {currentPyq.marks} marks
                    </span>
                    <span className={`text-xs font-mono px-2 py-1 rounded ${
                      currentPyq.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                      currentPyq.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {currentPyq.difficulty || 'N/A'}
                    </span>
                  </div>

                  <div className="prose prose-gray max-w-none mb-6">
                    <p className="text-gray-900 whitespace-pre-wrap">{currentPyq.questionText}</p>
                    {currentPyq.parts && currentPyq.parts.length > 0 && (
                      <ol className="list-decimal list-inside space-y-2 mt-4">
                        {currentPyq.parts.map((part, i) => (
                          <li key={i} className="text-gray-800">
                            {part.text} <span className="text-gray-500 font-mono">({part.marks} marks)</span>
                          </li>
                        ))}
                      </ol>
                    )}
                    {currentPyq.options && currentPyq.options.length > 0 && (
                      <ul className="space-y-2 mt-4">
                        {currentPyq.options.map((opt, i) => (
                          <li key={i} className={`flex items-center gap-2 p-2 rounded border ${
                            opt.isCorrect ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                          }`}>
                            <span className="font-mono text-gray-500">{String.fromCharCode(65 + i)}.</span>
                            <span className="text-gray-800">{opt.text}</span>
                            {opt.isCorrect && (
                              <span className="text-green-600 text-sm">✓ Correct</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="border-t border-gray-200 pt-4">
                    <button
                      onClick={() => {
                        setShowSolution(!showSolution);
                        if (!showSolution) {
                          analytics.track('pyq_solution_viewed', {
                            subjectOfferingId: offeringId,
                            topicId: topic._id,
                            pyqId: currentPyq._id,
                          });
                        }
                      }}
                      className={`px-4 py-2 text-sm rounded-md font-medium transition ${
                        showSolution
                          ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      {showSolution ? 'Hide Solution' : 'Show Solution'}
                    </button>

                    {showSolution && currentPyq.solution && (
                      <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                        <h4 className="font-semibold text-green-900 mb-2">Solution</h4>
                        <div className="prose prose-green max-w-none text-green-800">
                          <p className="whitespace-pre-wrap">{currentPyq.solution}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => handleBookmark(currentPyq._id)}
                        className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded border border-gray-300"
                      >
                        Bookmark
                      </button>
                      <button
                        onClick={() => handleMarkRevision(currentPyq._id)}
                        className={`px-3 py-1.5 text-sm rounded border ${
                          revisionList.has(currentPyq._id)
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'text-gray-700 border-gray-300 hover:bg-gray-100'
                        }`}
                      >
                        {revisionList.has(currentPyq._id) ? 'Marked for Revision' : 'Mark for Revision'}
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCurrentIndex(i => Math.max(0, i - 1))}
                        disabled={currentIndex === 0}
                        className="px-4 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setCurrentIndex(i => Math.min(totalPyqs - 1, i + 1))}
                        disabled={currentIndex === totalPyqs - 1}
                        className="px-4 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default TopicPyqsPage;
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bookmark } from 'lucide-react';
import { api } from '../api.js';
import { guestApi } from '../lib/guestCatalogue.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { analytics } from '../analytics.js';

function difficultyStyle(difficulty) {
  if (difficulty === 'easy') return 'bg-[#EBF2FF] text-[#2563EB]';
  if (difficulty === 'medium') return 'bg-[#F8FAFF] text-[#475569] border border-[#CBD5E1]';
  if (difficulty === 'hard') return 'bg-[#0A1628] text-white';
  return 'bg-[#F8FAFF] text-[#475569]';
}

export function TopicPyqsPage() {
  const { offeringId, chapterSlug, topicSlug } = useParams();
  const { user } = useAuth();
  const [topic, setTopic] = useState(null);
  const [pyqs, setPyqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [selectedOption, setSelectedOption] = useState(null);
  const [revisionList, setRevisionList] = useState(new Set());
  const [bookmarkFeedback, setBookmarkFeedback] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const client = user ? api : guestApi;
        const chain = await client.resolveCataloguePath({
          subjectOfferingId: offeringId,
          unitSlug: undefined,
          chapterSlug,
          topicSlug,
        });
        if (!mounted) return;
        const resolved = chain.data;
        setTopic(resolved.topic || null);

        const pyqsRes = await client.getPyqsByTopic(resolved.topic._id);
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
  }, [offeringId, chapterSlug, topicSlug, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[#475569]">Loading PYQs...</p>
      </div>
    );
  }

  if (error || !topic) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="font-medium text-[#0A1628]">PYQs not available</p>
        <p className="mt-2 text-sm text-[#475569]">
          This topic may be unpublished or removed. Drafts are never shown to students.
        </p>
        <button
          type="button"
          onClick={() => navigate(`/subjects/${offeringId}/chapter/${chapterSlug}`)}
          className="aroha-btn-primary mt-5"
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
      const client = user ? api : guestApi;
      await client.addBookmark({ entityType: 'pyq', entityId: pyqId });
      setBookmarkFeedback('Bookmarked.');
      setTimeout(() => setBookmarkFeedback(null), 3000);
    } catch (err) {
      setBookmarkFeedback(err.message || 'Bookmark failed.');
      setTimeout(() => setBookmarkFeedback(null), 3000);
    }
  };

  const handleMarkRevision = (pyqId) => {
    setRevisionList((prev) => {
      const next = new Set(prev);
      if (next.has(pyqId)) next.delete(pyqId);
      else next.add(pyqId);
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <header className="border-b border-[#E2ECFF] pb-8">
        <button
          type="button"
          onClick={() => navigate(`/subjects/${offeringId}/chapter/${chapterSlug}/topic/${topicSlug}`)}
          className="focus-ring mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] transition hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to topic</span>
        </button>
        <p className="aroha-eyebrow tabular-nums">
          Linked PYQs · Topic {(topic.displayOrder ?? 0) + 1}
        </p>
        <h1 className="aroha-heading mt-2 text-3xl sm:text-4xl">{topic.title}</h1>
      </header>

      {totalPyqs === 0 ? (
        <div className="aroha-card-sm p-12 text-center">
          <p className="font-medium text-[#0A1628]">No PYQs for this topic yet</p>
          <p className="mt-2 text-sm text-[#475569]">
            Previous-year questions will appear here once they are mapped to this topic.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between text-xs font-medium text-[#475569] tabular-nums">
            <span className="aroha-eyebrow">Previous-Year Questions ({totalPyqs})</span>
            <span>
              Question {currentIndex + 1} of {totalPyqs}
            </span>
          </div>

          {currentPyq && (
            <article className="aroha-card-sm p-6 sm:p-8">
              <div className="mb-5 flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums">
                <span className="rounded-full bg-[#EBF2FF] px-3 py-1 text-[#2563EB]">
                  MAKAUT · {currentPyq.year || 'Year unknown'}
                </span>
                {currentPyq.session && (
                  <span className="rounded-full bg-[#F8FAFF] px-3 py-1 text-[#475569] border border-[#E2ECFF]">
                    {currentPyq.session}
                  </span>
                )}
                {currentPyq.marks != null && (
                  <span className="rounded-full bg-[#F8FAFF] px-3 py-1 text-[#475569] border border-[#E2ECFF]">
                    {currentPyq.marks} marks
                  </span>
                )}
                {currentPyq.difficulty && (
                  <span className={`rounded-full px-3 py-1 capitalize ${difficultyStyle(currentPyq.difficulty)}`}>
                    {currentPyq.difficulty}
                  </span>
                )}
              </div>

              <p className="text-base leading-relaxed text-[#0A1628] whitespace-pre-wrap">
                {currentPyq.questionText}
              </p>

              {currentPyq.parts && currentPyq.parts.length > 0 && (
                <ol className="mt-5 list-decimal list-inside space-y-2 text-sm text-[#475569]">
                  {currentPyq.parts.map((part, i) => (
                    <li key={i}>
                      {part.text}{' '}
                      <span className="tabular-nums text-[#94A3B8]">({part.marks} marks)</span>
                    </li>
                  ))}
                </ol>
              )}

              {currentPyq.options && currentPyq.options.length > 0 && (
                <div className="mt-6 space-y-2.5">
                  {currentPyq.options.map((opt, i) => {
                    const checked = selectedOption === i;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelectedOption(i)}
                        className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                          checked
                            ? 'border-[#2563EB] bg-[#EBF2FF]/60 text-[#0A1628]'
                            : 'border-[#E2ECFF] bg-white text-[#475569] hover:bg-[#F8FAFF]'
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            checked ? 'border-[#2563EB]' : 'border-[#CBD5E1]'
                          }`}
                        >
                          {checked && <span className="h-2 w-2 rounded-full bg-[#2563EB]" />}
                        </span>
                        <span className="font-medium text-[#0A1628]">
                          {String.fromCharCode(65 + i)}.
                        </span>
                        <span>{opt.text}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2ECFF] pt-6">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleBookmark(currentPyq._id)}
                    className="aroha-btn-secondary py-2"
                  >
                    <Bookmark className="h-4 w-4 text-[#475569]" strokeWidth={1.75} aria-hidden="true" />
                    <span>Bookmark</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMarkRevision(currentPyq._id)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                      revisionList.has(currentPyq._id)
                        ? 'border-[#2563EB] bg-[#EBF2FF] text-[#2563EB]'
                        : 'border-[#E2ECFF] bg-white text-[#475569] hover:bg-[#F8FAFF]'
                    }`}
                  >
                    {revisionList.has(currentPyq._id) ? 'Saved for revision' : 'Mark for revision'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = !showSolution;
                    setShowSolution(next);
                    if (next) {
                      analytics.track('pyq_solution_viewed', {
                        subjectOfferingId: offeringId,
                        topicId: topic._id,
                        pyqId: currentPyq._id,
                      });
                    }
                  }}
                  className="aroha-btn-primary"
                >
                  <span>{showSolution ? 'Hide Solution' : 'Show Solution'}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              {bookmarkFeedback && (
                <p role="status" className="mt-3 text-xs font-medium text-[#2563EB]">
                  {bookmarkFeedback}
                </p>
              )}

              {showSolution && (
                <div className="mt-6 rounded-xl border border-[#E2ECFF] bg-[#F4F7FF] p-5">
                  <p className="aroha-eyebrow mb-2">Solution</p>
                  <p className="text-sm leading-relaxed text-[#0A1628] whitespace-pre-wrap">
                    {currentPyq.solution || 'No verified solution published yet.'}
                  </p>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between border-t border-[#E2ECFF] pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIndex((i) => Math.max(0, i - 1));
                    setShowSolution(false);
                    setSelectedOption(null);
                  }}
                  disabled={currentIndex === 0}
                  className="aroha-btn-secondary py-2"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIndex((i) => Math.min(totalPyqs - 1, i + 1));
                    setShowSolution(false);
                    setSelectedOption(null);
                  }}
                  disabled={currentIndex === totalPyqs - 1}
                  className="aroha-btn-secondary py-2"
                >
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </article>
          )}
        </div>
      )}
    </div>
  );
}

export default TopicPyqsPage;
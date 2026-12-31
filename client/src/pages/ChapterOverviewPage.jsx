import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api.js';

export function ChapterOverviewPage() {
  const { offeringId, chapterSlug } = useParams();
  const [chapter, setChapter] = useState(null);
  const [unit, setUnit] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const chain = await api.resolveCataloguePath({
          subjectOfferingId: offeringId,
          unitSlug: undefined,
          chapterSlug,
          topicSlug: undefined,
        });
        if (!mounted) return;
        const resolved = chain.data;
        setUnit(resolved.unit || null);
        setChapter(resolved.chapter || null);
        setTopics(resolved.chapter?.topics || []);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [offeringId, chapterSlug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[#475569]">Loading chapter...</p>
      </div>
    );
  }

  if (error || !chapter) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="text-[#0A1628] mb-1 font-semibold">Chapter not available</p>
        <p className="text-sm text-[#475569] mb-5">
          This chapter may be unpublished or removed. Drafts are never shown to students.
        </p>
        <button
          onClick={() => navigate(`/subjects/${offeringId}`)}
          className="aroha-btn-primary"
        >
          Back to subject
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section aria-labelledby="heading-chapter">
        <button
          onClick={() => unit && navigate(`/subjects/${offeringId}/unit/${unit.slug}`)}
          className="focus-ring text-sm font-medium text-[#475569] hover:text-[#2563EB] mb-2 transition"
        >
          ← Back to {unit?.title || 'Unit'}
        </button>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="aroha-eyebrow">
              Unit {unit?.unitNumber} · Chapter {chapter.displayOrder + 1}
            </span>
            <h2 id="heading-chapter" className="aroha-heading text-2xl sm:text-3xl mt-1.5">
              {chapter.title}
            </h2>
            {chapter.description && (
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">{chapter.description}</p>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="heading-topics">
        <h3 id="heading-topics" className="text-base font-semibold text-[#0A1628] mb-3">
          Topics
        </h3>
        {topics.length === 0 ? (
          <div className="aroha-card-sm p-8 text-center">
            <p className="text-[#0A1628] font-medium mb-1">No topics available in this chapter yet</p>
            <p className="text-sm text-[#475569]">
              Check back later, or choose another chapter.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {topics.map((topic) => (
              <li key={topic._id}>
                <Link
                  to={`/subjects/${offeringId}/chapter/${chapterSlug}/topic/${topic.slug}`}
                  className="focus-ring block px-5 py-4 bg-white rounded-2xl shadow-glass-sm ring-1 ring-[#E2ECFF]/60 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F8FAFF] hover:shadow-glass"
                >
                  <span className="text-sm font-medium text-[#2563EB] tabular-nums">{topic.displayOrder + 1}.</span>{' '}
                  <span className="font-semibold text-[#0A1628]">{topic.title}</span>
                  {topic.estimatedStudyMinutes ? (
                    <span className="text-xs text-[#475569] ml-2 tabular-nums">
                      ({topic.estimatedStudyMinutes} min)
                    </span>
                  ) : null}
                  {topic.learningObjectives && topic.learningObjectives.length > 0 && (
                    <div className="mt-1.5 text-sm text-[#475569]">
                      {topic.learningObjectives[0]}
                      {topic.learningObjectives.length > 1 && (
                        <span> +{topic.learningObjectives.length - 1} more</span>
                      )}
                    </div>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default ChapterOverviewPage;
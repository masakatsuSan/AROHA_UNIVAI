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
        <p className="text-gray-600">Loading chapter...</p>
      </div>
    );
  }

  if (error || !chapter) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-gray-700 mb-1 font-medium">Chapter not available</p>
        <p className="text-sm text-gray-500 mb-4">
          This chapter may be unpublished or removed. Drafts are never shown to students.
        </p>
        <button
          onClick={() => navigate(`/subjects/${offeringId}`)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium"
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
          onClick={() => unit && navigate(`/subjects/${offeringId}/units/${unit.slug}`)}
          className="text-sm text-gray-600 hover:text-gray-800 mb-2"
        >
          ← Back to {unit?.title || 'Unit'}
        </button>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-sm font-mono text-gray-500">
              Unit {unit?.unitNumber} · Chapter {chapter.displayOrder + 1}
            </span>
            <h2 id="heading-chapter" className="text-2xl font-semibold text-gray-900 mt-1">
              {chapter.title}
            </h2>
            {chapter.description && (
              <p className="text-sm text-gray-600 mt-1">{chapter.description}</p>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="heading-topics">
        <h3 id="heading-topics" className="text-lg font-semibold text-gray-900 mb-3">
          Topics
        </h3>
        {topics.length === 0 ? (
          <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
            <p className="text-gray-600 mb-1">No topics available in this chapter yet</p>
            <p className="text-sm text-gray-500">
              Check back later, or choose another chapter.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {topics.map((topic) => (
              <li key={topic._id}>
                <Link
                  to={`/subjects/${offeringId}/chapter/${chapterSlug}/topic/${topic.slug}`}
                  className="block px-4 py-3 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-sm transition"
                >
                  <span className="text-sm text-gray-500">{topic.displayOrder + 1}.</span>{' '}
                  <span className="font-medium text-gray-900">{topic.title}</span>
                  {topic.estimatedStudyMinutes ? (
                    <span className="text-sm text-gray-500 ml-2">
                      ({topic.estimatedStudyMinutes} min)
                    </span>
                  ) : null}
                  {topic.learningObjectives && topic.learningObjectives.length > 0 && (
                    <div className="mt-2 text-sm text-gray-500">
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
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api.js';

export function UnitOverviewPage() {
  const { offeringId, unitSlug } = useParams();
  const [unit, setUnit] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const chain = await api.resolveCataloguePath({
          subjectOfferingId: offeringId,
          unitSlug,
          chapterSlug: undefined,
          topicSlug: undefined,
        });
        if (!mounted) return;
        const resolved = chain.data;
        setUnit(resolved.unit || null);

        if (resolved.unit) {
          const chaptersRes = await api.getStudentCatalog(offeringId);
          if (!mounted) return;
          const catalog = chaptersRes.data?.tree || [];
          for (const u of catalog) {
            if (String(u._id) === String(resolved.unit._id)) {
              setChapters(u.chapters || []);
              break;
            }
          }
        }
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [offeringId, unitSlug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-gray-600">Loading unit...</p>
      </div>
    );
  }

  if (error || !unit) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-gray-700 mb-1 font-medium">Unit not available</p>
        <p className="text-sm text-gray-500 mb-4">
          This unit may be unpublished or removed. Drafts are never shown to students.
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
      <section aria-labelledby="heading-unit">
        <button
          onClick={() => navigate(`/subjects/${offeringId}`)}
          className="text-sm text-gray-600 hover:text-gray-800 mb-2"
        >
          ← Back to subject
        </button>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-sm font-mono text-gray-500">Unit {unit.unitNumber}</span>
            <h2 id="heading-unit" className="text-2xl font-semibold text-gray-900 mt-1">
              {unit.title}
            </h2>
            {unit.description && (
              <p className="text-sm text-gray-600 mt-1">{unit.description}</p>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="heading-chapters">
        <h3 id="heading-chapters" className="text-lg font-semibold text-gray-900 mb-3">
          Chapters
        </h3>
        {chapters.length === 0 ? (
          <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
            <p className="text-gray-600 mb-1">No chapters available in this unit yet</p>
            <p className="text-sm text-gray-500">
              Check back later, or choose another unit.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {chapters.map((chapter) => (
              <Link
                key={chapter._id}
                to={`/subjects/${offeringId}/chapter/${chapter.slug}`}
                className="block p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-sm transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-sm text-gray-500">
                      Chapter {chapter.displayOrder + 1}.
                    </span>{' '}
                    <span className="font-medium text-gray-800">{chapter.title}</span>
                  </div>
                  <span className="text-sm text-gray-500">
                    {chapter.topics?.length || 0} topics
                  </span>
                </div>
                {chapter.description && (
                  <p className="mt-1 text-sm text-gray-600">{chapter.description}</p>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default UnitOverviewPage;
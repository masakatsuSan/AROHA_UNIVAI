import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { api } from '../api.js';
import { guestApi } from '../lib/guestCatalogue.js';
import { useAuth } from '../contexts/AuthContext.jsx';

export function UnitOverviewPage() {
  const { offeringId, unitSlug } = useParams();
  const { user } = useAuth();
  const [unit, setUnit] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const client = user ? api : guestApi;
        const chain = await client.resolveCataloguePath({
          subjectOfferingId: offeringId,
          unitSlug,
          chapterSlug: undefined,
          topicSlug: undefined,
        });
        if (!mounted) return;
        const resolved = chain.data;
        setUnit(resolved.unit || null);

        if (resolved.unit) {
          const chaptersRes = await client.getStudentCatalog(offeringId);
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
  }, [offeringId, unitSlug, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[#475569]">Loading unit...</p>
      </div>
    );
  }

  if (error || !unit) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="font-medium text-[#0A1628]">Unit not available</p>
        <p className="mt-2 text-sm text-[#475569]">
          This unit may be unpublished or removed. Drafts are never shown to students.
        </p>
        <button
          type="button"
          onClick={() => navigate(`/subjects/${offeringId}`)}
          className="aroha-btn-primary mt-5"
        >
          Back to subject
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <section aria-labelledby="heading-unit" className="border-b border-[#E2ECFF] pb-8">
        <button
          type="button"
          onClick={() => navigate(`/subjects/${offeringId}`)}
          className="focus-ring mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] transition hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to subject</span>
        </button>
        <p className="aroha-eyebrow tabular-nums">Unit {unit.unitNumber}</p>
        <h2 id="heading-unit" className="aroha-heading mt-2 text-3xl sm:text-4xl">
          {unit.title}
        </h2>
        {unit.description && (
          <p className="mt-3 max-w-2xl text-base text-[#475569]">{unit.description}</p>
        )}
      </section>

      <section aria-labelledby="heading-chapters">
        <h3 id="heading-chapters" className="aroha-eyebrow mb-4">
          Chapters
        </h3>
        {chapters.length === 0 ? (
          <div className="rounded-2xl border border-[#E2ECFF] bg-white p-10 text-center">
            <p className="font-medium text-[#0A1628]">No chapters available in this unit yet</p>
            <p className="mt-2 text-sm text-[#475569]">
              Check back later, or choose another unit.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2ECFF] border-y border-[#E2ECFF]">
            {chapters.map((chapter) => (
              <Link
                key={chapter._id}
                to={`/subjects/${offeringId}/chapter/${chapter.slug}`}
                className="group flex items-center justify-between gap-4 py-5 transition hover:bg-[#FFFFFF]/70 sm:px-3"
              >
                <div className="min-w-0">
                  <p className="font-display text-xl font-semibold text-[#0A1628] transition group-hover:text-[#2563EB]">
                    Chapter {chapter.displayOrder + 1} · {chapter.title}
                  </p>
                  {chapter.description && (
                    <p className="mt-1 text-sm text-[#475569]">{chapter.description}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-3 text-xs text-[#475569] tabular-nums">
                  <span>{chapter.topics?.length || 0} topics</span>
                  <ArrowRight
                    className="h-4 w-4 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:text-[#2563EB]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default UnitOverviewPage;
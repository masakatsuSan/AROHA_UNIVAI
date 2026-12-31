import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { api } from '../api.js';
import { guestApi } from '../lib/guestCatalogue.js';
import { useAuth } from '../contexts/AuthContext.jsx';

export function ChapterTopicBrowser() {
  const { offeringId, chapterSlug } = useParams();
  const { user } = useAuth();
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const client = user ? api : guestApi;
        const res = await client.getStudentCatalog(offeringId);
        if (!mounted) return;
        setCatalog(res.data?.tree || []);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [offeringId, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[#475569]">Loading chapter...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="font-medium text-[#0A1628]">Could not load chapter</p>
        <p className="mt-2 text-sm text-[#475569]">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/subjects')}
          className="aroha-btn-secondary mt-5"
        >
          Back to subjects
        </button>
      </div>
    );
  }

  const flatChapters = [];
  for (const unit of catalog || []) {
    for (const chapter of unit.chapters || []) {
      flatChapters.push({ unit, chapter });
    }
  }
  const match = flatChapters.find(({ chapter }) => chapter.slug === chapterSlug);

  if (!match) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="font-medium text-[#0A1628]">Chapter not available</p>
        <p className="mt-2 text-sm text-[#475569]">
          This chapter may be unpublished or removed. Drafts are not visible to students.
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

  const { unit, chapter } = match;
  const topics = chapter.topics || [];

  return (
    <div className="space-y-10">
      <section aria-labelledby="heading-chapter" className="border-b border-[#E2ECFF] pb-8">
        <button
          type="button"
          onClick={() => navigate(`/subjects/${offeringId}`)}
          className="focus-ring mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] transition hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to {unit.title}</span>
        </button>
        <p className="aroha-eyebrow tabular-nums">
          Unit {unit.unitNumber} · Chapter {chapter.displayOrder + 1}
        </p>
        <h2 id="heading-chapter" className="aroha-heading mt-2 text-3xl sm:text-4xl">
          {chapter.title}
        </h2>
        {chapter.description && (
          <p className="mt-3 max-w-2xl text-base text-[#475569]">{chapter.description}</p>
        )}
      </section>

      <section aria-labelledby="heading-topics">
        <h3 id="heading-topics" className="aroha-eyebrow mb-4">
          Topics · <span className="tabular-nums">{topics.length}</span>
        </h3>
        {topics.length === 0 ? (
          <div className="rounded-2xl border border-[#E2ECFF] bg-white p-10 text-center">
            <p className="font-medium text-[#0A1628]">No topics available in this chapter yet</p>
            <p className="mt-2 text-sm text-[#475569]">
              Check back later, or choose another chapter.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E2ECFF] border-y border-[#E2ECFF]">
            {topics.map((topic) => (
              <li key={topic._id}>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/subjects/${offeringId}/chapter/${chapter.slug}/topic/${topic.slug}`)
                  }
                  className="group flex w-full items-center justify-between gap-4 py-5 text-left transition hover:bg-[#FFFFFF]/70 sm:px-3"
                >
                  <div className="min-w-0">
                    <p className="text-base font-medium text-[#0A1628] transition group-hover:text-[#2563EB]">
                      <span className="mr-3 tabular-nums text-[#94A3B8]">
                        {topic.displayOrder + 1}.
                      </span>
                      {topic.title}
                    </p>
                    {topic.description && (
                      <p className="mt-1 pl-6 text-sm text-[#475569]">{topic.description}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-4 text-xs text-[#475569] tabular-nums">
                    {topic.estimatedStudyMinutes ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#94A3B8]" strokeWidth={1.75} aria-hidden="true" />
                        <span>{topic.estimatedStudyMinutes} min</span>
                      </span>
                    ) : null}
                    <ArrowRight
                      className="h-4 w-4 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:text-[#2563EB]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default ChapterTopicBrowser;
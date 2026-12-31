import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bookmark, Check, FileText } from 'lucide-react';
import { api } from '../api.js';
import { guestApi } from '../lib/guestCatalogue.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import TheoryBlock from '../components/TheoryBlock.jsx';
import { analytics } from '../analytics.js';

export function StudentTopicReader() {
  const { offeringId, chapterSlug, topicSlug } = useParams();
  const { user } = useAuth();
  const [topic, setTopic] = useState(null);
  const [chapter, setChapter] = useState(null);
  const [allTopics, setAllTopics] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);
  const [completed, setCompleted] = useState(false);
  const [savingAction, setSavingAction] = useState(false);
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
        setChapter(resolved.chapter || null);
        setTopic(resolved.topic || null);

        if (!user && resolved.topic && resolved.chapter) {
          guestApi.recordResume({
            subjectOfferingId: offeringId,
            chapterSlug: resolved.chapter.slug,
            topicSlug: resolved.topic.slug,
            topicId: resolved.topic._id,
            topicTitle: resolved.topic.title,
          });
        }

        const previewRes = await client.getTheoryContentPreview(resolved.topic._id);
        if (!mounted) return;
        const published = previewRes.data?.published;
        const sortedBlocks =
          published && Array.isArray(published.blocks)
            ? [...published.blocks].sort((a, b) => (a.order || 0) - (b.order || 0))
            : [];
        setBlocks(sortedBlocks);
        analytics.track('topic_opened', {
          subjectOfferingId: offeringId,
          chapterId: resolved.chapter?._id,
          topicId: resolved.topic._id,
          topicSlug: resolved.topic.slug,
        });
        analytics.track('theory_section_viewed', {
          subjectOfferingId: offeringId,
          topicId: resolved.topic._id,
          sectionsViewed: sortedBlocks.length,
        });

        const catalogRes = await client.getStudentCatalog(offeringId);
        if (!mounted) return;
        const flat = [];
        for (const unit of catalogRes.data?.tree || []) {
          for (const ch of unit.chapters || []) {
            if (ch._id === resolved.chapter?._id) flat.push(...ch.topics);
          }
        }
        setAllTopics(flat);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offeringId, chapterSlug, topicSlug, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[#475569]">Loading topic...</p>
      </div>
    );
  }

  if (error || !topic) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="font-medium text-[#0A1628]">Topic not available</p>
        <p className="mt-2 text-sm text-[#475569]">
          This topic may be unpublished, removed, or unavailable for your program. Drafts are never shown to students.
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

  const index = allTopics.findIndex((t) => t._id === topic._id);
  const prevTopic = index > 0 ? allTopics[index - 1] : null;
  const nextTopic = index >= 0 && index < allTopics.length - 1 ? allTopics[index + 1] : null;

  const handleMarkComplete = async () => {
    if (!topic) return;
    setSavingAction(true);
    try {
      const client = user ? api : guestApi;
      await client.saveProgress(offeringId, {
        topicId: topic._id,
        status: 'completed',
      });
      setCompleted(true);
      setStatusMessage({ type: 'success', text: 'Topic marked as completed.' });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Could not save progress.' });
    } finally {
      setSavingAction(false);
    }
  };

  const handleBookmark = async () => {
    if (!topic) return;
    setSavingAction(true);
    try {
      const client = user ? api : guestApi;
      await client.addBookmark({
        entityType: 'topic',
        entityId: topic._id,
        subjectOfferingId: offeringId,
      });
      setStatusMessage({ type: 'success', text: 'Topic saved to bookmarks.' });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Could not bookmark topic.' });
    } finally {
      setSavingAction(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Topic Header */}
      <header className="border-b border-[#E2ECFF] pb-8">
        <button
          type="button"
          onClick={() => navigate(`/subjects/${offeringId}/chapter/${chapterSlug}`)}
          className="focus-ring mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] transition hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>{chapter?.title || 'Chapter'}</span>
        </button>

        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="aroha-eyebrow tabular-nums">
              {chapter?.title || 'Chapter'} · Topic {(topic.displayOrder ?? 0) + 1}
              {topic.estimatedStudyMinutes ? ` · ${topic.estimatedStudyMinutes} min` : ''}
            </p>
            <h1 className="aroha-heading mt-2 text-3xl sm:text-4xl">{topic.title}</h1>
            {topic.description && (
              <p className="mt-3 text-base leading-relaxed text-[#475569]">{topic.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate(`/subjects/${offeringId}/chapter/${chapterSlug}/topic/${topicSlug}/pyqs`)}
              className="aroha-btn-secondary"
            >
              <FileText className="h-4 w-4 text-[#2563EB]" strokeWidth={1.75} aria-hidden="true" />
              <span>Practice PYQs</span>
            </button>
            <button
              type="button"
              onClick={handleBookmark}
              disabled={savingAction}
              className="aroha-btn-secondary"
            >
              <Bookmark className="h-4 w-4 text-[#475569]" strokeWidth={1.75} aria-hidden="true" />
              <span>Bookmark</span>
            </button>
            <button
              type="button"
              onClick={handleMarkComplete}
              disabled={savingAction || completed}
              className={completed ? 'aroha-btn-secondary border-[#2563EB] bg-[#EBF2FF] text-[#2563EB]' : 'aroha-btn-primary'}
            >
              {completed && <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
              <span>{completed ? 'Completed' : 'Mark complete'}</span>
            </button>
          </div>
        </div>

        {statusMessage && (
          <p role="status" className="mt-4 text-sm font-medium text-[#2563EB]">
            {statusMessage.text}
          </p>
        )}
      </header>

      {/* Airy 2-Column Reading Surface */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.55fr_0.85fr] lg:items-start">
        <article className="min-w-0">
          {topic.learningObjectives && topic.learningObjectives.length > 0 && (
            <div className="mb-6 rounded-2xl border border-[#E2ECFF] bg-[#F8FAFF] p-6">
              <h2 className="aroha-eyebrow mb-3">Learning Objectives</h2>
              <ul className="space-y-2 text-sm leading-relaxed text-[#475569]">
                {topic.learningObjectives.map((obj, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" aria-hidden="true" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {blocks.length === 0 ? (
            <div className="rounded-2xl border border-[#E2ECFF] bg-white p-8 text-center">
              <p className="font-medium text-[#0A1628]">No published theory yet</p>
              <p className="mt-2 text-sm text-[#475569]">
                This topic is published and available, but its theory text has not been published yet.
              </p>
            </div>
          ) : (
            <div>
              {blocks.map((block) => (
                <TheoryBlock key={`${block.order ?? 'x'}-${block.type}`} block={block} />
              ))}
            </div>
          )}
        </article>

        {/* Companion Diagram + Quick Recall Rail */}
        <aside className="space-y-6 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-[#E2ECFF] bg-white p-6">
            <p className="aroha-eyebrow mb-4">System Sketch</p>
            <div className="rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] p-4">
              <svg viewBox="0 0 260 110" className="h-auto w-full" fill="none" aria-hidden="true">
                <line x1="12" y1="42" x2="54" y2="42" stroke="#2563EB" strokeWidth="1.75" />
                <circle cx="66" cy="42" r="11" stroke="#2563EB" strokeWidth="1.75" fill="#EBF2FF" />
                <line x1="77" y1="42" x2="108" y2="42" stroke="#2563EB" strokeWidth="1.75" />
                <rect x="108" y="24" width="76" height="36" rx="8" stroke="#2563EB" strokeWidth="1.75" fill="#FFFFFF" />
                <text x="146" y="46" textAnchor="middle" fill="#0A1628" fontSize="11" fontFamily="Inter, sans-serif">
                  G(s)
                </text>
                <line x1="184" y1="42" x2="248" y2="42" stroke="#2563EB" strokeWidth="1.75" />
                <path d="M214 42V86H172" stroke="#93C5FD" strokeWidth="1.5" />
                <rect x="120" y="72" width="52" height="28" rx="6" stroke="#93C5FD" strokeWidth="1.5" fill="#FFFFFF" />
                <text x="146" y="90" textAnchor="middle" fill="#475569" fontSize="10" fontFamily="Inter, sans-serif">
                  H(s)
                </text>
                <path d="M120 86H66V53" stroke="#93C5FD" strokeWidth="1.5" />
              </svg>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#475569]">
              Closed-loop reference flow illustrating forward gain and feedback path structure.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2ECFF] bg-[#EBF2FF] p-6">
            <p className="aroha-eyebrow">Quick Recall</p>
            <p className="mt-2.5 text-sm leading-relaxed text-[#0A1628]">
              Review the key formula boxes above, then solve the linked previous-year questions to lock in exam recall.
            </p>
            <button
              type="button"
              onClick={() => navigate(`/subjects/${offeringId}/chapter/${chapterSlug}/topic/${topicSlug}/pyqs`)}
              className="aroha-btn-primary mt-5 w-full"
            >
              <span>Open linked PYQs</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </aside>
      </div>

      {/* Prev / Next Footer */}
      <nav
        aria-label="Topic navigation"
        className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E2ECFF] pt-8"
      >
        <button
          type="button"
          onClick={() =>
            prevTopic &&
            navigate(`/subjects/${offeringId}/chapter/${chapterSlug}/topic/${prevTopic.slug}`)
          }
          disabled={!prevTopic}
          className="aroha-btn-secondary"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>{prevTopic?.title || 'Previous'}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            nextTopic &&
            navigate(`/subjects/${offeringId}/chapter/${chapterSlug}/topic/${nextTopic.slug}`)
          }
          disabled={!nextTopic}
          className="aroha-btn-primary"
        >
          <span>{nextTopic?.title || 'Next'}</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}

export default StudentTopicReader;
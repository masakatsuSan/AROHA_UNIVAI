import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import TheoryBlock from '../components/TheoryBlock.jsx';
import { analytics } from '../analytics.js';

export function StudentTopicReader() {
  const { offeringId, chapterSlug, topicSlug } = useParams();
  const [topic, setTopic] = useState(null);
  const [chapter, setChapter] = useState(null);
  const [allTopics, setAllTopics] = useState([]);
  const [blocks, setBlocks] = useState([]);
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
          topicSlug,
        });
        if (!mounted) return;
        const resolved = chain.data;
        setChapter(resolved.chapter || null);
        setTopic(resolved.topic || null);

        const previewRes = await api.getTheoryContentPreview(resolved.topic._id);
        if (!mounted) return;
        const published = previewRes.data?.published;
        setBlocks(
          published && Array.isArray(published.blocks)
            ? [...published.blocks].sort((a, b) => (a.order || 0) - (b.order || 0))
            : []
        );
        analytics.track('topic_opened', {
          subjectOfferingId: offeringId,
          chapterId: resolved.chapter?._id,
          topicId: resolved.topic._id,
          topicSlug: resolved.topic.slug,
        });
        analytics.track('theory_section_viewed', {
          subjectOfferingId: offeringId,
          topicId: resolved.topic._id,
          sectionsViewed: blocks.length,
        });

        const catalogRes = await api.getStudentCatalog(offeringId);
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
  }, [offeringId, chapterSlug, topicSlug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-gray-600">Loading topic...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-gray-700 mb-1 font-medium">Topic not available</p>
        <p className="text-sm text-gray-500 mb-4">
          This topic may be unpublished, removed, or unavailable for your program. Drafts are never shown to students.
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

  if (!topic) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-gray-700 mb-1 font-medium">Topic not available</p>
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

  const index = allTopics.findIndex((t) => t._id === topic._id);
  const prevTopic = index > 0 ? allTopics[index - 1] : null;
  const nextTopic = index >= 0 && index < allTopics.length - 1 ? allTopics[index + 1] : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/subjects/${offeringId}/chapter/${chapterSlug}`)}
              className="text-sm text-gray-600 hover:text-gray-800"
            >
              ← Chapter
            </button>
            <div>
              <p className="text-sm text-gray-500">
                {chapter?.title} · Topic {topic.displayOrder + 1}
              </p>
              <h1 className="text-xl font-bold text-gray-900">{topic.title}</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        {topic.description && (
          <p className="text-gray-600 mb-6">{topic.description}</p>
        )}
        {topic.learningObjectives && topic.learningObjectives.length > 0 && (
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-6 mb-6">
            <h2 className="font-bold text-blue-900 mb-3">Learning Objectives</h2>
            <ul className="list-disc list-inside text-blue-700 space-y-1">
              {topic.learningObjectives.map((obj, i) => (
                <li key={i}>{obj}</li>
              ))}
            </ul>
          </div>
        )}
{blocks.length === 0 ? (
          <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
            <p className="text-gray-700 font-medium">No published theory yet</p>
            <p className="mt-1 text-sm text-gray-600">
              This topic is published and available, but its theory text has not been published yet.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {blocks.map((block) => (
              <TheoryBlock key={`${block.order ?? 'x'}-${block.type}`} block={block} />
            ))}
          </div>
        )}
      </main>

      <nav className="max-w-3xl mx-auto px-6 pb-12 flex justify-between gap-3">
        <button
          onClick={() =>
            prevTopic &&
            navigate(
              `/subjects/${offeringId}/chapter/${chapterSlug}/topic/${prevTopic.slug}`
            )
          }
          disabled={!prevTopic}
          className="px-4 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          ← {prevTopic?.title || 'Previous'}
        </button>
        <button
          onClick={() =>
            nextTopic &&
            navigate(
              `/subjects/${offeringId}/chapter/${chapterSlug}/topic/${nextTopic.slug}`
            )
          }
          disabled={!nextTopic}
          className="px-4 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {nextTopic?.title || 'Next'} →
        </button>
      </nav>
    </div>
  );
}

export default StudentTopicReader;
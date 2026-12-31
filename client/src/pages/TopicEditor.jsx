import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { api } from '../api.js';

export function TopicEditor() {
  const { topicId } = useParams();
  const { pathname } = useLocation();
  const basePath = pathname.startsWith('/super-admin') ? '/super-admin' : '/ops';
  const [searchParams] = useSearchParams();
  const chapterId = searchParams.get('chapterId');
  const isEditing = topicId !== 'new';
  
  const [topic, setTopic] = useState({
    title: '',
    slug: '',
    description: '',
    learningObjectives: [],
    prerequisiteTopicIds: [],
    estimatedStudyMinutes: '',
    status: 'draft',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isEditing) {
      let mounted = true;
      const load = async () => {
        try {
          const res = await api.getTopic(topicId);
          if (!mounted) return;
          const t = res.data?.topic || res.data;
          setTopic({
            title: t.title || '',
            slug: t.slug || '',
            description: t.description || '',
            learningObjectives: t.learningObjectives || [],
            prerequisiteTopicIds: t.prerequisiteTopicIds || [],
            estimatedStudyMinutes: t.estimatedStudyMinutes?.toString() || '',
            status: t.status || 'draft',
          });
        } catch (err) {
          if (mounted) setError(err.message);
        }
      };
      load();
      return () => { mounted = false; };
    } else if (chapterId) {
      // Pre-fill for new topics
      let mounted = true;
      const loadTopics = async () => {
        try {
          await api.listTopics({ chapterId });
          if (!mounted) return;
          // Display order is computed by the server; nothing to do here.
        } catch (err) {
          console.error('Failed to load topics:', err);
        }
      };
      loadTopics();
      return () => { mounted = false; };
    }
  }, [topicId, chapterId, isEditing]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const body = {
        title: topic.title,
        slug: topic.slug,
        description: topic.description,
        learningObjectives: topic.learningObjectives,
        prerequisiteTopicIds: topic.prerequisiteTopicIds,
        estimatedStudyMinutes: topic.estimatedStudyMinutes
          ? parseInt(topic.estimatedStudyMinutes, 10)
          : undefined,
        status: topic.status,
      };
      
      if (isEditing) {
        await api.updateTopic(topicId, body);
      } else {
        if (!chapterId) {
          throw new Error('Chapter ID is required');
        }
        const chRes = await api.getChapter(chapterId);
        const parentChapter = chRes.data?.chapter || chRes.data;
        body.chapterId = chapterId;
        if (parentChapter?.subjectId) body.subjectId = parentChapter.subjectId;
        if (parentChapter?.unitId) body.unitId = parentChapter.unitId;
        await api.createTopic(body);
      }
      navigate(-1);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2ECFF] pb-5">
        <div>
          <p className="aroha-eyebrow">Topic Details</p>
          <h1 className="aroha-heading mt-1 text-2xl sm:text-3xl">
            {isEditing ? 'Edit Topic' : 'Create Topic'}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {isEditing ? 'Modify topic metadata and learning objectives' : 'Add a topic to this chapter'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {isEditing && (
            <button
              type="button"
              onClick={() => navigate(`${basePath}/topics/${topicId}/content`)}
              className="aroha-btn-primary py-2 text-xs"
            >
              Edit Theory Content
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="aroha-btn-secondary py-2 text-xs"
          >
            Back
          </button>
        </div>
      </header>

      <div>
        {error && (
          <div className="p-4 bg-[#EBF2FF] ring-1 ring-[#2563EB]/25 text-[#0A1628] text-sm rounded-2xl mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="rounded-[24px] bg-white shadow-glass p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Title *</label>
              <input
                type="text"
                required
                value={topic.title}
                onChange={(e) => setTopic({ ...topic, title: e.target.value })}
                className="aroha-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Slug *</label>
              <input
                type="text"
                required
                value={topic.slug}
                onChange={(e) => setTopic({ ...topic, slug: e.target.value })}
                className="aroha-input"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Description</label>
              <textarea
                rows={3}
                value={topic.description || ''}
                onChange={(e) => setTopic({ ...topic, description: e.target.value })}
                className="aroha-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Status</label>
              <select
                value={topic.status}
                onChange={(e) => setTopic({ ...topic, status: e.target.value })}
                className="aroha-input"
              >
                <option value="draft">Draft</option>
                <option value="in_review">In Review</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Estimated Study Minutes</label>
              <input
                type="number"
                value={topic.estimatedStudyMinutes || ''}
                onChange={(e) => setTopic({ ...topic, estimatedStudyMinutes: e.target.value })}
                className="aroha-input tabular-nums"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Learning Objectives (comma separated)</label>
              <input
                type="text"
                value={topic.learningObjectives.join(', ')}
                onChange={(e) =>
                  setTopic({
                    ...topic,
                    learningObjectives: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="aroha-input"
                placeholder="e.g. Understand Ohm's Law, Calculate resistance"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Prerequisite Topic IDs (comma separated)</label>
              <input
                type="text"
                value={topic.prerequisiteTopicIds.join(', ')}
                onChange={(e) =>
                  setTopic({
                    ...topic,
                    prerequisiteTopicIds: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="aroha-input"
                placeholder="e.g. topic-id-1, topic-id-2"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="aroha-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="aroha-btn-primary"
            >
              {saving ? 'Saving...' : (isEditing ? 'Update Topic' : 'Create Topic')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TopicEditor;
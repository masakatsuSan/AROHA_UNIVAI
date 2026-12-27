import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';

export function TopicEditor() {
  const { topicId } = useParams();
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
        body.chapterId = chapterId;
        await api.createTopic(body);
      }
      if (isEditing) {
        navigate(`/ops/subjects/${topic.subjectOfferingId}`);
      } else {
        navigate(`/ops/subjects/${chapterId}`);
      }
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {isEditing ? 'Edit Topic' : 'Create Topic'}
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              {isEditing ? 'Modify topic details' : 'Add a topic to chapter'}
            </p>
          </div>
          <button
            onClick={() => navigate(`/ops/subjects/${chapterId}`)}
            className="text-sm text-gray-600 hover:text-gray-800 underline"
          >
            Cancel
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
              <input
                type="text"
                required
                value={topic.title}
                onChange={(e) => setTopic({ ...topic, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Slug *</label>
              <input
                type="text"
                required
                value={topic.slug}
                onChange={(e) => setTopic({ ...topic, slug: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <textarea
                rows={3}
                value={topic.description || ''}
                onChange={(e) => setTopic({ ...topic, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select
                value={topic.status}
                onChange={(e) => setTopic({ ...topic, status: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="draft">Draft</option>
                <option value="in_review">In Review</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Estimated Study Minutes</label>
              <input
                type="number"
                value={topic.estimatedStudyMinutes || ''}
                onChange={(e) => setTopic({ ...topic, estimatedStudyMinutes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Learning Objectives (comma separated)</label>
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                placeholder="e.g. Understand Ohm's Law, Calculate resistance"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Prerequisite Topic IDs (comma separated)</label>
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                placeholder="e.g. topic-id-1, topic-id-2"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6">
            <button
              type="button"
              onClick={() => navigate(`/ops/subjects/${chapterId}`)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-md text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium disabled:opacity-50"
            >
              {saving ? 'Saving...' : (isEditing ? 'Update Topic' : 'Create Topic')}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default TopicEditor;
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export function TopicReader() {
  const { topicSlug } = useParams();
  const [topic, setTopic] = useState(null);
  const [chapter, setChapter] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.getTopic(topicSlug).then((res) => {
      const t = res.data.topic || {};
      setTopic(t);
      api.getChapter(t.unitId || '').then((cRes) => {
        setChapter(cRes.data.chapter || null);
        setLoading(false);
      }).catch(() => setLoading(false));
    }).catch(() => setLoading(false));
  }, [topicSlug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading topic...</p>
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="p-8 bg-red-50 border border-red-200 text-red-800 rounded-lg max-w-md text-center">
          <h2 className="font-semibold mb-2">Topic not found</h2>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 text-sm text-blue-600 underline"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="text-sm text-gray-600 hover:text-gray-800"
            >
              ← Back
            </button>
            <div>
              <span className="text-sm font-medium text-gray-600">Chapter {chapter?.displayOrder + 1}</span>
              <h1 className="text-xl font-bold text-gray-900">{topic.title}</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-2 text-xs mb-3">
              <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-[10px] uppercase font-semibold tracking-wide">
                Topic {topic.displayOrder + 1}
              </span>
              <span className="text-gray-500">• Theory</span>
              <span className="text-gray-400">{topic.estimatedStudyMinutes} min read</span>
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">{topic.title}</h2>
            <p className="text-gray-600 max-w-2xl">
              {topic.description || 'No description available.'}
            </p>
          </div>

          <div className="p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Theory</h3>
            <div className="prose prose-lg text-gray-700 max-w-none">
              {topic.content || '<p>No theory content available yet.</p>'}
            </div>
          </div>

          {topic.learningObjectives && topic.learningObjectives.length > 0 && (
            <div className="p-6 bg-blue-50 border border-blue-100 rounded-lg mt-6">
              <h3 className="font-bold text-blue-900 mb-3">Learning Objectives</h3>
              <ul className="list-disc list-inside text-blue-700 space-y-1">
                {topic.learningObjectives.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default TopicReader;

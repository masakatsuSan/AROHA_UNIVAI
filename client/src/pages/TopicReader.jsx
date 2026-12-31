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
      <div className="min-h-screen bg-[#F6F9FF] flex items-center justify-center">
        <p className="text-sm text-[#475569]">Loading topic...</p>
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="min-h-screen bg-[#F6F9FF] flex items-center justify-center px-4">
        <div className="aroha-card p-8 max-w-md text-center">
          <h2 className="font-display text-xl font-semibold text-[#0A1628] mb-2">Topic not found</h2>
          <p className="text-sm text-[#475569]">This topic may have been moved or is not yet published.</p>
          <button
            onClick={() => navigate(-1)}
            className="aroha-btn-primary mt-5"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F9FF]">
      <header className="bg-white/90 backdrop-blur-md border-b border-[#E2ECFF]/70 px-6 py-4">
        <div className="flex justify-between items-center max-w-4xl mx-auto">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="focus-ring rounded-full bg-[#F4F7FF] px-3.5 py-1.5 text-xs font-medium text-[#475569] transition hover:bg-[#EBF2FF] hover:text-[#0A1628]"
            >
              ← Back
            </button>
            <div>
              <span className="text-xs font-medium text-[#475569]">Chapter {chapter?.displayOrder + 1}</span>
              <h1 className="font-display text-xl font-semibold text-[#0A1628]">{topic.title}</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="rounded-[24px] bg-white shadow-glass overflow-hidden">
          <div className="p-6 sm:p-8 border-b border-[#EBF2FF]">
            <div className="flex items-center gap-2 text-xs mb-3">
              <span className="rounded-full bg-[#EBF2FF] text-[#2563EB] px-2.5 py-0.5 text-[10px] uppercase font-semibold tracking-[0.08em]">
                Topic {topic.displayOrder + 1}
              </span>
              <span className="text-[#475569]">• Theory</span>
              <span className="text-[#94A3B8] tabular-nums">{topic.estimatedStudyMinutes} min read</span>
            </div>
            <h2 className="aroha-heading text-3xl mb-3">{topic.title}</h2>
            <p className="text-sm text-[#475569] max-w-2xl leading-relaxed">
              {topic.description || 'No description available.'}
            </p>
          </div>

          <div className="p-6 sm:p-8">
            <h3 className="text-base font-semibold text-[#0A1628] mb-3">Theory</h3>
            <div className="prose prose-sm sm:prose-base text-[#475569] max-w-none">
              {topic.content || '<p>No theory content available yet.</p>'}
            </div>

            {topic.learningObjectives && topic.learningObjectives.length > 0 && (
              <div className="p-5 bg-[#EBF2FF]/70 rounded-2xl mt-7">
                <h3 className="text-sm font-semibold text-[#0A1628] mb-2.5">Learning Objectives</h3>
                <ul className="list-disc list-inside text-sm text-[#475569] space-y-1">
                  {topic.learningObjectives.map((obj, i) => (
                    <li key={i}>{obj}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default TopicReader;

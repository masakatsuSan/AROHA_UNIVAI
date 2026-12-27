import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export function ProgressPage() {
  const [offerings, setOfferings] = useState([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadOfferings() {
      try {
        const res = await api.listApplicableSubjectOfferings();
        if (!mounted) return;
        const items = res.data?.items || [];
        setOfferings(items);
        if (items.length > 0 && !selectedOfferingId) {
          setSelectedOfferingId(items[0]._id);
        }
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadOfferings();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedOfferingId) return;
    let mounted = true;
    async function loadProgress() {
      try {
        const res = await api.getProgress(selectedOfferingId);
        if (!mounted) return;
        setProgress(res.data || { topics: [], lastLocation: {} });
      } catch (err) {
        if (mounted) setError(err.message);
      }
    }
    loadProgress();
    return () => { mounted = false; };
  }, [selectedOfferingId]);

  if (loading && !offerings.length) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-gray-600">Loading progress...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-red-600 mb-2">Could not load progress</p>
        <p className="text-sm text-gray-600">{error}</p>
      </div>
    );
  }

  if (offerings.length === 0) {
    return (
      <div className="p-12 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-gray-700 font-medium text-lg mb-2">No subjects available</p>
        <p className="text-sm text-gray-600 mb-6">
          Complete your academic profile to see your applicable subjects and track progress.
        </p>
        <Link
          to="/app/onboarding"
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium"
        >
          Complete Profile
        </Link>
      </div>
    );
  }

  const completedTopics = progress?.topics?.filter(t => t.status === 'completed') || [];
  const inProgressTopics = progress?.topics?.filter(t => t.status === 'in_progress') || [];
  const notStartedTopics = progress?.topics?.filter(t => t.status === 'not_started') || [];
  const totalTopics = (completedTopics.length + inProgressTopics.length + notStartedTopics.length);
  const completionPercentage = totalTopics > 0 ? Math.round((completedTopics.length / totalTopics) * 100) : 0;

  return (
    <div className="space-y-6">
      <section aria-labelledby="heading-progress">
        <h2 id="heading-progress" className="text-2xl font-semibold text-gray-900">
          My Progress
        </h2>
        <p className="mt-1 text-gray-600">
          Track your learning journey across subjects and topics.
        </p>
      </section>

      <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Select Subject</label>
        <select
          value={selectedOfferingId || ''}
          onChange={(e) => setSelectedOfferingId(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
        >
          {offerings.map((offering) => (
            <option key={offering._id} value={offering._id}>
              {offering.subjectId?.title || 'Subject'} {offering.semesterNumber ? ` (Sem ${offering.semesterNumber})` : ''}
            </option>
          ))}
        </select>
      </div>

      {progress && (
        <>
          <section aria-labelledby="heading-overview" className="space-y-4">
            <h3 id="heading-overview" className="text-lg font-semibold text-gray-900">
              Subject Overview
            </h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="p-4 bg-white border border-gray-200 rounded-lg text-center">
                <p className="text-3xl font-bold text-blue-600">{completionPercentage}%</p>
                <p className="text-sm text-gray-600">Overall Completion</p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-lg text-center">
                <p className="text-3xl font-bold text-green-600">{completedTopics.length}</p>
                <p className="text-sm text-gray-600">Completed Topics</p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-lg text-center">
                <p className="text-3xl font-bold text-amber-600">{inProgressTopics.length}</p>
                <p className="text-sm text-gray-600">In Progress</p>
              </div>
            </div>

            <div className="p-4 bg-white border border-gray-200 rounded-lg">
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all"
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-gray-600 text-center">
                {completedTopics.length} of {totalTopics} topics completed
              </p>
            </div>
          </section>

          <section aria-labelledby="heading-recent" className="space-y-4">
            <h3 id="heading-recent" className="text-lg font-semibold text-gray-900">
              Recently Studied
            </h3>
            {completedTopics.length === 0 && inProgressTopics.length === 0 ? (
              <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
                <p className="text-gray-600 mb-1">No recent activity</p>
                <p className="text-sm text-gray-500">
                  Start learning topics to see your progress here.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {[...completedTopics, ...inProgressTopics]
                  .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0))
                  .slice(0, 10)
                  .map((topic) => (
                    <Link
                      key={topic.topicId}
                      to={`/subjects/${selectedOfferingId}/chapter/${topic.chapterSlug}/topic/${topic.slug}`}
                      className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-sm transition"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-2 h-2 rounded-full ${
                          topic.status === 'completed' ? 'bg-green-500' : 'bg-amber-500'
                        }`} />
                        <div>
                          <p className="font-medium text-gray-900">
                            {topic.topicTitle || 'Topic'}
                          </p>
                          <p className="text-sm text-gray-500">
                            {topic.status === 'completed' ? 'Completed' : 'In Progress'}
                            {topic.completedAt && ` · ${new Date(topic.completedAt).toLocaleDateString()}`}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm text-gray-400">→</span>
                    </Link>
                  ))}
              </div>
            )}
          </section>

          <section aria-labelledby="heading-topics" className="space-y-4">
            <h3 id="heading-topics" className="text-lg font-semibold text-gray-900">
              All Topics
            </h3>
            <div className="space-y-2">
              {completedTopics.map((topic) => (
                <Link
                  key={topic.topicId}
                  to={`/subjects/${selectedOfferingId}/chapter/${topic.chapterSlug}/topic/${topic.slug}`}
                  className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-sm transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="font-medium text-gray-900">{topic.topicTitle || 'Topic'}</span>
                    <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded">Completed</span>
                  </div>
                  <span className="text-sm text-gray-400">→</span>
                </Link>
              ))}
              {inProgressTopics.map((topic) => (
                <Link
                  key={topic.topicId}
                  to={`/subjects/${selectedOfferingId}/chapter/${topic.chapterSlug}/topic/${topic.slug}`}
                  className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-sm transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="font-medium text-gray-900">{topic.topicTitle || 'Topic'}</span>
                    <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded">In Progress</span>
                  </div>
                  <span className="text-sm text-gray-400">→</span>
                </Link>
              ))}
              {notStartedTopics.map((topic) => (
                <Link
                  key={topic.topicId}
                  to={`/subjects/${selectedOfferingId}/chapter/${topic.chapterSlug}/topic/${topic.slug}`}
                  className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-sm transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-gray-300" />
                    <span className="font-medium text-gray-900">{topic.topicTitle || 'Topic'}</span>
                    <span className="text-xs text-gray-500 bg-gray-50 px-2 py-0.5 rounded">Not Started</span>
                  </div>
                  <span className="text-sm text-gray-400">→</span>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default ProgressPage;
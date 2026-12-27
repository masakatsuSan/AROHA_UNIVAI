import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../contexts/AuthContext.jsx';

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [offerings, setOfferings] = useState([]);
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [profileRes, offeringsRes, resumeRes] = await Promise.all([
          api.getOnboardingProfile(),
          api.listApplicableSubjectOfferings(),
          api.getResume(),
        ]);
        if (!mounted) return;
        setProfile(profileRes?.data?.profile || null);
        setOfferings(offeringsRes?.data?.items || []);
        setResume(resumeRes?.data?.resume || null);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-gray-600">Loading your dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-red-600 mb-2">Could not load your dashboard</p>
        <p className="text-sm text-gray-600">{error}</p>
      </div>
    );
  }

  const isOnboarded = profile?.status === 'completed';

  return (
    <div className="space-y-8">
      <section aria-labelledby="heading-home">
        <h2 id="heading-home" className="text-2xl font-semibold text-gray-900">
          Welcome back, {user?.email?.split('@')[0] || 'Student'}
        </h2>
        <p className="mt-1 text-gray-600">
          {isOnboarded
            ? 'You are all set. Continue learning with your subjects.'
            : 'Complete your academic profile to unlock your subjects.'}
        </p>
      </section>

      {!isOnboarded && (
        <section aria-labelledby="heading-onboarding" className="p-6 bg-white border border-blue-200 rounded-lg">
          <h3 id="heading-onboarding" className="text-lg font-semibold text-blue-900 mb-2">
            Academic profile needed
          </h3>
          <p className="text-sm text-blue-800 mb-4">
            Tell us your college, programme, branch, batch, curriculum and semester so we can show you
            applicable subjects.
          </p>
          <button
            onClick={() => navigate('/subjects')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium"
          >
            Complete onboarding
          </button>
        </section>
      )}

      <section aria-labelledby="heading-resume">
        <div className="flex items-center justify-between mb-3">
          <h3 id="heading-resume" className="text-lg font-semibold text-gray-900">
            Continue learning
          </h3>
        </div>
        {resume ? (
          <div className="p-5 bg-white border border-gray-200 rounded-lg shadow-sm">
            <p className="text-sm text-gray-500">Pick up where you left off</p>
            <Link
              to={`/subjects/${resume.subjectOfferingId}/chapter/${resume.chapterSlug}/topic/${resume.topicSlug}`}
              className="mt-1 block text-lg font-medium text-gray-900 hover:text-blue-700"
            >
              {resume.topicTitle || 'Resume topic'}
            </Link>
            <p className="mt-1 text-sm text-gray-600">Continue where you left off</p>
            <Link
              to={`/subjects/${resume.subjectOfferingId}/chapter/${resume.chapterSlug}/topic/${resume.topicSlug}`}
              className="mt-3 inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium"
            >
              Resume
            </Link>
          </div>
        ) : offerings.length === 0 ? (
          <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
            <p className="text-gray-600 mb-1">No available subjects yet</p>
            <p className="text-sm text-gray-500">
              {isOnboarded
                ? 'Your profile is complete. Check back later or contact your administrator.'
                : 'Complete your academic profile to see your applicable subjects.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {offerings.slice(0, 3).map((so) => (
              <Link
                key={so._id}
                to={`/subjects/${so._id}`}
                className="p-4 bg-white border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-sm transition"
              >
                <h4 className="font-medium text-gray-900">
                  {so.subjectId?.title || 'Subject'}
                </h4>
                <p className="mt-1 text-sm text-gray-600">
                  {so.semesterNumber ? `Semester ${so.semesterNumber}` : 'See details'}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default HomePage;

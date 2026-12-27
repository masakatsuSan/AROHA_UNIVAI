import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export function SubjectCatalogue() {
  const [offerings, setOfferings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await api.listApplicableSubjectOfferings();
        if (!mounted) return;
        setOfferings(res.data?.items || []);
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
        <p className="text-gray-600">Loading your subjects...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-red-600 mb-2">Could not load your subjects</p>
        <p className="text-sm text-gray-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section aria-labelledby="heading-subjects">
        <h2 id="heading-subjects" className="text-2xl font-semibold text-gray-900">
          My Subjects
        </h2>
        <p className="mt-1 text-gray-600">
          Subjects applicable to your academic profile.
        </p>
      </section>

      {offerings.length === 0 ? (
        <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
          <p className="text-gray-600 mb-1">No subjects available</p>
          <p className="text-sm text-gray-500">
            Your academic profile does not match any currently applicable subject offerings.
            Please complete your onboarding or check with your administrator.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {offerings.map((so) => {
            const subjectTitle = so.subjectId?.title || 'Subject';
            const code = so.subjectId?.subjectCode || '';
            return (
              <Link
                key={so._id}
                to={`/subjects/${so._id}`}
                className="p-4 bg-white border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-sm transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium text-gray-900">{subjectTitle}</h3>
                  {code && (
                    <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                      {code}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  {so.semesterNumber ? `Semester ${so.semesterNumber}` : 'See details'}
                </p>
                {so.availabilityScope && (
                  <p className="mt-1 text-xs text-gray-500 capitalize">
                    {so.availabilityScope.replace(/_/g, ' ')}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SubjectCatalogue;

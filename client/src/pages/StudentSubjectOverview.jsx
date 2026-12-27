import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export function StudentSubjectOverview() {
  const { offeringId } = useParams();
  const [subject, setSubject] = useState(null);
  const [tree, setTree] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [subjectRes, treeRes] = await Promise.all([
          api.getSubjectOffering(offeringId),
          api.getUnitTree(offeringId),
        ]);
        if (!mounted) return;
        setSubject(subjectRes.data?.subjectOffering || null);
        setTree(treeRes.data?.tree || []);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [offeringId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-gray-600">Loading subject...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-red-600 mb-2">Could not load subject</p>
        <p className="text-sm text-gray-600">{error}</p>
      </div>
    );
  }

  if (!subject) {
    return (
      <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
        <p className="text-gray-600 mb-1">Subject not found</p>
        <p className="text-sm text-gray-500">
          The subject you requested does not exist or is not available.
        </p>
      </div>
    );
  }

  const subjectTitle = subject.subjectId?.title || 'Subject';
  const code = subject.subjectId?.subjectCode || '';

  return (
    <div className="space-y-6">
      <section aria-labelledby="heading-subject">
        <button
          onClick={() => navigate('/subjects')}
          className="text-sm text-gray-600 hover:text-gray-800 mb-2"
        >
          ← Back to subjects
        </button>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="heading-subject" className="text-2xl font-semibold text-gray-900">
              {subjectTitle}
            </h2>
            {code && <p className="text-sm text-gray-500 mt-1">{code}</p>}
          </div>
          {subject.semesterNumber && (
            <span className="text-xs inline-block px-2 py-1 bg-gray-100 text-gray-600 rounded">
              Semester {subject.semesterNumber}
            </span>
          )}
        </div>
      </section>

      <section aria-labelledby="heading-units">
        <h3 id="heading-units" className="text-lg font-semibold text-gray-900 mb-3">
          Units
        </h3>
        {tree.length === 0 ? (
          <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
            <p className="text-gray-600 mb-1">No units available</p>
            <p className="text-sm text-gray-500">
              This subject does not have units yet. Please check back later.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {tree.map((unit) => (
              <div key={unit._id} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono text-gray-500">Unit {unit.unitNumber}</span>
                    <h4 className="font-semibold text-gray-900">{unit.title}</h4>
                  </div>
                  {unit.description && (
                    <p className="text-sm text-gray-600 mt-1">{unit.description}</p>
                  )}
                </div>
                <div className="px-4 py-3">
                  {unit.chapters.length === 0 ? (
                    <p className="text-sm text-gray-500">No chapters in this unit.</p>
                  ) : (
                    <ul className="space-y-2">
                      {unit.chapters.map((chapter) => (
                        <li
                          key={chapter._id}
                          className="px-3 py-2 bg-gray-50 border border-gray-100 rounded"
                        >
                          <button
                            onClick={() => navigate(`/subjects/${offeringId}/chapter/${chapter.slug}`)}
                            className="w-full text-left hover:bg-gray-100 rounded px-1 py-1 -mx-1"
                          >
                            <span className="text-sm text-gray-500">
                              {chapter.displayOrder + 1}.
                            </span>{' '}
                            <span className="font-medium text-gray-800">{chapter.title}</span>
                            <span className="text-sm text-gray-500 ml-2">
                              ({chapter.topics.length} topics)
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default StudentSubjectOverview;

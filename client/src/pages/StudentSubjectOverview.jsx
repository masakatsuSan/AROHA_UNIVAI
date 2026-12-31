import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { api } from '../api.js';
import { guestApi } from '../lib/guestCatalogue.js';
import { useAuth } from '../contexts/AuthContext.jsx';

export function StudentSubjectOverview() {
  const { offeringId } = useParams();
  const { user } = useAuth();
  const [subject, setSubject] = useState(null);
  const [tree, setTree] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const client = user ? api : guestApi;
        const [subjectRes, treeRes] = await Promise.all([
          client.getSubjectOffering(offeringId),
          client.getUnitTree(offeringId),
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
  }, [offeringId, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[#475569]">Loading subject...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="font-medium text-[#0A1628]">Could not load subject</p>
        <p className="mt-2 text-sm text-[#475569]">{error}</p>
      </div>
    );
  }

  if (!subject) {
    return (
      <div className="aroha-card-sm p-8 text-center">
        <p className="font-medium text-[#0A1628]">Subject not found</p>
        <p className="mt-2 text-sm text-[#475569]">
          The subject you requested does not exist or is not available.
        </p>
      </div>
    );
  }

  const subjectTitle = subject.subjectId?.title || 'Subject';
  const code = subject.subjectId?.subjectCode || '';

  return (
    <div className="space-y-10">
      <section aria-labelledby="heading-subject" className="border-b border-[#E2ECFF] pb-8">
        <button
          type="button"
          onClick={() => navigate('/subjects')}
          className="focus-ring mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] transition hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to subjects</span>
        </button>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="aroha-eyebrow tabular-nums">
              {code || 'MAKAUT'}
              {subject.semesterNumber ? ` · Semester ${subject.semesterNumber}` : ''}
            </p>
            <h2 id="heading-subject" className="aroha-heading mt-2 text-3xl sm:text-4xl">
              {subjectTitle}
            </h2>
          </div>
        </div>
      </section>

      <section aria-labelledby="heading-units" className="space-y-8">
        <h3 id="heading-units" className="aroha-eyebrow">
          Units &amp; Chapters
        </h3>

        {tree.length === 0 ? (
          <div className="rounded-2xl border border-[#E2ECFF] bg-white p-10 text-center">
            <p className="font-medium text-[#0A1628]">No units available</p>
            <p className="mt-2 text-sm text-[#475569]">
              This subject does not have units yet. Please check back later.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {tree.map((unit) => (
              <div key={unit._id} className="aroha-card-sm overflow-hidden">
                <div className="border-b border-[#E2ECFF] bg-[#F8FAFF] px-6 py-5">
                  <p className="aroha-eyebrow tabular-nums">Unit {unit.unitNumber}</p>
                  <h4 className="aroha-heading mt-1.5 text-2xl">{unit.title}</h4>
                  {unit.description && (
                    <p className="mt-2 text-sm text-[#475569]">{unit.description}</p>
                  )}
                </div>

                {unit.chapters.length === 0 ? (
                  <p className="px-6 py-5 text-sm text-[#475569]">No chapters in this unit.</p>
                ) : (
                  <ul className="divide-y divide-[#E2ECFF]">
                    {unit.chapters.map((chapter) => (
                      <li key={chapter._id}>
                        <button
                          type="button"
                          onClick={() => navigate(`/subjects/${offeringId}/chapter/${chapter.slug}`)}
                          className="group flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition hover:bg-[#F8FAFF]"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#0A1628] transition group-hover:text-[#2563EB]">
                              <span className="mr-2 tabular-nums text-[#94A3B8]">
                                {String(chapter.displayOrder + 1).padStart(2, '0')}
                              </span>
                              {chapter.title}
                            </p>
                            {chapter.description && (
                              <p className="mt-1 truncate text-xs text-[#475569]">{chapter.description}</p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-3 text-xs text-[#475569] tabular-nums">
                            <span>{chapter.topics.length} topics</span>
                            <ArrowRight
                              className="h-4 w-4 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:text-[#2563EB]"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default StudentSubjectOverview;

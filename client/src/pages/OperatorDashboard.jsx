import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, FileText, CheckCircle2, AlertCircle, Upload, Plus } from 'lucide-react';
import { api } from '../api.js';

export function OperatorDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      api.getDepartmentDashboard(),
      api.listAssignments().catch(() => ({ data: { assignments: [] } })),
    ])
      .then(([dashRes, assignRes]) => {
        if (!mounted) return;
        const dash = dashRes?.data || null;
        setDashboard(dash);
        const dashSubjects = dash?.subjects || [];
        if (dashSubjects.length > 0) {
          setSubjects(dashSubjects);
        } else {
          const assigned = (assignRes?.data?.assignments || []).map((a) => ({
            _id: typeof a.subjectId === 'object' && a.subjectId !== null ? a.subjectId._id : a.subjectId,
            title: a.subjectName || a.subjectId?.title || a.subject?.title || 'Assigned Subject',
            subjectCode: a.subjectCode || a.subjectId?.subjectCode || a.subject?.subjectCode || '',
            status: a.subjectId?.status || 'draft',
          }));
          setSubjects(assigned);
        }
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Could not load department dashboard.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const dept = dashboard?.department;
  const metrics = dashboard?.metrics;

  const metricCards = metrics
    ? [
        { label: 'Subjects', value: metrics.subjects },
        { label: 'Units', value: metrics.units },
        { label: 'Chapters', value: metrics.chapters },
        { label: 'Topics', value: metrics.topics },
        { label: 'Published Theory', value: metrics.publishedContent },
        { label: 'Drafts', value: metrics.drafts },
        { label: 'In Review', value: metrics.pendingApproval },
        { label: 'Changes Needed', value: metrics.rejectedContent },
        { label: 'Published PYQs', value: metrics.publishedPyqs },
        { label: 'Total PYQs', value: metrics.totalPyqs },
      ]
    : [];

  const workflowSteps = [
    {
      step: '1',
      title: 'Create or Import',
      description: 'Push draft subjects, units & syllabus CSV/JSON',
      count: metrics?.subjects ?? 0,
      to: '/ops/subjects',
    },
    {
      step: '2',
      title: 'Author & Map',
      description: 'Add chapters, topics, theory blocks & PYQs',
      count: metrics?.drafts ?? 0,
      to: '/ops/pyqs',
    },
    {
      step: '3',
      title: 'Review Queue',
      description: 'Verify sources & track Super Admin approval',
      count: metrics?.pendingApproval ?? 0,
      to: '/ops/review-queue',
    },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2ECFF] pb-6">
        <div>
          <p className="aroha-eyebrow">
            {dept ? `${dept.code} · Department Overview` : 'Department Overview'}
          </p>
          <h1 className="aroha-heading mt-2 text-3xl sm:text-4xl">
            {dept ? dept.name : 'My Assigned Workspace'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#475569]">
            {dept
              ? `Create draft ${dept.code} subjects, upload unit outlines, author theory, and map PYQs right inside this workspace. Super Admin reviews and publishes content live to students.`
              : 'Your department has not been assigned yet. Contact your Super Admin to link your branch scope.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/ops/import" className="aroha-btn-secondary py-2 text-xs">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bulk Import</span>
          </Link>
          <Link to="/ops/pyqs" className="aroha-btn-secondary py-2 text-xs">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Manage PYQs</span>
          </Link>
          <Link to="/ops/subjects" className="aroha-btn-primary py-2 text-xs">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Subjects & Units</span>
          </Link>
        </div>
      </header>

      {loading ? (
        <div className="aroha-card-sm p-12 text-center text-sm text-[#475569]">
          Loading department metrics and subjects...
        </div>
      ) : error ? (
        <div role="alert" className="aroha-card-sm bg-[#EBF2FF] p-6 text-sm text-[#0A1628] ring-1 ring-[#2563EB]/25">
          {error}
        </div>
      ) : (
        <>
          <section aria-label="Publishing status pipeline" className="grid gap-4 md:grid-cols-3">
            {workflowSteps.map((item) => (
              <Link
                key={item.step}
                to={item.to}
                className="aroha-card-sm group flex items-center justify-between gap-4 p-5 transition hover:shadow-[0_14px_34px_-16px_rgba(37,99,235,0.2)]"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EBF2FF] text-xs font-semibold text-[#2563EB]">
                    {item.step}
                  </span>
                  <div>
                    <p className="font-sans text-sm font-semibold text-[#0A1628] group-hover:text-[#2563EB]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#475569]">{item.description}</p>
                  </div>
                </div>
                <span className="font-display text-2xl font-semibold tabular-nums text-[#0A1628]">
                  {item.count}
                </span>
              </Link>
            ))}
          </section>

          {metricCards.length > 0 && (
            <section aria-labelledby="heading-dept-metrics" className="grid gap-4 sm:grid-cols-2 md:grid-cols-5">
              {metricCards.map((item) => (
                <div key={item.label} className="aroha-card-sm p-4">
                  <p className="text-xs font-medium text-[#475569]">{item.label}</p>
                  <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-[#0A1628]">
                    {item.value}
                  </p>
                </div>
              ))}
            </section>
          )}

          <section aria-labelledby="heading-dept-subjects" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="heading-dept-subjects" className="aroha-heading text-2xl">
                Subjects & Unit Workspaces ({subjects.length})
              </h2>
              <Link
                to="/ops/subjects"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
              >
                <span>Open all subjects</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {subjects.length === 0 ? (
              <div className="aroha-card-sm p-10 text-center">
                <AlertCircle className="mx-auto h-6 w-6 text-[#93C5FD]" strokeWidth={1.75} aria-hidden="true" />
                <p className="mt-3 font-medium text-[#0A1628]">No subjects added yet</p>
                <p className="mx-auto mt-1 max-w-md text-sm text-[#475569]">
                  Create a draft subject or run Bulk Import to start uploading units, chapters, topics, and PYQs.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <Link to="/ops/subjects" className="aroha-btn-primary py-2 text-xs">
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Draft Subject</span>
                  </Link>
                  <Link to="/ops/import" className="aroha-btn-secondary py-2 text-xs">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bulk Import CSV/JSON</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {subjects.map((subj) => (
                  <Link
                    key={subj._id}
                    to={`/ops/subjects/${subj._id}`}
                    className="aroha-card-sm group flex flex-col justify-between p-6 transition hover:shadow-[0_14px_34px_-16px_rgba(37,99,235,0.2)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#EBF2FF] text-[#2563EB]">
                          <BookOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                        <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB]">
                          {subj.status || 'draft'}
                        </span>
                      </div>
                      <p className="mt-4 font-mono text-xs text-[#475569]">
                        {subj.subjectCode || 'Core'}
                        {subj.semesterNumber ? ` · Semester ${subj.semesterNumber}` : ''}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-[#0A1628] transition group-hover:text-[#2563EB]">
                        {subj.title || subj.name}
                      </h3>
                      <p className="mt-1.5 text-xs text-[#475569]">
                        Manage units, chapters, topics, theory blocks, and mapped PYQs.
                      </p>
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB]">
                      <span>Open Unit Workspace</span>
                      <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="aroha-card-sm flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#EBF2FF] text-[#2563EB]">
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#0A1628]">Ready to submit drafts for approval?</p>
                <p className="text-xs text-[#475569]">
                  Check pending theory versions and content gaps before requesting publishing.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/ops/content-gaps" className="aroha-btn-secondary py-2 text-xs">
                Content Gaps
              </Link>
              <Link to="/ops/review-queue" className="aroha-btn-primary py-2 text-xs">
                Review Queue
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default OperatorDashboard;

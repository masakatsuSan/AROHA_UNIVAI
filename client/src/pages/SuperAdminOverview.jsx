import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { api } from '../api.js';

export function SuperAdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    api
      .getGlobalOverview()
      .then((res) => {
        if (mounted) setStats(res.data || null);
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Could not load global overview metrics.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const primaryStats = stats
    ? [
        { label: 'Registered Students', value: stats.students.total, note: `${stats.students.active} active` },
        { label: 'Department Admins', value: stats.admins, note: `${stats.structure.departments} departments` },
        { label: 'Subjects', value: stats.structure.subjects, note: `${stats.structure.units} units · ${stats.structure.chapters} chapters` },
        { label: 'Topics', value: stats.structure.topics, note: `${stats.content.incompleteTopics} awaiting published theory` },
        { label: 'Published Theory', value: stats.content.publishedTheory, note: `${stats.content.draftTheory} drafts` },
        { label: 'Pending Reviews', value: stats.content.pendingReviews, note: `${stats.content.rejectedTheory} changes requested` },
        { label: 'Verified PYQs', value: stats.content.publishedPyqs, note: `${stats.content.totalPyqs} total stored` },
        { label: 'Academic Setup', value: stats.structure.universities, note: `${stats.structure.academicYears} years · ${stats.structure.semesters} semesters` },
      ]
    : [];

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2ECFF] pb-6">
        <div>
          <p className="aroha-eyebrow">Global Overview · Live Database Metrics</p>
          <h1 className="aroha-heading mt-2 text-3xl sm:text-4xl">Super Admin Control Center</h1>
          <p className="mt-2 text-sm text-[#475569]">
            Real-time counts across universities, departments, curriculum content, and admin teams.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/super-admin/structure" className="aroha-btn-secondary py-2 text-xs">
            Manage Structure
          </Link>
          <Link to="/super-admin/subjects" className="aroha-btn-primary py-2 text-xs">
            <span>Add Subject</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {error && (
        <div role="alert" className="aroha-card-sm border-[#93C5FD] bg-[#EBF2FF]/60 p-5 text-sm text-[#0A1628]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="aroha-card-sm p-10 text-center text-sm text-[#475569]">
          Loading live platform metrics...
        </div>
      ) : (
        <>
          <section aria-labelledby="heading-global-metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {primaryStats.map((item) => (
              <div key={item.label} className="aroha-card-sm p-5">
                <p className="text-xs font-medium text-[#475569]">{item.label}</p>
                <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#0A1628]">
                  {item.value}
                </p>
                <p className="mt-1 text-xs text-[#94A3B8] tabular-nums">{item.note}</p>
              </div>
            ))}
          </section>

          <section aria-labelledby="heading-dept-comparison" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="aroha-eyebrow">Department Operations</p>
                <h2 id="heading-dept-comparison" className="aroha-heading mt-1 text-2xl">
                  Department comparison
                </h2>
              </div>
              <Link
                to="/super-admin/departments"
                className="inline-flex items-center gap-1 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8]"
              >
                <span>Manage departments</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {!stats?.departments?.length ? (
              <div className="aroha-card-sm p-8 text-center">
                <p className="font-medium text-[#0A1628]">No departments configured yet</p>
                <p className="mt-1 text-sm text-[#475569]">
                  Create universities, programs, and departments (EE, ECE, CSE) under Academic Structure.
                </p>
                <Link to="/super-admin/structure" className="aroha-btn-primary mt-5 py-2 text-xs">
                  Configure Academic Structure
                </Link>
              </div>
            ) : (
              <div className="aroha-card-sm overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                    <tr>
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3">Admins</th>
                      <th className="px-5 py-3">Subjects</th>
                      <th className="px-5 py-3">Units</th>
                      <th className="px-5 py-3">Topics</th>
                      <th className="px-5 py-3">Published Theory</th>
                      <th className="px-5 py-3">Pending Reviews</th>
                      <th className="px-5 py-3">PYQs</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2ECFF]">
                    {stats.departments.map((dept) => (
                      <tr key={dept._id} className="hover:bg-[#F8FAFF]">
                        <td className="px-5 py-3.5">
                          <span className="font-semibold text-[#0A1628]">{dept.code}</span>
                          <span className="mx-2 text-[#94A3B8]" aria-hidden="true">·</span>
                          <span className="text-[#475569]">{dept.name}</span>
                        </td>
                        <td className="px-5 py-3.5 tabular-nums text-[#0A1628]">{dept.admins}</td>
                        <td className="px-5 py-3.5 tabular-nums text-[#0A1628]">{dept.subjects}</td>
                        <td className="px-5 py-3.5 tabular-nums text-[#0A1628]">{dept.units}</td>
                        <td className="px-5 py-3.5 tabular-nums text-[#0A1628]">{dept.topics}</td>
                        <td className="px-5 py-3.5 tabular-nums font-medium text-[#2563EB]">
                          {dept.publishedTheory}
                        </td>
                        <td className="px-5 py-3.5 tabular-nums text-[#475569]">{dept.pendingReviews}</td>
                        <td className="px-5 py-3.5 tabular-nums text-[#0A1628]">{dept.pyqs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="heading-quick" className="grid gap-4 border-t border-[#E2ECFF] pt-8 sm:grid-cols-3">
            <Link to="/super-admin/operators" className="aroha-card-sm p-5 transition hover:border-[#93C5FD]">
              <h3 className="text-sm font-semibold text-[#0A1628]">Department Admins</h3>
              <p className="mt-1 text-xs text-[#475569]">
                Create EE, ECE, and CSE admins, assign scopes, and monitor workload.
              </p>
            </Link>
            <Link to="/super-admin/review-queue" className="aroha-card-sm p-5 transition hover:border-[#93C5FD]">
              <h3 className="text-sm font-semibold text-[#0A1628]">Content Approval Queue</h3>
              <p className="mt-1 text-xs text-[#475569]">
                Approve, reject, request modifications, and publish submitted theory.
              </p>
            </Link>
            <Link to="/super-admin/audit-logs" className="aroha-card-sm p-5 transition hover:border-[#93C5FD]">
              <h3 className="text-sm font-semibold text-[#0A1628]">Audit Logs</h3>
              <p className="mt-1 text-xs text-[#475569]">
                Filter operational changes by admin, department, resource, and date.
              </p>
            </Link>
          </section>
        </>
      )}
    </div>
  );
}

export default SuperAdminOverview;
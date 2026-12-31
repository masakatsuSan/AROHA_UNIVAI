import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const ROLES = [
  {
    name: 'Student',
    tone: 'bg-[#93C5FD]',
    description: 'Explore published academic structure, learn theory, practice PYQs, and track personal progress.',
    permissions: [
      'Browse published universities, departments, semesters, and subjects',
      'Read verified topic theory, formulas, and mapped PYQs',
      'Track topic mastery states and bookmarks on their own account',
      'Report content inaccuracies for review',
    ],
  },
  {
    name: 'Department Admin (Operator)',
    tone: 'bg-[#2563EB]',
    description: 'Manage content strictly inside their assigned department (e.g. EE, ECE, or CSE) or explicitly assigned subjects.',
    permissions: [
      'Create and edit units, chapters, and topics in assigned department only',
      'Author structured theory blocks and manage department PYQs',
      'Submit drafts for Super Admin approval',
      'Cannot edit other departments or escalate their own role',
    ],
  },
  {
    name: 'Super Admin',
    tone: 'bg-[#0A1628]',
    description: 'Full platform ownership, global academic configuration, approval authority, and audited oversight.',
    permissions: [
      'Create and configure universities, programs, departments, years, and semesters',
      'Create, edit, suspend, and reset department admin accounts',
      'Approve, reject, request changes, publish, and archive content',
      'Inspect global analytics, content gaps, audit logs, and Student 360 (audited)',
    ],
  },
];

export function SuperAdminPermissions() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    api
      .listAdmins()
      .then((res) => {
        if (mounted) setAdmins(res.data?.admins || []);
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Could not load department admins.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  return (
    <div className="space-y-8">
      <header className="border-b border-[#E2ECFF] pb-6">
        <p className="aroha-eyebrow">Authorization Matrix</p>
        <h1 className="aroha-heading mt-2 text-3xl">Permissions &amp; Roles</h1>
        <p className="mt-2 text-sm text-[#475569]">
          Server-enforced department isolation and role boundaries across every protected API route.
        </p>
      </header>

      <section className="grid gap-5 md:grid-cols-3">
        {ROLES.map((role) => (
          <div key={role.name} className="aroha-card-sm p-6">
            <div className="mb-3 flex items-center gap-2.5">
              <span className={`h-2.5 w-2.5 rounded-full ${role.tone}`} aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#0A1628]">{role.name}</h2>
            </div>
            <p className="text-xs leading-relaxed text-[#475569]">{role.description}</p>
            <ul className="mt-4 space-y-2 border-t border-[#E2ECFF] pt-4">
              {role.permissions.map((perm) => (
                <li key={perm} className="flex items-start gap-2 text-xs text-[#475569]">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${role.tone}`} aria-hidden="true" />
                  <span>{perm}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#0A1628]">Active Department Admins</h2>
          <Link to="/super-admin/operators" className="text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8]">
            Manage admins →
          </Link>
        </div>

        {error ? (
          <div role="alert" className="aroha-card-sm border-[#93C5FD] bg-[#EBF2FF]/60 p-5 text-sm text-[#0A1628]">
            {error}
          </div>
        ) : loading ? (
          <p className="text-sm text-[#475569]">Loading admins...</p>
        ) : admins.length === 0 ? (
          <div className="aroha-card-sm p-6 text-sm text-[#475569]">
            No department admins assigned yet.
          </div>
        ) : (
          <div className="aroha-card-sm overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                <tr>
                  <th className="px-5 py-3">Admin</th>
                  <th className="px-5 py-3">Department Scope</th>
                  <th className="px-5 py-3">Subjects Accessible</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECFF]">
                {admins.map((a) => (
                  <tr key={a._id || a.id}>
                    <td className="px-5 py-3 font-medium text-[#0A1628]">{a.email}</td>
                    <td className="px-5 py-3 text-[#475569]">
                      {a.department ? `${a.department.code} · ${a.department.name}` : 'Direct assignments only'}
                    </td>
                    <td className="px-5 py-3 tabular-nums text-[#0A1628]">{a.workload?.subjects ?? 0}</td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-xs font-medium text-[#2563EB]">
                        {a.status || 'active'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default SuperAdminPermissions;
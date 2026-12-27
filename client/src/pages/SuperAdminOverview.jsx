import { Link } from 'react-router-dom';

const workspaceCards = [
  { to: '/super-admin/students', title: 'Students', text: 'Review accounts and academic profiles where your role permits.' },
  { to: '/super-admin/operators', title: 'Operators', text: 'Manage operator accounts and subject assignments.' },
  { to: '/super-admin/subjects', title: 'Subjects', text: 'Inspect global subject and offering records.' },
  { to: '/super-admin/analytics', title: 'Analytics', text: 'Review learning activity and platform analytics.' },
  { to: '/super-admin/content-gaps', title: 'Content gaps', text: 'Find missing theory, questions and mappings.' },
  { to: '/super-admin/permissions', title: 'Permissions', text: 'Review role definitions and access rules.' },
];

export function SuperAdminOverview() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Super Admin Dashboard</h1>
        <p className="mt-2 text-slate-600">
          Global content governance, user management and platform oversight.
        </p>
      </header>

      <section aria-labelledby="heading-workspace" className="space-y-4">
        <h2 id="heading-workspace" className="text-xl font-bold text-slate-900">Workspace</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workspaceCards.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm"
            >
              <h3 className="font-semibold text-slate-900">{card.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{card.text}</p>
            </Link>
          ))}
        </div>
        <p className="text-sm text-slate-500">
          Aggregate counts and health metrics appear here when the admin reporting endpoints are available.
          Individual records are always permission-gated and audited.
        </p>
      </section>

      <section aria-labelledby="heading-quick" className="space-y-4">
        <h2 id="heading-quick" className="text-xl font-bold text-slate-900">Quick actions</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Link to="/super-admin/students" className="rounded-lg border border-slate-200 bg-white p-4 transition hover:border-blue-300">
            <h3 className="font-semibold text-slate-900">Manage students</h3>
            <p className="mt-1 text-sm text-slate-600">View and manage student accounts.</p>
          </Link>
          <Link to="/super-admin/operators" className="rounded-lg border border-slate-200 bg-white p-4 transition hover:border-blue-300">
            <h3 className="font-semibold text-slate-900">Manage operators</h3>
            <p className="mt-1 text-sm text-slate-600">Invite and manage operator accounts.</p>
          </Link>
          <Link to="/super-admin/audit-logs" className="rounded-lg border border-slate-200 bg-white p-4 transition hover:border-blue-300">
            <h3 className="font-semibold text-slate-900">Review audit logs</h3>
            <p className="mt-1 text-sm text-slate-600">Inspect recorded administrative actions.</p>
          </Link>
        </div>
      </section>
    </div>
  );
}

export default SuperAdminOverview;
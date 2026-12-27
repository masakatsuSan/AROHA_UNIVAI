const roles = [
  {
    name: 'Student',
    description: 'Access to academic content, progress tracking and bookmarks.',
    permissions: [
      'View subjects, units, chapters and topics',
      'View theory and mapped PYQs',
      'Track progress and bookmark content',
      'Report content issues',
    ],
    color: 'bg-blue-500',
  },
  {
    name: 'Operator',
    description: 'Create and manage content within assigned subjects.',
    permissions: [
      'Create and edit units, chapters and topics',
      'Edit theory content and map PYQs',
      'Submit content for review',
      'Manage assigned subjects',
    ],
    color: 'bg-green-500',
  },
  {
    name: 'Super Admin',
    description: 'Full system access, governance and audit oversight.',
    permissions: [
      'All operator permissions',
      'Manage users, operators and permissions',
      'Access analytics and content-gap reports',
      'Review audit logs and system settings',
    ],
    color: 'bg-purple-500',
  },
];

export function SuperAdminPermissions() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Permissions &amp; Roles</h1>
        <p className="mt-1 text-slate-600">Role-based access control and operator assignment rules.</p>
      </header>

      <section aria-labelledby="heading-roles" className="space-y-4">
        <h2 id="heading-roles" className="text-xl font-bold text-slate-900">Role definitions</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {roles.map((role) => (
            <div key={role.name} className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className={`h-3 w-3 rounded-full ${role.color}`} aria-hidden="true" />
                <h3 className="text-xl font-bold text-slate-900">{role.name}</h3>
              </div>
              <p className="text-sm text-slate-600">{role.description}</p>
              <ul className="mt-4 space-y-2">
                {role.permissions.map((permission) => (
                  <li key={permission} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${role.color}`} aria-hidden="true" />
                    {permission}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="heading-assignments" className="space-y-4">
        <h2 id="heading-assignments" className="text-xl font-bold text-slate-900">Operator assignments</h2>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
          <h3 className="font-semibold text-amber-900">Assignment data not available</h3>
          <p className="mt-2 text-sm text-amber-900">
            Operator-to-subject assignment records are not exposed by the current admin API. Assign and
            revoke access from the Operators page once that endpoint is connected. Enforcement stays
            server-side; frontend visibility is never treated as authorization.
          </p>
        </div>
      </section>
    </div>
  );
}

export default SuperAdminPermissions;
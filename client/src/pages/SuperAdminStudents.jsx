export function SuperAdminStudents() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Students</h1>
        <p className="mt-1 text-slate-600">Manage student accounts and academic profiles.</p>
      </header>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
        <h2 className="font-semibold text-amber-900">Student directory not available</h2>
        <p className="mt-2 text-sm text-amber-900">
          The admin user directory endpoint is not wired in this build, so there is no live student
          record set to display. Individual student inspection remains permission-gated and audited.
        </p>
      </div>
    </div>
  );
}

export default SuperAdminStudents;
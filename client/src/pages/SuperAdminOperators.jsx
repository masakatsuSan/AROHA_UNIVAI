export function SuperAdminOperators() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Operators</h1>
        <p className="mt-1 text-slate-600">Manage content operator accounts and assignments.</p>
      </header>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
        <h2 className="font-semibold text-amber-900">Operator roster not available</h2>
        <p className="mt-2 text-sm text-amber-900">
          The operator roster and invitation endpoints are not wired in this build. Invitations can be
          issued once the admin API is connected; operator actions remain restricted to assigned subjects.
        </p>
      </div>
    </div>
  );
}

export default SuperAdminOperators;
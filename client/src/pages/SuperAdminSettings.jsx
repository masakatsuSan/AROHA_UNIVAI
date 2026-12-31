export function SuperAdminSettings() {
  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#0A1628]">System Settings</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Platform security and environment parameters are configured server-side.
        </p>
      </header>

      <div className="rounded-xl border border-[#E2ECFF] bg-[#EBF2FF] p-5 text-sm text-[#0A1628]">
        Runtime settings are managed via server environment variables rather than mutable database toggles, so changes cannot be silently applied from this screen.
      </div>

      <section className="rounded-xl border border-[#E2ECFF] bg-white p-6 space-y-4">
        <h2 className="font-serif text-lg font-semibold text-[#0A1628]">Active Platform Safeguards</h2>
        <dl className="divide-y divide-[#E2ECFF] text-sm">
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="font-medium text-[#0A1628]">Public Registration Role</dt>
            <dd className="text-[#475569]">Forced to student (privileged roles via invitation or Super Admin only)</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="font-medium text-[#0A1628]">Refresh Session Transport</dt>
            <dd className="text-[#475569]">HttpOnly cookie with Origin validation; access token held in memory</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="font-medium text-[#0A1628]">Student Content Visibility</dt>
            <dd className="text-[#475569]">Published and verified content only</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="font-medium text-[#0A1628]">Allowed Upload Types</dt>
            <dd className="text-[#475569]">PDF, PNG, JPEG, WebP (SVG uploads blocked)</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="font-medium text-[#0A1628]">Student 360 Access</dt>
            <dd className="text-[#475569]">Super Admin only, audited on access</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

export default SuperAdminSettings;
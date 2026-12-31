import { useState, useEffect } from 'react';
import { api } from '../api.js';

export function SuperAdminStudents() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    const params = { role: 'student', page, limit: 20 };
    if (search.trim()) params.search = search.trim();

    api.listUsers(params)
      .then((res) => {
        if (!mounted) return;
        const list = res.data?.users || res.data?.items || [];
        setStudents(list);
        setTotal(res.data?.pagination?.total ?? res.data?.total ?? list.length);
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Could not load students.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => { mounted = false; };
  }, [search, page]);

  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#0A1628]">Students</h1>
          <p className="mt-1 text-sm text-[#475569]">Directory of registered student accounts.</p>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by email..."
          aria-label="Search students by email"
          className="rounded-lg border border-[#E2ECFF] bg-white px-3 py-2 text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
        />
      </header>

      {error ? (
        <div role="alert" className="rounded-xl border border-[#2563EB]/30 bg-[#EBF2FF] p-5 text-sm font-medium text-[#0A1628]">
          {error}
        </div>
      ) : loading ? (
        <div className="rounded-xl border border-[#E2ECFF] bg-white p-10 text-center text-sm text-[#475569]">
          Loading students...
        </div>
      ) : students.length === 0 ? (
        <div className="rounded-xl border border-[#E2ECFF] bg-white p-10 text-center text-sm text-[#475569]">
          No student accounts found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E2ECFF] bg-white">
          <table className="w-full">
            <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF]">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">Email</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">Status</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">Email Verified</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECFF]">
              {students.map((student) => (
                <tr key={student._id || student.id} className="hover:bg-[#F8FAFF]">
                  <td className="px-6 py-4 text-sm font-medium text-[#0A1628]">{student.email}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-xs font-medium text-[#2563EB]">
                      {student.status || 'active'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-[#475569]">
                    {student.emailVerified ? 'Yes' : 'No'}
                  </td>
                  <td className="px-6 py-4 text-sm text-[#94A3B8]">
                    {student.createdAt ? new Date(student.createdAt).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {total > 20 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-[#E2ECFF] bg-white px-3 py-1.5 text-sm text-[#0A1628] disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-[#475569]">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-[#E2ECFF] bg-white px-3 py-1.5 text-sm text-[#0A1628] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export default SuperAdminStudents;
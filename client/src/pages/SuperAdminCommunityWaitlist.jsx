import { useEffect, useState } from 'react';
import { api } from '../api.js';

export function SuperAdminCommunityWaitlist() {
  const [items, setItems] = useState([]);
  const [byUniversity, setByUniversity] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.listCommunityWaitlist(params);
      setItems(res.data?.items || []);
      setByUniversity(res.data?.byUniversity || []);
    } catch (err) {
      setError(err.message || 'Could not load community waitlist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleStatusChange = async (entryId, status) => {
    setError('');
    try {
      await api.updateWaitlistStatus(entryId, status);
      await load();
    } catch (err) {
      setError(err.message || 'Could not update waitlist status.');
    }
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-[#E2ECFF] pb-6">
        <p className="aroha-eyebrow">Super Admin · Community</p>
        <h1 className="aroha-heading mt-2 text-3xl sm:text-4xl">University Server Waitlist</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#475569]">
          Track demand across Indian universities and approve requests before launching each verified campus server.
        </p>
      </header>

      {byUniversity.length > 0 && (
        <section>
          <h2 className="aroha-eyebrow mb-3">Demand by University</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {byUniversity.map((u) => (
              <div
                key={u.universityName}
                className="flex items-center justify-between rounded-xl border border-[#E2ECFF] bg-white px-4 py-3.5"
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate text-sm font-semibold text-[#0A1628]">{u.universityName}</p>
                  <p className="text-xs text-[#475569] tabular-nums">
                    {u.approved} approved
                  </p>
                </div>
                <span className="text-xl font-semibold tabular-nums text-[#2563EB]">
                  {u.count}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') load();
            }}
            placeholder="Filter by university name..."
            className="aroha-input max-w-xs"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="aroha-input max-w-[180px] bg-white"
          >
            <option value="">All statuses</option>
            <option value="waitlisted">Waitlisted</option>
            <option value="approved">Approved</option>
            <option value="archived">Archived</option>
          </select>
          <button type="button" onClick={load} className="aroha-btn-secondary py-2 text-xs">
            Apply
          </button>
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-12 text-center text-sm text-[#475569]">Loading waitlist entries...</p>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] p-8 text-center">
            <p className="text-sm text-[#475569]">No waitlist requests match this filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E2ECFF] bg-white">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium text-[#475569]">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">University</th>
                  <th className="px-4 py-3">Branch / Year</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECFF]">
                {items.map((entry) => (
                  <tr key={entry._id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0A1628]">
                        {entry.user?.fullName || entry.user?.email || 'Student'}
                      </p>
                      <p className="text-xs text-[#475569]">
                        {entry.user?.nickname ? `@${entry.user.nickname} · ` : ''}
                        {entry.user?.email || ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#0A1628]">
                      <p>{entry.universityName}</p>
                      {entry.note && (
                        <p className="mt-0.5 max-w-xs truncate text-xs text-[#475569]">{entry.note}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569]">
                      {[entry.branch, entry.yearLabel].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium capitalize text-[#0A1628]">
                      {entry.status}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {entry.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(entry._id, 'approved')}
                            className="text-xs font-medium text-[#2563EB] hover:underline"
                          >
                            Approve
                          </button>
                        )}
                        {entry.status !== 'waitlisted' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(entry._id, 'waitlisted')}
                            className="text-xs font-medium text-[#475569] hover:text-[#0A1628]"
                          >
                            Waitlist
                          </button>
                        )}
                        {entry.status !== 'archived' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(entry._id, 'archived')}
                            className="text-xs font-medium text-[#94A3B8] hover:text-[#0A1628]"
                          >
                            Archive
                          </button>
                        )}
                      </div>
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

export default SuperAdminCommunityWaitlist;

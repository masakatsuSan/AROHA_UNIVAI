import { useState, useEffect } from 'react';
import { api } from '../api.js';

export function SuperAdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [filters, setFilters] = useState({ departmentId: '', action: '', targetType: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.listDisciplines({ limit: 100 })
      .then((res) => setDepartments(res.data?.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    const params = { page, limit: 20 };
    if (filters.departmentId) params.departmentId = filters.departmentId;
    if (filters.action) params.action = filters.action;
    if (filters.targetType) params.targetType = filters.targetType;
    if (filters.from) params.from = filters.from;
    if (filters.to) params.to = filters.to;

    api.listAuditLogs(params)
      .then((res) => {
        if (!mounted) return;
        const list = res.data?.logs || res.data?.items || [];
        setLogs(list);
        setTotal(res.data?.total ?? list.length);
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Could not load audit logs.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [page, filters]);

  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E2ECFF] pb-6">
        <p className="aroha-eyebrow">Governance &amp; Security Trail</p>
        <h1 className="aroha-heading mt-2 text-3xl">Audit Logs</h1>
        <p className="mt-2 text-sm text-[#475569]">
          Searchable operational trail filtered by department, action, resource type, and date range. Passwords and tokens are never stored.
        </p>
      </header>

      <div className="aroha-card-sm grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <select
          value={filters.departmentId}
          onChange={(e) => { setPage(1); setFilters({ ...filters, departmentId: e.target.value }); }}
          aria-label="Filter by department"
          className="aroha-input"
        >
          <option value="">All departments</option>
          {departments.map((d) => <option key={d._id} value={d._id}>{d.code}</option>)}
        </select>
        <input
          placeholder="Action (e.g. create_subject)"
          value={filters.action}
          onChange={(e) => { setPage(1); setFilters({ ...filters, action: e.target.value }); }}
          className="aroha-input"
        />
        <input
          placeholder="Resource (e.g. Subject)"
          value={filters.targetType}
          onChange={(e) => { setPage(1); setFilters({ ...filters, targetType: e.target.value }); }}
          className="aroha-input"
        />
        <input
          type="date"
          aria-label="From date"
          value={filters.from}
          onChange={(e) => { setPage(1); setFilters({ ...filters, from: e.target.value }); }}
          className="aroha-input"
        />
        <input
          type="date"
          aria-label="To date"
          value={filters.to}
          onChange={(e) => { setPage(1); setFilters({ ...filters, to: e.target.value }); }}
          className="aroha-input"
        />
      </div>

      {error ? (
        <div role="alert" className="aroha-card-sm border-[#93C5FD] bg-[#EBF2FF]/60 p-6 text-sm text-[#0A1628]">
          {error}
        </div>
      ) : loading ? (
        <div className="aroha-card-sm p-10 text-center text-sm text-[#475569]">Loading audit logs...</div>
      ) : logs.length === 0 ? (
        <div className="aroha-card-sm p-10 text-center text-sm text-[#475569]">
          No audit log entries match the current filters.
        </div>
      ) : (
        <div className="aroha-card-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
              <tr>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Resource</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECFF]">
              {logs.map((log, idx) => (
                <tr key={log._id || idx} className="hover:bg-[#F8FAFF]">
                  <td className="px-5 py-3 font-mono text-xs text-[#475569]">
                    {log.createdAt || log.timestamp
                      ? new Date(log.createdAt || log.timestamp).toLocaleString()
                      : '—'}
                  </td>
                  <td className="px-5 py-3 text-[#0A1628]">
                    {log.actorId?.email || log.actorEmail || String(log.actorId || '—')}
                  </td>
                  <td className="px-5 py-3 text-[#475569]">
                    {log.departmentId?.code || '—'}
                  </td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-xs font-medium text-[#2563EB]">
                      {log.action || 'event'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs text-[#475569]">
                    {log.targetType || '—'}
                    {log.newValue?.title ? ` · ${log.newValue.title}` : ''}
                    {log.newValue?.status ? ` (${log.previousValue?.status ? `${log.previousValue.status} → ` : ''}${log.newValue.status})` : ''}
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
            className="aroha-btn-secondary py-1.5 text-xs disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-[#475569] tabular-nums">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="aroha-btn-secondary py-1.5 text-xs disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export default SuperAdminAuditLogs;
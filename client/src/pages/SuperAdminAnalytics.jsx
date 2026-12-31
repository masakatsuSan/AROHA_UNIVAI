import { useState, useEffect } from 'react';
import { api } from '../api.js';

export function SuperAdminAnalytics() {
  const [summary, setSummary] = useState(null);
  const [overview, setOverview] = useState(null);
  const [events, setEvents] = useState([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      api.getAnalyticsSummary(),
      api.getGlobalOverview().catch(() => null),
      api.listAnalyticsEvents({ limit: 25 }),
    ])
      .then(([summaryRes, ovRes, eventsRes]) => {
        if (!mounted) return;
        setSummary(summaryRes.data || null);
        setOverview(ovRes?.data || null);
        setEvents(eventsRes.data?.items || eventsRes.data?.events || []);
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Could not load analytics.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const counts = summary?.counts || summary?.byEventType || summary || {};
  const countEntries = typeof counts === 'object' && !Array.isArray(counts)
    ? Object.entries(counts).filter(([, v]) => typeof v === 'number')
    : [];

  const departments = overview?.departments || [];
  const filteredDepts = deptFilter
    ? departments.filter((d) => String(d._id) === deptFilter)
    : departments;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2ECFF] pb-6">
        <div>
          <p className="aroha-eyebrow">Platform Analytics</p>
          <h1 className="aroha-heading mt-2 text-3xl">Global Analytics</h1>
          <p className="mt-2 text-sm text-[#475569]">
            Live department content coverage, learning events, and activity trends from MongoDB.
          </p>
        </div>
        {departments.length > 0 && (
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter analytics by department"
            className="aroha-input w-auto"
          >
            <option value="">All departments</option>
            {departments.map((d) => <option key={d._id} value={d._id}>{d.code} · {d.name}</option>)}
          </select>
        )}
      </header>

      {error ? (
        <div role="alert" className="aroha-card-sm border-[#93C5FD] bg-[#EBF2FF]/60 p-6 text-sm text-[#0A1628]">
          {error}
        </div>
      ) : loading ? (
        <div className="aroha-card-sm p-10 text-center text-sm text-[#475569]">Loading analytics...</div>
      ) : (
        <>
          {filteredDepts.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-[#0A1628]">Department Content Coverage</h2>
              <div className="aroha-card-sm space-y-5 p-6">
                {filteredDepts.map((d) => {
                  const pct = d.topics > 0 ? Math.min(100, Math.round((d.publishedTheory / d.topics) * 100)) : 0;
                  return (
                    <div key={d._id}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="font-medium text-[#0A1628]">
                          {d.code} · <span className="font-normal text-[#475569]">{d.name}</span>
                        </span>
                        <span className="tabular-nums text-xs font-medium text-[#2563EB]">
                          {d.publishedTheory} / {d.topics} topics published ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EBF2FF]">
                        <div className="h-full rounded-full bg-[#2563EB]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[#0A1628]">Event Summary</h2>
            {countEntries.length === 0 ? (
              <div className="aroha-card-sm p-6 text-sm text-[#475569]">
                No aggregated event counts recorded yet.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {countEntries.map(([key, value]) => (
                  <div key={key} className="aroha-card-sm p-5">
                    <p className="text-xs font-medium text-[#475569]">{key.replace(/_/g, ' ')}</p>
                    <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#0A1628]">
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[#0A1628]">Recent Events</h2>
            {events.length === 0 ? (
              <div className="aroha-card-sm p-6 text-sm text-[#475569]">
                No analytics events recorded yet.
              </div>
            ) : (
              <div className="aroha-card-sm overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                    <tr>
                      <th className="px-5 py-3">Event</th>
                      <th className="px-5 py-3">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2ECFF]">
                    {events.map((ev, idx) => (
                      <tr key={ev._id || idx}>
                        <td className="px-5 py-3 font-medium text-[#0A1628]">{ev.eventType}</td>
                        <td className="px-5 py-3 text-xs text-[#475569]">
                          {ev.timestamp || ev.createdAt
                            ? new Date(ev.timestamp || ev.createdAt).toLocaleString()
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default SuperAdminAnalytics;
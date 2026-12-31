import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api } from '../api.js';

export function ContentGaps() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user?.role !== 'super_admin' && user?.role !== 'operator') {
      return;
    }
    api
      .getContentGapSummary()
      .then((res) => {
        setSummary(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Failed to load content gaps');
        setLoading(false);
      });
  }, [user]);

  if (user?.role !== 'super_admin' && user?.role !== 'operator') {
    return null;
  }

  return (
    <div className="space-y-8">
      <header className="border-b border-[#E2ECFF] pb-6">
        <p className="aroha-eyebrow">Coverage Diagnostics</p>
        <h1 className="aroha-heading mt-2 text-3xl sm:text-4xl">Content Gaps</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#475569]">
          Track topics missing verified theory blocks, unmapped PYQs, or incomplete syllabus coverage.
        </p>
      </header>

      {loading ? (
        <div className="aroha-card-sm p-10 text-center text-sm text-[#475569]">
          Loading content gap report...
        </div>
      ) : error ? (
        <div role="alert" className="aroha-card-sm bg-[#EBF2FF] p-5 text-sm text-[#0A1628] ring-1 ring-[#2563EB]/25">
          {error}
        </div>
      ) : summary ? (
        <div className="space-y-6">
          <div className="aroha-card-sm space-y-4 p-6">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0A1628]">Gap Summary</h2>
              <span className="font-display text-2xl font-semibold tabular-nums text-[#0A1628]">
                {summary.totalGaps}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {Object.entries(summary.categories || {}).map(([key, value]) => (
                <div key={key} className="rounded-2xl bg-[#F8FAFF] p-4 ring-1 ring-[#E2ECFF]">
                  <p className="text-xs font-medium capitalize text-[#475569]">
                    {key.replace(/_/g, ' ')}
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#0A1628]">
                    {value.count}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {Object.entries(summary.categories || {}).map(([key, value]) => (
            <section key={key} className="aroha-card-sm space-y-3 p-6">
              <h2 className="text-base font-semibold capitalize text-[#0A1628]">
                {key.replace(/_/g, ' ')} ({value.count})
              </h2>
              {value.items && value.items.length > 0 ? (
                <ul className="divide-y divide-[#E2ECFF]">
                  {value.items.map((item, idx) => (
                    <li key={item._id || idx} className="py-2.5 text-sm text-[#475569]">
                      {item.title || item.questionText || item.name || JSON.stringify(item)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#475569]">No gaps found in this category.</p>
              )}
            </section>
          ))}
        </div>
      ) : (
        <div className="aroha-card-sm p-10 text-center text-sm text-[#475569]">
          No gap data available yet.
        </div>
      )}
    </div>
  );
}

export default ContentGaps;

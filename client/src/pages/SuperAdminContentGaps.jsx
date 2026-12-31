import { useState, useEffect } from 'react';
import { api } from '../api.js';

export function SuperAdminContentGaps() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    api.getContentGapSummary()
      .then((res) => {
        if (mounted) setSummary(res.data || null);
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Could not load content gap summary.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const categories = summary?.categories ? Object.entries(summary.categories) : [];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#0A1628]">Content Gap Analysis</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Identify missing theory, PYQs, unverified questions, and broken mappings across the curriculum.
        </p>
      </header>

      {error ? (
        <div role="alert" className="rounded-xl border border-[#2563EB]/30 bg-[#EBF2FF] p-5 text-sm font-medium text-[#0A1628]">
          {error}
        </div>
      ) : loading ? (
        <div className="rounded-xl border border-[#E2ECFF] bg-white p-10 text-center text-sm text-[#475569]">
          Loading content gaps...
        </div>
      ) : !summary ? (
        <div className="rounded-xl border border-[#E2ECFF] bg-white p-10 text-center text-sm text-[#475569]">
          No content gap data available.
        </div>
      ) : (
        <>
          <section className="space-y-4">
            <div className="rounded-xl border border-[#E2ECFF] bg-white p-6">
              <p className="text-sm text-[#475569]">Total Content Gaps</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-[#0A1628]">{summary.totalGaps ?? 0}</p>
            </div>

            {categories.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map(([key, value]) => (
                  <div key={key} className="rounded-xl border border-[#E2ECFF] bg-white p-5">
                    <p className="text-sm font-medium capitalize text-[#475569]">
                      {key.replace(/_/g, ' ')}
                    </p>
                    <p className="mt-1 font-serif text-3xl font-semibold text-[#0A1628]">{value?.count ?? 0}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {categories.map(([key, value]) => (
            <section key={key} className="rounded-xl border border-[#E2ECFF] bg-white p-6">
              <h2 className="font-serif text-lg font-semibold capitalize text-[#0A1628]">
                {key.replace(/_/g, ' ')} ({value?.count ?? 0})
              </h2>
              {value?.items && value.items.length > 0 ? (
                <ul className="mt-3 divide-y divide-[#E2ECFF]">
                  {value.items.map((item, idx) => (
                    <li key={item._id || idx} className="py-2 text-sm text-[#475569]">
                      {item.title || item.questionText || item.query || item._id || 'Item'}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-[#475569]">No items in this category.</p>
              )}
            </section>
          ))}
        </>
      )}
    </div>
  );
}

export default SuperAdminContentGaps;
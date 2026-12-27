import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api } from '../api.js';

export function ContentGaps() {
  const { user, logout } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user?.role !== 'super_admin' && user?.role !== 'operator') {
      return;
    }
    api.getContentGapSummary()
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
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold text-blue-600">AROHA</span>
            <span className="text-sm font-medium text-gray-600">Content Gaps</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">{user?.email}</span>
            <button
              onClick={logout}
              className="text-sm text-red-600 hover:text-red-800 underline"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold mb-6">Content Gap & Operator Quality Analytics</h1>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <p className="text-gray-600">Loading...</p>
          </div>
        ) : error ? (
          <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded">
            <p>{error}</p>
          </div>
        ) : summary ? (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h2 className="text-lg font-semibold mb-4">Total Gaps: {summary.totalGaps}</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(summary.categories || {}).map(([key, value]) => (
                  <div key={key} className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-gray-500 mb-1">{key.replace(/_/g, ' ')}</h3>
                    <p className="text-2xl font-bold text-gray-900">{value.count}</p>
                  </div>
                ))}
              </div>
            </div>

            {Object.entries(summary.categories || {}).map(([key, value]) => (
              <div key={key} className="bg-white border border-gray-200 rounded-lg p-6">
                <h2 className="text-lg font-semibold mb-3">
                  {key.replace(/_/g, ' ')} ({value.count})
                </h2>
                {value.items && value.items.length > 0 ? (
                  <ul className="space-y-2">
                    {value.items.map((item, idx) => (
                      <li key={idx} className="text-sm text-gray-700 border-b pb-2">
                        <pre className="text-xs text-gray-500 overflow-x-auto">
                          {JSON.stringify(item, null, 2)}
                        </pre>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">No gaps found.</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">No data available.</p>
        )}
      </main>
    </div>
  );
}

export default ContentGaps;

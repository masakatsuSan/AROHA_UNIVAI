import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api } from '../api.js';
import { useNavigate } from 'react-router-dom';

export function Student360() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [studentId, setStudentId] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [accessLogs, setAccessLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const handleRecordAccess = async (e) => {
    e.preventDefault();
    if (!studentId || !reason) {
      setError('Student ID and reason are required');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.recordStudent360Access({
        targetStudentId: studentId,
        reason,
      });
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to record access');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadLogs = async () => {
    setLogsLoading(true);
    try {
      const res = await api.listStudent360AccessLogs();
      setAccessLogs(res.data.logs || []);
    } catch (err) {
      setError(err.message || 'Failed to load access logs');
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role !== 'super_admin') {
      navigate('/dashboard', { replace: true });
    }
    handleLoadLogs();
  }, [user, navigate]);

  if (user?.role !== 'super_admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold text-blue-600">AROHA</span>
            <span className="text-sm font-medium text-gray-600">Student 360</span>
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
        <h1 className="text-2xl font-bold mb-6">Student 360 Inspection</h1>
        <p className="text-sm text-gray-600 mb-6">
          Access to individual student data is audited and requires an explicit reason. Only Super Admin can access this page.
        </p>

        <section className="mb-8 bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Record Access</h2>
          <form onSubmit={handleRecordAccess} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label htmlFor="student360-student-id" className="block text-sm font-medium mb-1">Target Student ID</label>
              <input
                id="student360-student-id"
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="e.g. 507f1f77bcf86cd799439011"
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="student360-reason" className="block text-sm font-medium mb-1">Reason for Access</label>
              <textarea
                id="student360-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {loading ? 'Recording...' : 'Record Access'}
              </button>
            </div>
          </form>
          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 text-red-800 rounded">
              <p>{error}</p>
            </div>
          )}
        </section>

        {data && (
          <section className="mb-8 bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-lg font-semibold mb-4">Student 360 Data</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-500 mb-2">Student</h3>
                <p className="text-gray-900">{data.student?.email || 'N/A'}</p>
                <p className="text-xs text-gray-500">Role: {data.student?.role}</p>
                <p className="text-xs text-gray-500">ID: {data.student?._id}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-500 mb-2">Access Record</h3>
                <p className="text-gray-900">{data.access?.reason}</p>
                <p className="text-xs text-gray-500">Recorded by: {data.access?.actorId}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-500 mb-2">Profile</h3>
                <p className="text-gray-900">
                  {data.profile ? `Semester {data.profile.semesterNumber}` : 'No profile'}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-500 mb-3">Recent Activity</h3>
              {data.recentEvents && data.recentEvents.length > 0 ? (
                <ul className="space-y-2">
                  {data.recentEvents.slice(0, 10).map((event) => (
                    <li key={event._id} className="text-sm text-gray-700">
                      {event.event} — {new Date(event.timestamp).toLocaleString()}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">No recent activity</p>
              )}
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-500 mb-3">Bookmarks ({data.bookmarks?.length || 0})</h3>
              {data.bookmarks && data.bookmarks.length > 0 ? (
                <ul className="space-y-2">
                  {data.bookmarks.slice(0, 10).map((b) => (
                    <li key={b._id} className="text-sm text-gray-700">
                      {b.entityType}: {b.entityId}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">No bookmarks</p>
              )}
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-500 mb-3">Content Reports ({data.reports?.length || 0})</h3>
              {data.reports && data.reports.length > 0 ? (
                <ul className="space-y-2">
                  {data.reports.slice(0, 10).map((r) => (
                    <li key={r._id} className="text-sm text-gray-700">
                      {r.reason} — {r.status}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">No content reports</p>
              )}
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-500 mb-3">Progress</h3>
              {data.progress && data.progress.length > 0 ? (
                <ul className="space-y-2">
                  {data.progress.slice(0, 10).map((p) => (
                    <li key={p._id} className="text-sm text-gray-700">
                      Offering {p.subjectOfferingId} — {p.topics?.length} topics
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">No progress records</p>
              )}
            </div>
          </section>
        )}

        <section className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Access Logs</h2>
          <button
            onClick={handleLoadLogs}
            disabled={logsLoading}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 mb-4"
          >
            {logsLoading ? 'Loading...' : 'Refresh Logs'}
          </button>
          {accessLogs.length === 0 ? (
            <p className="text-sm text-gray-500">No access logs found.</p>
          ) : (
            <ul className="space-y-2">
              {accessLogs.map((log) => (
                <li key={log._id} className="text-sm text-gray-700 border-b pb-2">
                  <p className="font-medium">{log.reason}</p>
                  <p className="text-xs text-gray-500">
                    Actor: {log.actorId} | Target: {log.targetStudentId} | {new Date(log.createdAt).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

export default Student360;

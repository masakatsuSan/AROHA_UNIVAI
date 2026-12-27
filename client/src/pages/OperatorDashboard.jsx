import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api } from '../api.js';

export function OperatorDashboard() {
  const { user, logout } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.listAssignments().then((res) => {
      const subs = res.data.assignments || [];
      setSubjects(subs);
      setLoading(false);
    }).catch((err) => {
      setError(err.message);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold text-blue-600">AROHA</span>
            <span className="text-sm font-medium text-gray-600">Operator Dashboard</span>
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
        <h1 className="text-2xl font-bold mb-6">My Subjects</h1>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <p className="text-gray-600">Loading...</p>
          </div>
        ) : error ? (
          <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded">
            <p>{error}</p>
          </div>
        ) : subjects.length === 0 ? (
          <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
            <p className="text-gray-600 mb-4">No subjects assigned to you.</p>
            <p className="text-sm text-gray-500">
              Contact a Super Admin to be assigned to subjects.
            </p>
          </div>
        ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects.map((assignment) => {
              const subj = assignment.subjectId;
              const subjName = typeof subj === 'string' ? subj : subj?.title || 'Untitled Subject';
              return (
                <Link key={subj._id} to={`/ops/subjects/${subj._id}`} className="block bg-white border border-gray-200 rounded-lg p-5 hover:border-blue-300 hover:shadow-sm transition">
                  <h3 className="font-semibold text-gray-900 mb-2">{subjName}</h3>
                  <p className="text-sm text-gray-500 mb-3">
                    Tap to browse units, chapters, and topics
                  </p>
                  <span className="text-xs inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded">
                    Browse
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default OperatorDashboard;

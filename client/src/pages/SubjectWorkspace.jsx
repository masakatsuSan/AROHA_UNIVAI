import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export function SubjectWorkspace() {
  const { subjectOfferingId } = useParams();
  const [tree, setTree] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const treeRes = await api.getUnitTree(subjectOfferingId);
        if (!mounted) return;
        setTree(treeRes.data?.tree || []);
        setLoading(false);
      } catch (err) {
        if (mounted) {
          setError(err.message);
          setLoading(false);
        }
      }
    }
    load();
    return () => { mounted = false; };
  }, [subjectOfferingId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading subject...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/ops')}
                className="text-sm text-gray-600 hover:text-gray-800"
              >
                ← Back
              </button>
              <div>
                <span className="text-xl font-bold text-gray-900">Subject Workspace</span>
                <p className="text-sm text-gray-600 mt-1">{subjectOfferingId}</p>
              </div>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-6 py-8">
          <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded">
            <p>{error}</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/ops')}
              className="text-sm text-gray-600 hover:text-gray-800"
            >
              ← Back
            </button>
            <div>
              <span className="text-xl font-bold text-gray-900">Subject Workspace</span>
              <p className="text-sm text-gray-600 mt-1">{subjectOfferingId}</p>
            </div>
          </div>
          <button
            onClick={() => navigate(`/ops/units/new?subjectOfferingId=${subjectOfferingId}`)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium"
          >
            Add Unit
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {tree.length === 0 ? (
          <div className="p-8 bg-white border border-gray-200 rounded-lg text-center">
            <p className="text-gray-600 mb-4">No units yet</p>
            <button
              onClick={() => navigate(`/ops/units/new?subjectOfferingId=${subjectOfferingId}`)}
              className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium"
            >
              Add First Unit
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {tree.map((unit) => (
              <div key={unit._id} className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                <div className="bg-gray-100 px-4 py-3 border-b border-gray-200 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono text-gray-500">Unit {unit.unitNumber}</span>
                    <h3 className="font-semibold text-gray-900">{unit.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs inline-block px-2 py-1 bg-gray-100 text-gray-600 rounded">
                      {unit.chapters?.length || 0} chapters
                    </span>
                    <button
                      onClick={() => navigate(`/ops/chapters/new?unitId=${unit._id}`)}
                      className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                    >
                      Add Chapter
                    </button>
                  </div>
                </div>
                <div className="px-4 py-3">
                  {unit.description && (
                    <p className="text-sm text-gray-600 mb-3">{unit.description}</p>
                  )}
                  <div className="space-y-2">
                    {unit.chapters?.map((chapter) => (
                      <div
                        key={chapter._id}
                        className="flex justify-between items-center px-3 py-2 bg-white border border-gray-100 rounded"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-500">{chapter.displayOrder + 1}.</span>
                          <span className="font-medium text-gray-800">{chapter.title}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs inline-block px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded">
                            {chapter.topics?.length || 0} topics
                          </span>
                          <button
                            onClick={() => navigate(`/ops/topics/new?chapterId=${chapter._id}`)}
                            className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                          >
                            Add Topic
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default SubjectWorkspace;
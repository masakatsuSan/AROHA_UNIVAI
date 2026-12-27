import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';

export function ChapterEditor() {
  const { chapterId } = useParams();
  const [searchParams] = useSearchParams();
  const unitId = searchParams.get('unitId');
  const isEditing = chapterId !== 'new';
  
  const [chapter, setChapter] = useState({
    title: '',
    slug: '',
    displayOrder: 0,
    status: 'draft',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isEditing) {
      let mounted = true;
      const load = async () => {
        try {
          const res = await api.getChapter(chapterId);
          if (!mounted) return;
          const c = res.data?.chapter || res.data;
          setChapter({
            title: c.title || '',
            slug: c.slug || '',
            displayOrder: c.displayOrder || 0,
            status: c.status || 'draft',
          });
        } catch (err) {
          if (mounted) setError(err.message);
        }
      };
      load();
      return () => { mounted = false; };
    } else if (unitId) {
      // Pre-fill for new chapters
      let mounted = true;
      const loadChapters = async () => {
        try {
          const res = await api.listChapters({ unitId });
          if (!mounted) return;
          const chapters = res.data?.items || [];
          const maxDisplayOrder = chapters.length > 0
            ? Math.max(...chapters.map(c => c.displayOrder || 0))
            : 0;
          setChapter(prev => ({
            ...prev,
            displayOrder: maxDisplayOrder + 1,
          }));
        } catch (err) {
          console.error('Failed to load chapters:', err);
        }
      };
      loadChapters();
      return () => { mounted = false; };
    }
  }, [chapterId, unitId, isEditing]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const body = {
        title: chapter.title,
        slug: chapter.slug,
        displayOrder: parseInt(chapter.displayOrder, 10),
        status: chapter.status,
      };
      
      if (isEditing) {
        await api.updateChapter(chapterId, body);
      } else {
        if (!unitId) {
          throw new Error('Unit ID is required');
        }
        body.unitId = unitId;
        await api.createChapter(body);
      }
      if (isEditing) {
        navigate(`/ops/subjects/${chapter.subjectOfferingId}`);
      } else {
        navigate(`/ops/subjects/${unitId}`);
      }
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {isEditing ? 'Edit Chapter' : 'Create Chapter'}
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              {isEditing ? 'Modify chapter details' : 'Add a chapter to unit'}
            </p>
          </div>
          <button
            onClick={() => navigate(`/ops/subjects/${unitId}`)}
            className="text-sm text-gray-600 hover:text-gray-800 underline"
          >
            Cancel
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
              <input
                type="text"
                required
                value={chapter.title}
                onChange={(e) => setChapter({ ...chapter, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Slug *</label>
              <input
                type="text"
                required
                value={chapter.slug}
                onChange={(e) => setChapter({ ...chapter, slug: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Display Order</label>
              <input
                type="number"
                value={chapter.displayOrder || 0}
                onChange={(e) => setChapter({ ...chapter, displayOrder: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select
                value={chapter.status}
                onChange={(e) => setChapter({ ...chapter, status: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="draft">Draft</option>
                <option value="in_review">In Review</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6">
            <button
              type="button"
              onClick={() => navigate(`/ops/subjects/${unitId}`)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-md text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium disabled:opacity-50"
            >
              {saving ? 'Saving...' : (isEditing ? 'Update Chapter' : 'Create Chapter')}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default ChapterEditor;
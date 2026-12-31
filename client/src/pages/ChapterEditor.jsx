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
        const unitRes = await api.getUnit(unitId);
        const parentUnit = unitRes.data?.unit || unitRes.data;
        body.unitId = unitId;
        if (parentUnit?.subjectId) body.subjectId = parentUnit.subjectId;
        await api.createChapter(body);
      }
      navigate(-1);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2ECFF] pb-5">
        <div>
          <p className="aroha-eyebrow">Chapter Details</p>
          <h1 className="aroha-heading mt-1 text-2xl sm:text-3xl">
            {isEditing ? 'Edit Chapter' : 'Create Chapter'}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {isEditing ? 'Modify chapter details' : 'Add a chapter to this unit'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="aroha-btn-secondary py-2 text-xs"
        >
          Back
        </button>
      </header>

      <div>
        {error && (
          <div className="p-4 bg-[#EBF2FF] ring-1 ring-[#2563EB]/25 text-[#0A1628] text-sm rounded-2xl mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="rounded-[24px] bg-white shadow-glass p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Title *</label>
              <input
                type="text"
                required
                value={chapter.title}
                onChange={(e) => setChapter({ ...chapter, title: e.target.value })}
                className="aroha-input"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Slug *</label>
              <input
                type="text"
                required
                value={chapter.slug}
                onChange={(e) => setChapter({ ...chapter, slug: e.target.value })}
                className="aroha-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Display Order</label>
              <input
                type="number"
                value={chapter.displayOrder || 0}
                onChange={(e) => setChapter({ ...chapter, displayOrder: parseInt(e.target.value) || 0 })}
                className="aroha-input tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Status</label>
              <select
                value={chapter.status}
                onChange={(e) => setChapter({ ...chapter, status: e.target.value })}
                className="aroha-input"
              >
                <option value="draft">Draft</option>
                <option value="in_review">In Review</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="aroha-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="aroha-btn-primary"
            >
              {saving ? 'Saving...' : (isEditing ? 'Update Chapter' : 'Create Chapter')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ChapterEditor;
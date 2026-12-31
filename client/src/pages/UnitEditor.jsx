import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { api } from '../api.js';

export function UnitEditor() {
  const { unitId } = useParams();
  const { pathname } = useLocation();
  const basePath = pathname.startsWith('/super-admin') ? '/super-admin' : '/ops';
  const [searchParams] = useSearchParams();
  const subjectOfferingId = searchParams.get('subjectOfferingId');
  const isEditing = unitId !== 'new';
  
  const [unit, setUnit] = useState({
    unitNumber: 1,
    title: '',
    slug: '',
    description: '',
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
          const res = await api.getUnit(unitId);
          if (!mounted) return;
          const u = res.data?.unit || res.data;
          setUnit({
            unitNumber: u.unitNumber,
            title: u.title || '',
            slug: u.slug || '',
            description: u.description || '',
            displayOrder: u.displayOrder || 0,
            status: u.status || 'draft',
            subjectOfferingId: u.subjectOfferingId || '',
            subjectId: u.subjectId || '',
          });
        } catch (err) {
          if (mounted) setError(err.message);
        }
      };
      load();
      return () => { mounted = false; };
    } else if (subjectOfferingId) {
      // Pre-fill subjectOfferingId for new units
      let mounted = true;
      const loadUnits = async () => {
        try {
          const res = await api.listUnits({ subjectOfferingId });
          if (!mounted) return;
          const units = res.data?.items || [];
          const maxUnitNumber = units.length > 0 
            ? Math.max(...units.map(u => u.unitNumber || 0)) 
            : 0;
          const maxDisplayOrder = units.length > 0
            ? Math.max(...units.map(u => u.displayOrder || 0))
            : 0;
          setUnit(prev => ({
            ...prev,
            unitNumber: maxUnitNumber + 1,
            displayOrder: maxDisplayOrder + 1,
          }));
        } catch (err) {
          console.error('Failed to load units:', err);
        }
      };
      loadUnits();
      return () => { mounted = false; };
    }
  }, [unitId, subjectOfferingId, isEditing]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const body = {
        unitNumber: parseInt(unit.unitNumber, 10),
        title: unit.title,
        slug: unit.slug,
        description: unit.description,
        displayOrder: parseInt(unit.displayOrder, 10),
        status: unit.status,
      };
      
      if (isEditing) {
        await api.updateUnit(unitId, body);
      } else {
        if (!subjectOfferingId) {
          throw new Error('Subject offering ID is required');
        }
        const offRes = await api.getSubjectOffering(subjectOfferingId).catch(() => null);
        const off = offRes?.data?.subjectOffering || offRes?.data;
        if (off?.subjectId) {
          body.subjectId = off.subjectId;
          body.subjectOfferingId = off._id;
        } else {
          const ensured = await api.ensureSubjectOffering(subjectOfferingId);
          body.subjectId = ensured.data?.subject?._id;
          body.subjectOfferingId = ensured.data?.subjectOffering?._id;
        }
        await api.createUnit(body);
      }
      navigate(`${basePath}/subjects/${subjectOfferingId || unit.subjectOfferingId || unit.subjectId}`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2ECFF] pb-5">
        <div>
          <p className="aroha-eyebrow">Unit Details</p>
          <h1 className="aroha-heading mt-1 text-2xl sm:text-3xl">
            {isEditing ? 'Edit Unit' : 'Create Unit'}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {isEditing ? 'Modify unit details and syllabus wording' : 'Add a new unit to this subject'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(`${basePath}/subjects/${subjectOfferingId || unit.subjectOfferingId || unit.subjectId}`)}
          className="aroha-btn-secondary py-2 text-xs"
        >
          Back to Subject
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
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Unit Number *</label>
              <input
                type="number"
                required
                value={unit.unitNumber}
                onChange={(e) => setUnit({ ...unit, unitNumber: e.target.value })}
                className="aroha-input tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Title *</label>
              <input
                type="text"
                required
                value={unit.title}
                onChange={(e) => setUnit({ ...unit, title: e.target.value })}
                className="aroha-input"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Slug *</label>
              <input
                type="text"
                required
                value={unit.slug}
                onChange={(e) => setUnit({ ...unit, slug: e.target.value })}
                className="aroha-input"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Description</label>
              <textarea
                rows={3}
                value={unit.description || ''}
                onChange={(e) => setUnit({ ...unit, description: e.target.value })}
                className="aroha-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Display Order</label>
              <input
                type="number"
                value={unit.displayOrder || 0}
                onChange={(e) => setUnit({ ...unit, displayOrder: parseInt(e.target.value) || 0 })}
                className="aroha-input tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#475569] mb-2">Status</label>
              <select
                value={unit.status}
                onChange={(e) => setUnit({ ...unit, status: e.target.value })}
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
              onClick={() => navigate(`${basePath}/subjects/${subjectOfferingId || unit.subjectOfferingId || unit.subjectId}`)}
              className="aroha-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="aroha-btn-primary"
            >
              {saving ? 'Saving...' : (isEditing ? 'Update Unit' : 'Create Unit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default UnitEditor;
import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';

export function UnitEditor() {
  const { unitId } = useParams();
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
        body.subjectOfferingId = subjectOfferingId;
        await api.createUnit(body);
      }
      navigate(`/ops/subjects/${subjectOfferingId || unit.subjectOfferingId}`);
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
              {isEditing ? 'Edit Unit' : 'Create Unit'}
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              {isEditing ? 'Modify unit details' : 'Add a new unit to subject offering'}
            </p>
          </div>
          <button
            onClick={() => navigate(`/ops/subjects/${subjectOfferingId || unit.subjectOfferingId}`)}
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
              <label className="block text-sm font-medium text-gray-700 mb-2">Unit Number *</label>
              <input
                type="number"
                required
                value={unit.unitNumber}
                onChange={(e) => setUnit({ ...unit, unitNumber: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
              <input
                type="text"
                required
                value={unit.title}
                onChange={(e) => setUnit({ ...unit, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Slug *</label>
              <input
                type="text"
                required
                value={unit.slug}
                onChange={(e) => setUnit({ ...unit, slug: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <textarea
                rows={3}
                value={unit.description || ''}
                onChange={(e) => setUnit({ ...unit, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Display Order</label>
              <input
                type="number"
                value={unit.displayOrder || 0}
                onChange={(e) => setUnit({ ...unit, displayOrder: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select
                value={unit.status}
                onChange={(e) => setUnit({ ...unit, status: e.target.value })}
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
              onClick={() => navigate(`/ops/subjects/${subjectOfferingId || unit.subjectOfferingId}`)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-md text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium disabled:opacity-50"
            >
              {saving ? 'Saving...' : (isEditing ? 'Update Unit' : 'Create Unit')}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default UnitEditor;
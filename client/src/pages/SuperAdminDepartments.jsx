import { useState, useEffect } from 'react';
import { api } from '../api.js';

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function SuperAdminDepartments() {
  const [institutions, setInstitutions] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [overviewDepts, setOverviewDepts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const [form, setForm] = useState({
    institutionId: '',
    name: '',
    code: '',
    description: '',
    scope: 'university_wide',
    status: 'published',
  });

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [instRes, deptRes, ovRes] = await Promise.all([
        api.listInstitutions({ limit: 100 }),
        api.listDisciplines({ limit: 100 }),
        api.getGlobalOverview().catch(() => null),
      ]);
      const instItems = instRes.data?.items || [];
      setInstitutions(instItems);
      setDepartments(deptRes.data?.items || []);
      setOverviewDepts(ovRes?.data?.departments || []);
      if (instItems.length > 0 && !form.institutionId) {
        setForm((f) => ({ ...f, institutionId: instItems[0]._id }));
      }
    } catch (err) {
      setError(err.message || 'Could not load departments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.institutionId || !form.name.trim() || !form.code.trim()) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.createDiscipline({
        institutionId: form.institutionId,
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        slug: slugify(form.code || form.name),
        description: form.description.trim() || undefined,
        scope: form.scope,
        status: form.status,
      });
      setForm((f) => ({ ...f, name: '', code: '', description: '' }));
      setMessage('Department created.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to create department.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (dept) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    const nextStatus = dept.status === 'published' ? 'archived' : 'published';
    try {
      await api.updateDiscipline(dept._id, { status: nextStatus });
      setMessage(`Department ${nextStatus === 'published' ? 'activated' : 'archived'}.`);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to update department status.');
    } finally {
      setBusy(false);
    }
  };

  const statsMap = new Map(overviewDepts.map((d) => [String(d._id), d]));

  return (
    <div className="space-y-8">
      <header className="border-b border-[#E2ECFF] pb-6">
        <p className="aroha-eyebrow">Department Governance</p>
        <h1 className="aroha-heading mt-2 text-3xl">Departments</h1>
        <p className="mt-2 text-sm text-[#475569]">
          Create and manage departments dynamically across universities (EE, ECE, CSE, and future departments).
        </p>
      </header>

      {error && (
        <div role="alert" className="aroha-card-sm border-[#93C5FD] bg-[#EBF2FF]/60 p-4 text-sm text-[#0A1628]">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="aroha-card-sm bg-[#EBF2FF] p-4 text-sm text-[#2563EB]">
          {message}
        </div>
      )}

      <form onSubmit={handleCreate} className="aroha-card-sm space-y-4 p-6">
        <h2 className="text-base font-semibold text-[#0A1628]">Add Department</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            required
            value={form.institutionId}
            onChange={(e) => setForm({ ...form, institutionId: e.target.value })}
            aria-label="University"
            className="aroha-input"
          >
            <option value="">Select university</option>
            {institutions.map((u) => (
              <option key={u._id} value={u._id}>{u.name} ({u.code})</option>
            ))}
          </select>
          <input
            type="text"
            required
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            placeholder="Code (e.g. EE)"
            className="aroha-input"
          />
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Department name"
            className="aroha-input lg:col-span-2"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Short description (optional)"
            className="aroha-input sm:col-span-2"
          />
          <button
            type="submit"
            disabled={busy || institutions.length === 0}
            className="aroha-btn-primary disabled:opacity-50"
          >
            Create Department
          </button>
        </div>
        {institutions.length === 0 && (
          <p className="text-xs text-[#475569]">
            Add a university first under Academic Structure before creating departments.
          </p>
        )}
      </form>

      {loading ? (
        <div className="aroha-card-sm p-8 text-center text-sm text-[#475569]">Loading departments...</div>
      ) : departments.length === 0 ? (
        <div className="aroha-card-sm p-8 text-center text-sm text-[#475569]">
          No departments found yet.
        </div>
      ) : (
        <div className="aroha-card-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
              <tr>
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Admins</th>
                <th className="px-5 py-3">Subjects</th>
                <th className="px-5 py-3">Topics</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECFF]">
              {departments.map((dept) => {
                const st = statsMap.get(String(dept._id));
                return (
                  <tr key={dept._id} className="hover:bg-[#F8FAFF]">
                    <td className="px-5 py-3.5 font-semibold text-[#0A1628]">{dept.code}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0A1628]">{dept.name}</p>
                      {dept.description && <p className="text-xs text-[#475569]">{dept.description}</p>}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-[#0A1628]">{st?.admins ?? 0}</td>
                    <td className="px-5 py-3.5 tabular-nums text-[#0A1628]">{st?.subjects ?? 0}</td>
                    <td className="px-5 py-3.5 tabular-nums text-[#0A1628]">{st?.topics ?? 0}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          dept.status === 'published'
                            ? 'bg-[#EBF2FF] text-[#2563EB]'
                            : 'bg-[#F8FAFF] text-[#475569] border border-[#E2ECFF]'
                        }`}
                      >
                        {dept.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleStatus(dept)}
                        className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] disabled:opacity-50"
                      >
                        {dept.status === 'published' ? 'Archive' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default SuperAdminDepartments;

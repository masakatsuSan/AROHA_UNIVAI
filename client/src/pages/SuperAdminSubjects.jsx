import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function SuperAdminSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [years, setYears] = useState([]);
  const [curricula, setCurricula] = useState([]);
  const [admins, setAdmins] = useState([]);

  const [filterDeptId, setFilterDeptId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const [form, setForm] = useState({
    institutionId: '',
    programmeId: '',
    disciplineId: '',
    academicYearId: '',
    semesterNumber: '5',
    curriculumVersionId: '',
    assignedAdminId: '',
    subjectCode: '',
    title: '',
    description: '',
    status: 'draft',
  });

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sRes, uRes, pRes, dRes, yRes, cRes, aRes] = await Promise.all([
        api.listSubjects({ limit: 100 }),
        api.listInstitutions({ limit: 100 }),
        api.listProgrammes({ limit: 100 }),
        api.listDisciplines({ limit: 100 }),
        api.listAcademicYears({ limit: 100 }),
        api.listCurriculumVersions({ limit: 100 }),
        api.listAdmins().catch(() => ({ data: { admins: [] } })),
      ]);
      const uItems = uRes.data?.items || [];
      setSubjects(sRes.data?.items || []);
      setUniversities(uItems);
      setPrograms(pRes.data?.items || []);
      setDepartments(dRes.data?.items || []);
      setYears(yRes.data?.items || []);
      setCurricula(cRes.data?.items || []);
      setAdmins(aRes.data?.admins || []);
      if (uItems.length > 0 && !form.institutionId) {
        setForm((f) => ({ ...f, institutionId: uItems[0]._id }));
      }
    } catch (err) {
      setError(err.message || 'Could not load subjects.');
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
    if (!form.institutionId || !form.title.trim() || !form.subjectCode.trim()) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const selectedDept = departments.find((d) => d._id === form.disciplineId);
      await api.createSubject({
        institutionId: form.institutionId,
        programmeId: form.programmeId || undefined,
        disciplineId: form.disciplineId || undefined,
        disciplineScopes: selectedDept ? [selectedDept.code] : ['COMMON'],
        academicYearId: form.academicYearId || undefined,
        semesterNumber: form.semesterNumber ? Number(form.semesterNumber) : undefined,
        curriculumVersionId: form.curriculumVersionId || undefined,
        assignedAdminId: form.assignedAdminId || undefined,
        subjectCode: form.subjectCode.trim().toUpperCase(),
        title: form.title.trim(),
        slug: slugify(`${form.subjectCode}-${form.title}`),
        description: form.description.trim() || undefined,
        status: form.status,
      });
      setForm((f) => ({ ...f, subjectCode: '', title: '', description: '' }));
      setMessage('Subject created and linked to department workspace.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to create subject.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (subj) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    const next = subj.status === 'published' ? 'archived' : 'published';
    try {
      await api.updateSubject(subj._id, { status: next });
      setMessage(`Subject status updated to ${next}.`);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to update subject.');
    } finally {
      setBusy(false);
    }
  };

  const deptById = new Map(departments.map((d) => [String(d._id), d]));
  const visibleSubjects = filterDeptId
    ? subjects.filter((s) => String(s.disciplineId) === filterDeptId)
    : subjects;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2ECFF] pb-6">
        <div>
          <p className="aroha-eyebrow">Curriculum Catalogue</p>
          <h1 className="aroha-heading mt-2 text-3xl">Global Subjects</h1>
          <p className="mt-2 text-sm text-[#475569]">
            Create dynamic subjects linked to university, program, department, academic year, semester, and assigned admin.
          </p>
        </div>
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
        <h2 className="text-base font-semibold text-[#0A1628]">Create Subject</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            required
            value={form.institutionId}
            onChange={(e) => setForm({ ...form, institutionId: e.target.value })}
            aria-label="University"
            className="aroha-input"
          >
            <option value="">University</option>
            {universities.map((u) => <option key={u._id} value={u._id}>{u.code}</option>)}
          </select>
          <select
            value={form.programmeId}
            onChange={(e) => setForm({ ...form, programmeId: e.target.value })}
            aria-label="Program"
            className="aroha-input"
          >
            <option value="">Program (optional)</option>
            {programs.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <select
            value={form.disciplineId}
            onChange={(e) => setForm({ ...form, disciplineId: e.target.value })}
            aria-label="Department"
            className="aroha-input"
          >
            <option value="">Department (optional)</option>
            {departments.map((d) => <option key={d._id} value={d._id}>{d.code} · {d.name}</option>)}
          </select>
          <select
            value={form.academicYearId}
            onChange={(e) => setForm({ ...form, academicYearId: e.target.value })}
            aria-label="Academic year"
            className="aroha-input"
          >
            <option value="">Academic Year</option>
            {years.map((y) => <option key={y._id} value={y._id}>{y.label}</option>)}
          </select>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="number"
            min="1"
            max="16"
            placeholder="Semester #"
            value={form.semesterNumber}
            onChange={(e) => setForm({ ...form, semesterNumber: e.target.value })}
            className="aroha-input"
          />
          <select
            value={form.curriculumVersionId}
            onChange={(e) => setForm({ ...form, curriculumVersionId: e.target.value })}
            aria-label="Curriculum version"
            className="aroha-input"
          >
            <option value="">Curriculum version</option>
            {curricula.map((c) => <option key={c._id} value={c._id}>{c.version}</option>)}
          </select>
          <select
            value={form.assignedAdminId}
            onChange={(e) => setForm({ ...form, assignedAdminId: e.target.value })}
            aria-label="Assigned admin"
            className="aroha-input"
          >
            <option value="">Assign admin (optional)</option>
            {admins.map((a) => (
              <option key={a._id || a.id} value={a._id || a.id}>
                {a.fullName ? `${a.fullName} · ` : ''}{a.email}
              </option>
            ))}
          </select>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            aria-label="Status"
            className="aroha-input"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            required
            placeholder="Subject code (e.g. EE-PC501)"
            value={form.subjectCode}
            onChange={(e) => setForm({ ...form, subjectCode: e.target.value.toUpperCase() })}
            className="aroha-input"
          />
          <input
            required
            placeholder="Subject title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="aroha-input lg:col-span-2"
          />
          <button
            type="submit"
            disabled={busy || universities.length === 0}
            className="aroha-btn-primary disabled:opacity-50"
          >
            Save Subject
          </button>
        </div>
        <input
          placeholder="Short description / syllabus reference note (optional)"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="aroha-input w-full"
        />
      </form>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#0A1628]">
            Registered Subjects ({visibleSubjects.length})
          </h2>
          <select
            value={filterDeptId}
            onChange={(e) => setFilterDeptId(e.target.value)}
            aria-label="Filter by department"
            className="aroha-input w-auto"
          >
            <option value="">All departments</option>
            {departments.map((d) => <option key={d._id} value={d._id}>{d.code} · {d.name}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="aroha-card-sm p-10 text-center text-sm text-[#475569]">Loading subjects...</div>
        ) : visibleSubjects.length === 0 ? (
          <div className="aroha-card-sm p-10 text-center text-sm text-[#475569]">
            No subjects found in the catalogue yet.
          </div>
        ) : (
          <div className="aroha-card-sm overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                <tr>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Sem</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECFF]">
                {visibleSubjects.map((subj) => {
                  const dept = subj.disciplineId ? deptById.get(String(subj.disciplineId)) : null;
                  return (
                    <tr key={subj._id} className="hover:bg-[#F8FAFF]">
                      <td className="px-5 py-3.5 font-medium text-[#0A1628]">{subj.title || subj.name}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#475569]">{subj.subjectCode || subj.code || '—'}</td>
                      <td className="px-5 py-3.5 text-[#475569]">
                        {dept?.code || (subj.disciplineScopes || []).join(', ') || '—'}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums text-[#475569]">{subj.semesterNumber || '—'}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          subj.status === 'published'
                            ? 'bg-[#EBF2FF] text-[#2563EB]'
                            : 'border border-[#E2ECFF] bg-[#F8FAFF] text-[#475569]'
                        }`}>
                          {subj.status || 'draft'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 flex items-center gap-3">
                        <Link
                          to={`/super-admin/subjects/${subj._id}`}
                          className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          Open Workspace
                        </Link>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleStatus(subj)}
                          className="text-xs font-medium text-[#475569] hover:text-[#0A1628] disabled:opacity-50"
                        >
                          {subj.status === 'published' ? 'Archive' : 'Publish'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default SuperAdminSubjects;
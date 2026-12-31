import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Plus, Upload } from 'lucide-react';
import { api } from '../api.js';

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function OperatorSubjectsPage() {
  const [department, setDepartment] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  const [form, setForm] = useState({
    subjectCode: '',
    title: '',
    semesterNumber: '5',
    description: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const dashRes = await api.getDepartmentDashboard();
      const dash = dashRes?.data || {};
      setDepartment(dash.department || null);
      setSubjects(dash.subjects || []);
    } catch (err) {
      setError(err.message || 'Could not load department subjects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateDraft = async (e) => {
    e.preventDefault();
    if (!department) {
      setError('Your account is not assigned to a department yet. Ask your Super Admin to assign one.');
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await api.createSubject({
        institutionId: department.institutionId,
        disciplineId: department._id,
        disciplineScopes: department.code ? [department.code] : ['COMMON'],
        semesterNumber: form.semesterNumber ? Number(form.semesterNumber) : undefined,
        subjectCode: form.subjectCode.trim().toUpperCase(),
        title: form.title.trim(),
        slug: slugify(`${form.subjectCode}-${form.title}`),
        description: form.description.trim() || undefined,
        status: 'draft',
      });
      setForm({ subjectCode: '', title: '', semesterNumber: '5', description: '' });
      setShowCreate(false);
      setMessage('Draft subject created and initialized for unit uploads.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not create draft subject.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2ECFF] pb-6">
        <div>
          <p className="aroha-eyebrow">
            {department ? `${department.code} · Subjects & Units` : 'Subjects & Units'}
          </p>
          <h1 className="aroha-heading mt-2 text-3xl sm:text-4xl">
            Manage Subjects & Unit Uploads
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#475569]">
            Create draft subjects inside your department, open any subject workspace to add units,
            chapters, topics, theory blocks, and attachments, or import a full syllabus via CSV/JSON.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/ops/import" className="aroha-btn-secondary py-2 text-xs">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bulk Import</span>
          </Link>
          <button
            type="button"
            onClick={() => setShowCreate((open) => !open)}
            className="aroha-btn-primary py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showCreate ? 'Close Form' : 'New Draft Subject'}</span>
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="aroha-card-sm bg-[#EBF2FF] p-4 text-sm text-[#0A1628] ring-1 ring-[#2563EB]/25">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="aroha-card-sm bg-[#EBF2FF] p-4 text-sm font-medium text-[#2563EB]">
          {message}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreateDraft} className="aroha-card-sm space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0A1628]">
              Create Draft Subject
            </h2>
            <span className="rounded-full bg-[#EBF2FF] px-3 py-1 text-xs font-medium text-[#2563EB]">
              {department ? `${department.code} · Saved as Draft` : 'No department assigned'}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="op-subj-code" className="mb-1 block text-xs font-medium text-[#475569]">
                Subject Code *
              </label>
              <input
                id="op-subj-code"
                required
                value={form.subjectCode}
                onChange={(e) => setForm({ ...form, subjectCode: e.target.value.toUpperCase() })}
                placeholder="e.g. PCC-CS501"
                className="aroha-input uppercase"
              />
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="op-subj-title" className="mb-1 block text-xs font-medium text-[#475569]">
                Subject Title *
              </label>
              <input
                id="op-subj-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Compiler Design"
                className="aroha-input"
              />
            </div>
            <div>
              <label htmlFor="op-subj-sem" className="mb-1 block text-xs font-medium text-[#475569]">
                Semester
              </label>
              <input
                id="op-subj-sem"
                type="number"
                min="1"
                max="16"
                value={form.semesterNumber}
                onChange={(e) => setForm({ ...form, semesterNumber: e.target.value })}
                className="aroha-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="op-subj-desc" className="mb-1 block text-xs font-medium text-[#475569]">
              Syllabus Description (optional)
            </label>
            <input
              id="op-subj-desc"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Official MAKAUT syllabus version or paper reference"
              className="aroha-input w-full"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#475569]">
              Draft subjects remain hidden from students until approved and published by Super Admin.
            </p>
            <button
              type="submit"
              disabled={saving || !department}
              className="aroha-btn-primary py-2 text-xs disabled:opacity-50"
            >
              {saving ? 'Creating...' : 'Create Draft Subject'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="aroha-card-sm p-12 text-center text-sm text-[#475569]">
          Loading subjects...
        </div>
      ) : subjects.length === 0 ? (
        <div className="aroha-card-sm p-12 text-center">
          <BookOpen className="mx-auto h-7 w-7 text-[#93C5FD]" strokeWidth={1.75} aria-hidden="true" />
          <p className="mt-3 font-medium text-[#0A1628]">No subjects in this workspace yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#475569]">
            Create your first draft subject above or use Bulk Import to bring in an entire syllabus in seconds.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="aroha-btn-primary py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Draft Subject</span>
            </button>
            <Link to="/ops/import" className="aroha-btn-secondary py-2 text-xs">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bulk Import CSV/JSON</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subj) => (
            <Link
              key={subj._id}
              to={`/ops/subjects/${subj._id}`}
              className="aroha-card-sm group flex flex-col justify-between p-6 transition hover:shadow-[0_14px_34px_-16px_rgba(37,99,235,0.2)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#EBF2FF] text-[#2563EB]">
                    <BookOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB]">
                    {subj.status || 'draft'}
                  </span>
                </div>
                <p className="mt-4 font-mono text-xs text-[#475569]">
                  {subj.subjectCode || 'Core'}
                  {subj.semesterNumber ? ` · Semester ${subj.semesterNumber}` : ''}
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-[#0A1628] transition group-hover:text-[#2563EB]">
                  {subj.title || subj.name}
                </h3>
                <p className="mt-1.5 text-xs text-[#475569]">
                  Upload units, syllabus PDFs, chapters, topics, and mapped PYQs.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB]">
                <span>Open Unit Workspace</span>
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default OperatorSubjectsPage;

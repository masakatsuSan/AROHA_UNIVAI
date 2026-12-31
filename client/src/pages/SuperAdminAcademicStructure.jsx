import { useState, useEffect } from 'react';
import { api } from '../api.js';

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const TABS = [
  { id: 'universities', label: 'Universities' },
  { id: 'programs', label: 'Programs' },
  { id: 'years', label: 'Academic Years' },
  { id: 'semesters', label: 'Semesters' },
  { id: 'curricula', label: 'Curriculum Versions' },
];

export function SuperAdminAcademicStructure() {
  const [tab, setTab] = useState('universities');
  const [universities, setUniversities] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [years, setYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [curricula, setCurricula] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const [uniForm, setUniForm] = useState({ name: '', code: '' });
  const [progForm, setProgForm] = useState({ institutionId: '', name: '', code: '' });
  const [yearForm, setYearForm] = useState({
    institutionId: '',
    programmeId: '',
    label: '',
    yearNumber: '3',
    semesterNumbers: '5,6',
  });
  const [semForm, setSemForm] = useState({
    institutionId: '',
    programmeId: '',
    academicYearId: '',
    semesterNumber: '5',
    label: '',
  });
  const [currForm, setCurrForm] = useState({ institutionId: '', name: '', version: '' });

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [uRes, pRes, yRes, sRes, cRes] = await Promise.all([
        api.listInstitutions({ limit: 100 }),
        api.listProgrammes({ limit: 100 }),
        api.listAcademicYears({ limit: 100 }),
        api.listSemesters({ limit: 100 }),
        api.listCurriculumVersions({ limit: 100 }),
      ]);
      const uItems = uRes.data?.items || [];
      setUniversities(uItems);
      setPrograms(pRes.data?.items || []);
      setYears(yRes.data?.items || []);
      setSemesters(sRes.data?.items || []);
      setCurricula(cRes.data?.items || []);
      if (uItems.length > 0) {
        const defaultInst = uItems[0]._id;
        setProgForm((f) => ({ ...f, institutionId: f.institutionId || defaultInst }));
        setYearForm((f) => ({ ...f, institutionId: f.institutionId || defaultInst }));
        setSemForm((f) => ({ ...f, institutionId: f.institutionId || defaultInst }));
        setCurrForm((f) => ({ ...f, institutionId: f.institutionId || defaultInst }));
      }
    } catch (err) {
      setError(err.message || 'Could not load academic structure.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const submitAction = async (fn, successMsg, resetFn) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await fn();
      if (resetFn) resetFn();
      setMessage(successMsg);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Operation failed.');
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = (updater, doc) => {
    const next = doc.status === 'published' ? 'archived' : 'published';
    submitAction(
      () => updater(doc._id, { status: next }),
      `Status updated to ${next}.`
    );
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-[#E2ECFF] pb-6">
        <p className="aroha-eyebrow">Dynamic Hierarchy Configuration</p>
        <h1 className="aroha-heading mt-2 text-3xl">Academic Structure</h1>
        <p className="mt-2 text-sm text-[#475569]">
          Configure universities, programs, academic years, semester mappings, and curriculum versions stored directly in MongoDB.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 border-b border-[#E2ECFF]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              tab === t.id
                ? 'border-[#2563EB] text-[#2563EB]'
                : 'border-transparent text-[#475569] hover:text-[#0A1628]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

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

      {loading ? (
        <div className="aroha-card-sm p-8 text-center text-sm text-[#475569]">Loading academic hierarchy...</div>
      ) : tab === 'universities' ? (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitAction(
                () => api.createInstitution({
                  name: uniForm.name.trim(),
                  code: uniForm.code.trim().toUpperCase(),
                  slug: slugify(uniForm.code || uniForm.name),
                  status: 'published',
                }),
                'University added.',
                () => setUniForm({ name: '', code: '' })
              );
            }}
            className="aroha-card-sm grid gap-3 p-6 sm:grid-cols-4"
          >
            <input
              required
              placeholder="University name (e.g. MAKAUT)"
              value={uniForm.name}
              onChange={(e) => setUniForm({ ...uniForm, name: e.target.value })}
              className="aroha-input sm:col-span-2"
            />
            <input
              required
              placeholder="Code (e.g. MAKAUT)"
              value={uniForm.code}
              onChange={(e) => setUniForm({ ...uniForm, code: e.target.value.toUpperCase() })}
              className="aroha-input"
            />
            <button type="submit" disabled={busy} className="aroha-btn-primary">
              Add University
            </button>
          </form>

          <div className="aroha-card-sm overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                <tr>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">University</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECFF]">
                {universities.length === 0 ? (
                  <tr><td colSpan={4} className="px-5 py-8 text-center text-[#475569]">No universities yet.</td></tr>
                ) : (
                  universities.map((u) => (
                    <tr key={u._id}>
                      <td className="px-5 py-3 font-semibold text-[#0A1628]">{u.code}</td>
                      <td className="px-5 py-3 text-[#475569]">{u.name}</td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-xs font-medium text-[#2563EB]">
                          {u.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => toggleStatus(api.updateInstitution, u)}
                          className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          {u.status === 'published' ? 'Archive' : 'Publish'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'programs' ? (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitAction(
                () => api.createProgramme({
                  institutionId: progForm.institutionId,
                  name: progForm.name.trim(),
                  code: progForm.code.trim().toUpperCase(),
                  slug: slugify(progForm.name),
                  status: 'published',
                }),
                'Academic program added.',
                () => setProgForm((f) => ({ ...f, name: '', code: '' }))
              );
            }}
            className="aroha-card-sm grid gap-3 p-6 sm:grid-cols-4"
          >
            <select
              required
              value={progForm.institutionId}
              onChange={(e) => setProgForm({ ...progForm, institutionId: e.target.value })}
              className="aroha-input"
            >
              <option value="">University</option>
              {universities.map((u) => <option key={u._id} value={u._id}>{u.code}</option>)}
            </select>
            <input
              required
              placeholder="Program (e.g. Engineering)"
              value={progForm.name}
              onChange={(e) => setProgForm({ ...progForm, name: e.target.value })}
              className="aroha-input"
            />
            <input
              required
              placeholder="Code (e.g. ENG)"
              value={progForm.code}
              onChange={(e) => setProgForm({ ...progForm, code: e.target.value.toUpperCase() })}
              className="aroha-input"
            />
            <button type="submit" disabled={busy} className="aroha-btn-primary">
              Add Program
            </button>
          </form>

          <div className="aroha-card-sm overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                <tr>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Program</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECFF]">
                {programs.length === 0 ? (
                  <tr><td colSpan={4} className="px-5 py-8 text-center text-[#475569]">No programs yet.</td></tr>
                ) : (
                  programs.map((p) => (
                    <tr key={p._id}>
                      <td className="px-5 py-3 font-semibold text-[#0A1628]">{p.code}</td>
                      <td className="px-5 py-3 text-[#475569]">{p.name}</td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-xs font-medium text-[#2563EB]">
                          {p.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => toggleStatus(api.updateProgramme, p)}
                          className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          {p.status === 'published' ? 'Archive' : 'Publish'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'years' ? (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const semNums = yearForm.semesterNumbers
                .split(',')
                .map((s) => Number(s.trim()))
                .filter((n) => Number.isInteger(n) && n >= 1);
              submitAction(
                () => api.createAcademicYear({
                  institutionId: yearForm.institutionId,
                  programmeId: yearForm.programmeId || undefined,
                  label: yearForm.label.trim(),
                  yearNumber: Number(yearForm.yearNumber),
                  semesterNumbers: semNums,
                  displayOrder: Number(yearForm.yearNumber),
                  status: 'published',
                }),
                'Academic year added.',
                () => setYearForm((f) => ({ ...f, label: '' }))
              );
            }}
            className="aroha-card-sm grid gap-3 p-6 sm:grid-cols-5"
          >
            <select
              required
              value={yearForm.institutionId}
              onChange={(e) => setYearForm({ ...yearForm, institutionId: e.target.value })}
              className="aroha-input"
            >
              <option value="">University</option>
              {universities.map((u) => <option key={u._id} value={u._id}>{u.code}</option>)}
            </select>
            <input
              required
              placeholder="Label (e.g. 3rd Year)"
              value={yearForm.label}
              onChange={(e) => setYearForm({ ...yearForm, label: e.target.value })}
              className="aroha-input"
            />
            <input
              required
              type="number"
              min="1"
              max="10"
              placeholder="Year #"
              value={yearForm.yearNumber}
              onChange={(e) => setYearForm({ ...yearForm, yearNumber: e.target.value })}
              className="aroha-input"
            />
            <input
              placeholder="Semesters (e.g. 5,6)"
              value={yearForm.semesterNumbers}
              onChange={(e) => setYearForm({ ...yearForm, semesterNumbers: e.target.value })}
              className="aroha-input"
            />
            <button type="submit" disabled={busy} className="aroha-btn-primary">
              Add Year
            </button>
          </form>

          <div className="aroha-card-sm overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                <tr>
                  <th className="px-5 py-3">Year #</th>
                  <th className="px-5 py-3">Label</th>
                  <th className="px-5 py-3">Mapped Semesters</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECFF]">
                {years.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-[#475569]">No academic years configured.</td></tr>
                ) : (
                  years.map((y) => (
                    <tr key={y._id}>
                      <td className="px-5 py-3 tabular-nums font-semibold text-[#0A1628]">{y.yearNumber}</td>
                      <td className="px-5 py-3 text-[#0A1628]">{y.label}</td>
                      <td className="px-5 py-3 text-[#475569]">
                        {(y.semesterNumbers || []).map((n) => `Sem ${n}`).join(' · ') || '—'}
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-xs font-medium text-[#2563EB]">
                          {y.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => toggleStatus(api.updateAcademicYear, y)}
                          className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          {y.status === 'published' ? 'Archive' : 'Publish'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'semesters' ? (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitAction(
                () => api.createSemester({
                  institutionId: semForm.institutionId,
                  academicYearId: semForm.academicYearId || undefined,
                  semesterNumber: Number(semForm.semesterNumber),
                  label: semForm.label.trim() || `Semester ${semForm.semesterNumber}`,
                  status: 'published',
                }),
                'Semester added.',
                () => setSemForm((f) => ({ ...f, label: '' }))
              );
            }}
            className="aroha-card-sm grid gap-3 p-6 sm:grid-cols-5"
          >
            <select
              required
              value={semForm.institutionId}
              onChange={(e) => setSemForm({ ...semForm, institutionId: e.target.value })}
              className="aroha-input"
            >
              <option value="">University</option>
              {universities.map((u) => <option key={u._id} value={u._id}>{u.code}</option>)}
            </select>
            <select
              value={semForm.academicYearId}
              onChange={(e) => setSemForm({ ...semForm, academicYearId: e.target.value })}
              className="aroha-input"
            >
              <option value="">Academic Year</option>
              {years.map((y) => <option key={y._id} value={y._id}>{y.label}</option>)}
            </select>
            <input
              required
              type="number"
              min="1"
              max="16"
              placeholder="Semester #"
              value={semForm.semesterNumber}
              onChange={(e) => setSemForm({ ...semForm, semesterNumber: e.target.value })}
              className="aroha-input"
            />
            <input
              placeholder="Label (e.g. Semester 5)"
              value={semForm.label}
              onChange={(e) => setSemForm({ ...semForm, label: e.target.value })}
              className="aroha-input"
            />
            <button type="submit" disabled={busy} className="aroha-btn-primary">
              Add Semester
            </button>
          </form>

          <div className="aroha-card-sm overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                <tr>
                  <th className="px-5 py-3">Sem #</th>
                  <th className="px-5 py-3">Label</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECFF]">
                {semesters.length === 0 ? (
                  <tr><td colSpan={4} className="px-5 py-8 text-center text-[#475569]">No semesters configured.</td></tr>
                ) : (
                  semesters.map((s) => (
                    <tr key={s._id}>
                      <td className="px-5 py-3 tabular-nums font-semibold text-[#0A1628]">{s.semesterNumber}</td>
                      <td className="px-5 py-3 text-[#0A1628]">{s.label}</td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-xs font-medium text-[#2563EB]">
                          {s.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => toggleStatus(api.updateSemester, s)}
                          className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          {s.status === 'published' ? 'Archive' : 'Publish'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitAction(
                () => api.createCurriculumVersion({
                  institutionId: currForm.institutionId,
                  name: currForm.name.trim(),
                  version: currForm.version.trim(),
                  status: 'draft',
                }),
                'Curriculum version created.',
                () => setCurrForm((f) => ({ ...f, name: '', version: '' }))
              );
            }}
            className="aroha-card-sm grid gap-3 p-6 sm:grid-cols-4"
          >
            <select
              required
              value={currForm.institutionId}
              onChange={(e) => setCurrForm({ ...currForm, institutionId: e.target.value })}
              className="aroha-input"
            >
              <option value="">University</option>
              {universities.map((u) => <option key={u._id} value={u._id}>{u.code}</option>)}
            </select>
            <input
              required
              placeholder="Curriculum name"
              value={currForm.name}
              onChange={(e) => setCurrForm({ ...currForm, name: e.target.value })}
              className="aroha-input"
            />
            <input
              required
              placeholder="Version (e.g. 2024-R1)"
              value={currForm.version}
              onChange={(e) => setCurrForm({ ...currForm, version: e.target.value })}
              className="aroha-input"
            />
            <button type="submit" disabled={busy} className="aroha-btn-primary">
              Add Version
            </button>
          </form>

          <div className="aroha-card-sm overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-xs font-medium uppercase tracking-[0.08em] text-[#475569]">
                <tr>
                  <th className="px-5 py-3">Version</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECFF]">
                {curricula.length === 0 ? (
                  <tr><td colSpan={4} className="px-5 py-8 text-center text-[#475569]">No curriculum versions yet.</td></tr>
                ) : (
                  curricula.map((c) => (
                    <tr key={c._id}>
                      <td className="px-5 py-3 font-medium text-[#0A1628]">{c.version}</td>
                      <td className="px-5 py-3 text-[#475569]">{c.name}</td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-xs font-medium text-[#2563EB]">
                          {c.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => toggleStatus(api.updateCurriculumVersion, c)}
                          className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          {c.status === 'published' ? 'Archive' : 'Publish'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default SuperAdminAcademicStructure;

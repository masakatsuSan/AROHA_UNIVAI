import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  FileText,
  Link2,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { PyqModuleLinkDrawer } from '../components/PyqModuleLinkDrawer.jsx';

const QUESTION_TYPES = [
  { value: 'short', label: 'Short Answer' },
  { value: 'long', label: 'Long Answer' },
  { value: 'mcq', label: 'MCQ' },
  { value: 'numerical', label: 'Numerical' },
  { value: 'derivation', label: 'Derivation' },
  { value: 'programming', label: 'Programming' },
];

function theoryStatusLabel(status) {
  if (status === 'published') return 'Published';
  if (status === 'approved') return 'Approved';
  if (status === 'in_review' || status === 'changes_requested') return 'In Review';
  if (status === 'draft') return 'Draft';
  return 'Missing';
}

export function PyqManagerPage() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const basePath = pathname.startsWith('/super-admin') ? '/super-admin' : '/ops';

  const [activeTab, setActiveTab] = useState('bank'); // 'bank' | 'matrix' | 'create'
  const [subjects, setSubjects] = useState([]);
  const [pyqs, setPyqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  // Filters
  const [filterSubjectId, setFilterSubjectId] = useState('');
  const [filterMappingState, setFilterMappingState] = useState('all'); // 'all' | 'unmapped' | 'mapped'
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Linking drawer state
  const [linkingPyq, setLinkingPyq] = useState(null);

  // Coverage Matrix state
  const [matrixSubjectId, setMatrixSubjectId] = useState('');
  const [coverage, setCoverage] = useState(null);
  const [coverageLoading, setCoverageLoading] = useState(false);

  // Create Draft PYQ form (with optional immediate theory-module link)
  const [form, setForm] = useState({
    subjectId: '',
    questionText: '',
    questionType: 'short',
    marks: '5',
    year: '',
    session: '',
    sourceLocator: '',
    solution: '',
    initialTopicId: '',
    initialWeightage: '5',
  });
  const [createTopics, setCreateTopics] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [subjRes, pyqRes] = await Promise.all([
        user?.role === 'super_admin'
          ? api.listSubjects({ limit: 100 })
          : api.getDepartmentDashboard(),
        api.listPyqs({ limit: 100, includeMappings: 'true' }),
      ]);
      const loadedSubjects =
        user?.role === 'super_admin'
          ? subjRes?.data?.items || []
          : subjRes?.data?.subjects || [];
      setSubjects(loadedSubjects);
      setPyqs(pyqRes?.data?.items || []);
      if (loadedSubjects.length > 0) {
        setForm((prev) => ({
          ...prev,
          subjectId: prev.subjectId || loadedSubjects[0]._id,
        }));
        setMatrixSubjectId((prev) => prev || loadedSubjects[0]._id);
      }
    } catch (err) {
      setError(err.message || 'Could not load PYQs.');
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load topics for the Create form subject
  useEffect(() => {
    if (!form.subjectId) {
      setCreateTopics([]);
      return;
    }
    let active = true;
    api
      .getUnitTree(form.subjectId)
      .then((res) => {
        if (!active) return;
        const flat = [];
        for (const unit of res.data?.tree || []) {
          for (const ch of unit.chapters || []) {
            for (const topic of ch.topics || []) {
              flat.push({
                _id: topic._id,
                label: `Module ${unit.unitNumber} · ${ch.title} · ${topic.title}`,
              });
            }
          }
        }
        setCreateTopics(flat);
      })
      .catch(() => {
        if (active) setCreateTopics([]);
      });
    return () => {
      active = false;
    };
  }, [form.subjectId]);

  // Load module weightage coverage matrix when viewing Matrix tab
  const loadCoverage = useCallback(async (subjId) => {
    if (!subjId) return;
    setCoverageLoading(true);
    setError(null);
    try {
      const res = await api.getSubjectPyqCoverage(subjId);
      setCoverage(res.data || null);
    } catch (err) {
      setError(err.message || 'Could not load module weightage coverage.');
      setCoverage(null);
    } finally {
      setCoverageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'matrix' && matrixSubjectId) {
      loadCoverage(matrixSubjectId);
    }
  }, [activeTab, matrixSubjectId, loadCoverage]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.subjectId) {
      setError('Select a subject before creating a PYQ.');
      return;
    }
    const parsedMarks = parseInt(form.marks, 10);
    if (Number.isNaN(parsedMarks) || parsedMarks < 0) {
      setError('Enter a valid non-negative integer for marks.');
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const payload = {
        subjectId: form.subjectId,
        questionText: form.questionText.trim(),
        questionType: form.questionType,
        marks: parsedMarks,
        status: 'draft',
      };
      if (form.year) payload.year = parseInt(form.year, 10);
      if (form.session.trim()) payload.session = form.session.trim();
      if (form.sourceLocator.trim()) payload.sourceLocator = form.sourceLocator.trim();
      if (form.solution.trim()) payload.solution = form.solution.trim();

      const createdRes = await api.createPyq(payload);
      const createdPyq = createdRes.data;

      if (form.initialTopicId && createdPyq?._id) {
        const w = form.initialWeightage !== '' ? Number(form.initialWeightage) : parsedMarks;
        await api.mapPyqToTopic(createdPyq._id, form.initialTopicId, {
          weightageMarks: Number.isFinite(w) && w >= 0 ? w : parsedMarks,
          isPrimary: true,
          relevance: 'core',
        });
      }

      setForm((prev) => ({
        ...prev,
        questionText: '',
        year: '',
        session: '',
        sourceLocator: '',
        solution: '',
        initialTopicId: '',
      }));
      setMessage(
        form.initialTopicId
          ? 'Draft PYQ created and linked to theory module.'
          : 'Draft PYQ created. Click "Link Theory Modules" to assign weightage.'
      );
      setActiveTab('bank');
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not create PYQ.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavedLinks = async (updatedPyq) => {
    setLinkingPyq(null);
    setMessage('Theory module links and marks weightage saved.');
    setPyqs((prev) => prev.map((p) => (String(p._id) === String(updatedPyq._id) ? updatedPyq : p)));
    if (activeTab === 'matrix' && matrixSubjectId) {
      await loadCoverage(matrixSubjectId);
    }
  };

  const handleQuickUnmap = async (pyqId, topicId) => {
    setError(null);
    setMessage(null);
    try {
      await api.unmapPyqFromTopic(pyqId, topicId);
      setMessage('Removed theory module link.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not remove link.');
    }
  };

  const subjectById = useMemo(
    () => new Map(subjects.map((s) => [String(s._id), s])),
    [subjects]
  );

  const visiblePyqs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return pyqs.filter((p) => {
      if (filterSubjectId && String(p.subjectId) !== filterSubjectId) return false;
      if (filterStatus !== 'all' && p.status !== filterStatus) return false;
      const mappedCount = (p.mappingDetails || []).length || (p.topicMappings || []).length;
      if (filterMappingState === 'unmapped' && mappedCount > 0) return false;
      if (filterMappingState === 'mapped' && mappedCount === 0) return false;
      if (term) {
        const hay = `${p.questionText || ''} ${p.sourceLocator || ''} ${p.year || ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [pyqs, filterSubjectId, filterStatus, filterMappingState, searchTerm]);

  const kpis = useMemo(() => {
    let linked = 0;
    let totalWeightage = 0;
    for (const p of pyqs) {
      const details = p.mappingDetails || [];
      if (details.length > 0 || (p.topicMappings || []).length > 0) linked += 1;
      totalWeightage += Number(p.totalWeightageMarks || 0);
    }
    return {
      total: pyqs.length,
      linked,
      unmapped: Math.max(0, pyqs.length - linked),
      totalWeightage: Math.round(totalWeightage * 10) / 10,
    };
  }, [pyqs]);

  const maxModuleMarks = useMemo(() => {
    const mods = coverage?.modules || [];
    return Math.max(1, ...mods.map((m) => Number(m.totalWeightageMarks || 0)));
  }, [coverage]);

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2ECFF] pb-6">
        <div>
          <p className="aroha-eyebrow">Question Bank &amp; Weightage</p>
          <h1 className="aroha-heading mt-2 text-3xl sm:text-4xl">PYQ Manager</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#475569]">
            Link past year questions directly to specific theory modules, assign exact marks weightage, and track exam coverage across every MAKAUT unit.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`${basePath}/import`} className="aroha-btn-secondary py-2 text-xs">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bulk Import</span>
          </Link>
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className="aroha-btn-primary py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Draft PYQ</span>
          </button>
        </div>
      </header>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="PYQ linking metrics">
        {[
          { label: 'Total PYQs', value: kpis.total, hint: 'In your scope' },
          { label: 'Linked to Theory', value: kpis.linked, hint: 'Mapped to modules' },
          { label: 'Unmapped Queue', value: kpis.unmapped, hint: 'Need module links' },
          { label: 'Allocated Marks', value: `${kpis.totalWeightage}m`, hint: 'Weighted across modules' },
        ].map((stat) => (
          <div key={stat.label} className="aroha-card-sm p-4">
            <p className="text-xs font-medium text-[#475569]">{stat.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#0A1628]">
              {stat.value}
            </p>
            <p className="mt-0.5 text-[11px] text-[#475569]">{stat.hint}</p>
          </div>
        ))}
      </section>

      {/* In-Page Workflow Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#E2ECFF] bg-[#F8FAFF] p-1.5 w-fit">
        {[
          { id: 'bank', label: 'Question Bank & Linking', icon: Link2 },
          { id: 'matrix', label: 'Module Weightage Matrix', icon: BarChart3 },
          { id: 'create', label: 'Add Draft PYQ', icon: Plus },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`focus-ring inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition ${
                active
                  ? 'bg-white text-[#2563EB] shadow-[0_2px_8px_rgba(37,99,235,0.08)]'
                  : 'text-[#475569] hover:text-[#0A1628]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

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

      {/* TAB 1: QUESTION BANK & LINKING */}
      {activeTab === 'bank' && (
        <section className="space-y-4">
          <div className="aroha-card-sm grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search questions or year..."
                className="aroha-input h-10 pl-9 text-xs"
              />
            </div>
            <select
              value={filterSubjectId}
              onChange={(e) => setFilterSubjectId(e.target.value)}
              aria-label="Filter PYQs by subject"
              className="aroha-input h-10 text-xs"
            >
              <option value="">All subjects</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.subjectCode ? `${s.subjectCode} · ` : ''}{s.title || s.name}
                </option>
              ))}
            </select>
            <select
              value={filterMappingState}
              onChange={(e) => setFilterMappingState(e.target.value)}
              aria-label="Filter by mapping status"
              className="aroha-input h-10 text-xs"
            >
              <option value="all">All linking states</option>
              <option value="unmapped">Unmapped only</option>
              <option value="mapped">Linked to theory</option>
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              aria-label="Filter by publication status"
              className="aroha-input h-10 text-xs"
            >
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>

          {loading ? (
            <div className="aroha-card-sm p-12 text-center text-sm text-[#475569]">
              Loading PYQs and theory links...
            </div>
          ) : visiblePyqs.length === 0 ? (
            <div className="aroha-card-sm p-12 text-center">
              <FileText className="mx-auto h-7 w-7 text-[#93C5FD]" strokeWidth={1.75} aria-hidden="true" />
              <p className="mt-3 font-medium text-[#0A1628]">No PYQs match these filters</p>
              <p className="mt-1 text-sm text-[#475569]">
                Add a draft question or bulk import a weighted CSV/JSON batch.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visiblePyqs.map((pyq) => {
                const subj = subjectById.get(String(pyq.subjectId));
                const details = pyq.mappingDetails || [];
                const totalAllocated = Number(pyq.totalWeightageMarks || 0);
                return (
                  <article key={pyq._id} className="aroha-card-sm space-y-3.5 p-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {subj && (
                        <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 font-mono font-medium text-[#2563EB]">
                          {subj.subjectCode || subj.title}
                        </span>
                      )}
                      <span className="rounded-full bg-[#F8FAFF] px-2.5 py-0.5 font-medium text-[#475569] ring-1 ring-[#E2ECFF]">
                        {pyq.questionType || 'short'}
                      </span>
                      <span className="rounded-full bg-[#F8FAFF] px-2.5 py-0.5 font-semibold tabular-nums text-[#0A1628] ring-1 ring-[#E2ECFF]">
                        {pyq.marks ?? 0} marks
                      </span>
                      <span className="rounded-full bg-[#F8FAFF] px-2.5 py-0.5 tabular-nums text-[#475569] ring-1 ring-[#E2ECFF]">
                        {pyq.year ? `${pyq.year}${pyq.session ? ` · ${pyq.session}` : ''}` : 'Year pending'}
                      </span>
                      <span className="ml-auto rounded-full bg-[#EBF2FF] px-2.5 py-0.5 font-medium text-[#2563EB]">
                        {pyq.status || 'draft'}
                      </span>
                    </div>

                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#0A1628]">
                      {pyq.questionText}
                    </p>

                    {/* Linked Theory Modules & Marks Weightage Pills */}
                    <div className="space-y-2 border-t border-[#E2ECFF] pt-3">
                      {details.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {details.map((m) => (
                            <span
                              key={String(m._id || m.topicId)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] px-3 py-1.5 text-xs text-[#0A1628]"
                            >
                              {m.unitNumber !== null && m.unitNumber !== undefined && (
                                <span className="font-mono font-semibold text-[#2563EB]">M{m.unitNumber}</span>
                              )}
                              <span className="max-w-[200px] truncate">{m.topicTitle}</span>
                              <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#2563EB] ring-1 ring-[#E2ECFF]">
                                {m.weightageMarks !== null && m.weightageMarks !== undefined ? `${m.weightageMarks}m` : 'Unweighted'}
                              </span>
                              {m.isPrimary && (
                                <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#2563EB]">
                                  Primary
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleQuickUnmap(pyq._id, m.topicId)}
                                aria-label={`Remove link to ${m.topicTitle}`}
                                className="ml-1 text-[#94A3B8] transition hover:text-[#0A1628]"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[#475569]">
                          Not linked to any theory module yet.
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-xs tabular-nums text-[#475569]">
                          {details.length > 0
                            ? `${details.length} module${details.length === 1 ? '' : 's'} linked · ${totalAllocated} / ${pyq.marks ?? 0}m allocated`
                            : '0 modules linked'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setLinkingPyq(pyq)}
                          className="aroha-btn-primary py-1.5 text-xs"
                        >
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{details.length > 0 ? 'Edit Module Links' : 'Link Theory Modules'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: MODULE WEIGHTAGE MATRIX */}
      {activeTab === 'matrix' && (
        <section className="space-y-5">
          <div className="aroha-card-sm flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0A1628]">Theory Module Weightage Coverage</h2>
              <p className="text-xs text-[#475569]">
                See how many exam marks and PYQs map to each MAKAUT module and theory topic.
              </p>
            </div>
            <select
              value={matrixSubjectId}
              onChange={(e) => setMatrixSubjectId(e.target.value)}
              aria-label="Select subject for weightage matrix"
              className="aroha-input h-10 w-auto text-xs"
            >
              {subjects.length === 0 && <option value="">No subjects available</option>}
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.subjectCode ? `${s.subjectCode} · ` : ''}{s.title || s.name}
                </option>
              ))}
            </select>
          </div>

          {coverageLoading ? (
            <div className="aroha-card-sm p-12 text-center text-sm text-[#475569]">
              Calculating module weightage matrix...
            </div>
          ) : !coverage ? (
            <div className="aroha-card-sm p-12 text-center text-sm text-[#475569]">
              Select a subject with syllabus modules to view its exam weightage matrix.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  { label: 'Subject PYQs', value: coverage.summary.totalPyqs },
                  { label: 'Mapped / Unmapped', value: `${coverage.summary.mappedPyqs} / ${coverage.summary.unmappedPyqs}` },
                  { label: 'Topics with Theory', value: `${coverage.summary.topicsWithTheory} / ${coverage.summary.totalTopics}` },
                  { label: 'Total Linked Marks', value: `${coverage.summary.totalLinkedWeightageMarks}m` },
                ].map((stat) => (
                  <div key={stat.label} className="aroha-card-sm p-4">
                    <p className="text-xs font-medium text-[#475569]">{stat.label}</p>
                    <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#0A1628]">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {coverage.modules.length === 0 ? (
                <div className="aroha-card-sm p-10 text-center">
                  <BookOpen className="mx-auto h-7 w-7 text-[#93C5FD]" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-[#0A1628]">No modules imported for this subject yet</p>
                  <Link to={`${basePath}/import`} className="aroha-btn-secondary mt-3 py-1.5 text-xs">
                    Import Syllabus Modules
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {coverage.modules.map((unit) => {
                    const barPct = Math.round(((Number(unit.totalWeightageMarks) || 0) / maxModuleMarks) * 100);
                    return (
                      <article key={unit._id} className="aroha-card-sm overflow-hidden">
                        <div className="space-y-2 border-b border-[#E2ECFF] bg-[#F8FAFF] px-5 py-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#0A1628]">
                              Module {unit.unitNumber}: {unit.title}
                            </h3>
                            <div className="flex items-center gap-3 text-xs tabular-nums">
                              <span className="text-[#475569]">{unit.linkedPyqCount} PYQs</span>
                              <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-[#2563EB] ring-1 ring-[#E2ECFF]">
                                {unit.totalWeightageMarks} marks weightage
                              </span>
                            </div>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EBF2FF]">
                            <div
                              className="h-full rounded-full bg-[#2563EB] transition-all"
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                            <thead>
                              <tr className="border-b border-[#E2ECFF] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#475569]">
                                <th className="px-5 py-2.5">Chapter / Topic</th>
                                <th className="px-4 py-2.5">Theory Status</th>
                                <th className="px-4 py-2.5">Linked PYQs</th>
                                <th className="px-4 py-2.5">Weightage Marks</th>
                                <th className="px-5 py-2.5 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E2ECFF]">
                              {unit.chapters.flatMap((ch) =>
                                ch.topics.map((t) => (
                                  <tr key={t._id} className="hover:bg-[#F8FAFF]">
                                    <td className="px-5 py-3">
                                      <p className="font-medium text-[#0A1628]">{t.title}</p>
                                      <p className="text-[11px] text-[#475569]">{ch.title}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                      <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB]">
                                        {theoryStatusLabel(t.theoryStatus)}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 tabular-nums text-[#0A1628]">
                                      {t.linkedPyqCount}
                                    </td>
                                    <td className="px-4 py-3 font-semibold tabular-nums text-[#0A1628]">
                                      {t.totalWeightageMarks}m
                                    </td>
                                    <td className="px-5 py-3 text-right">
                                      <Link
                                        to={`${basePath}/topics/${t._id}/content`}
                                        className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                                      >
                                        Open Theory
                                      </Link>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* TAB 3: ADD DRAFT PYQ */}
      {activeTab === 'create' && (
        <form onSubmit={handleCreate} className="aroha-card-sm space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0A1628]">Add Draft PYQ</h2>
              <p className="text-xs text-[#475569]">
                Optionally link it directly to a theory module and marks weightage right away.
              </p>
            </div>
            {subjects.length === 0 && (
              <Link to={`${basePath}/import`} className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]">
                Import a syllabus first
              </Link>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="pyq-subject" className="mb-1 block text-xs font-medium text-[#475569]">
                Subject *
              </label>
              <select
                id="pyq-subject"
                required
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value, initialTopicId: '' })}
                className="aroha-input"
              >
                <option value="">Select subject...</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.subjectCode ? `${s.subjectCode} · ` : ''}{s.title || s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pyq-type" className="mb-1 block text-xs font-medium text-[#475569]">
                Question Type *
              </label>
              <select
                id="pyq-type"
                value={form.questionType}
                onChange={(e) => setForm({ ...form, questionType: e.target.value })}
                className="aroha-input"
              >
                {QUESTION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pyq-marks" className="mb-1 block text-xs font-medium text-[#475569]">
                Total Marks *
              </label>
              <input
                id="pyq-marks"
                type="number"
                required
                min="0"
                max="200"
                value={form.marks}
                onChange={(e) =>
                  setForm({
                    ...form,
                    marks: e.target.value,
                    initialWeightage: form.initialTopicId ? form.initialWeightage : e.target.value,
                  })
                }
                placeholder="5"
                className="aroha-input tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pyq-text" className="mb-1 block text-xs font-medium text-[#475569]">
              Question Text *
            </label>
            <textarea
              id="pyq-text"
              required
              rows={3}
              value={form.questionText}
              onChange={(e) => setForm({ ...form, questionText: e.target.value })}
              placeholder="Enter the exact question wording from the exam paper..."
              className="aroha-input"
            />
          </div>

          {/* Optional immediate link to theory module + marks weightage */}
          <div className="grid gap-3 rounded-2xl border border-[#E2ECFF] bg-[#F8FAFF] p-4 sm:grid-cols-12">
            <div className="sm:col-span-9">
              <label htmlFor="pyq-initial-topic" className="mb-1 block text-xs font-medium text-[#475569]">
                Primary Theory Module / Topic (optional)
              </label>
              <select
                id="pyq-initial-topic"
                value={form.initialTopicId}
                onChange={(e) =>
                  setForm({ ...form, initialTopicId: e.target.value, initialWeightage: form.marks })
                }
                className="aroha-input h-10 text-xs"
              >
                <option value="">Link later in Question Bank...</option>
                {createTopics.map((t) => (
                  <option key={t._id} value={t._id}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="pyq-initial-weight" className="mb-1 block text-xs font-medium text-[#475569]">
                Weightage Marks
              </label>
              <input
                id="pyq-initial-weight"
                type="number"
                min="0"
                max="200"
                step="0.5"
                disabled={!form.initialTopicId}
                value={form.initialWeightage}
                onChange={(e) => setForm({ ...form, initialWeightage: e.target.value })}
                className="aroha-input h-10 text-xs tabular-nums disabled:bg-white/60"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="pyq-year" className="mb-1 block text-xs font-medium text-[#475569]">
                Exam Year (optional)
              </label>
              <input
                id="pyq-year"
                type="number"
                min="1990"
                max="2100"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                placeholder="2023"
                className="aroha-input tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="pyq-session" className="mb-1 block text-xs font-medium text-[#475569]">
                Session (optional)
              </label>
              <input
                id="pyq-session"
                type="text"
                value={form.session}
                onChange={(e) => setForm({ ...form, session: e.target.value })}
                placeholder="Odd / Even"
                className="aroha-input"
              />
            </div>
            <div>
              <label htmlFor="pyq-source" className="mb-1 block text-xs font-medium text-[#475569]">
                Source Paper Ref (optional)
              </label>
              <input
                id="pyq-source"
                type="text"
                value={form.sourceLocator}
                onChange={(e) => setForm({ ...form, sourceLocator: e.target.value })}
                placeholder="MAKAUT Odd 2023 Paper Q2(a)"
                className="aroha-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pyq-sol" className="mb-1 block text-xs font-medium text-[#475569]">
              Solution / Answer Outline (optional)
            </label>
            <textarea
              id="pyq-sol"
              rows={2}
              value={form.solution}
              onChange={(e) => setForm({ ...form, solution: e.target.value })}
              className="aroha-input"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#475569]">
              Saved strictly as <span className="font-medium text-[#0A1628]">draft</span> until verified and published.
            </p>
            <button
              type="submit"
              disabled={saving || subjects.length === 0}
              className="aroha-btn-primary py-2 text-xs disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Create Draft PYQ'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Split-Pane Theory Module Linking Drawer */}
      <PyqModuleLinkDrawer
        pyq={linkingPyq}
        subject={linkingPyq ? subjectById.get(String(linkingPyq.subjectId)) : null}
        onClose={() => setLinkingPyq(null)}
        onSaved={handleSavedLinks}
      />
    </div>
  );
}

export default PyqManagerPage;

import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { BookOpen, Check, Link2, Search, Sparkles, X } from 'lucide-react';
import { api } from '../api.js';

const RELEVANCE_OPTIONS = [
  { value: 'core', label: 'Core' },
  { value: 'supporting', label: 'Supporting' },
  { value: 'revision', label: 'Revision' },
];

function theoryBadgeLabel(status) {
  if (status === 'published') return 'Theory Published';
  if (status === 'approved') return 'Theory Approved';
  if (status === 'in_review' || status === 'changes_requested') return 'In Review';
  if (status === 'draft') return 'Theory Draft';
  return 'No Theory Yet';
}

export function PyqModuleLinkDrawer({ pyq, subject, onClose, onSaved }) {
  const [coverage, setCoverage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  // Map of topicId -> { weightageMarks: string, isPrimary: boolean, relevance: string, mappingNote: string }
  const [selectedMap, setSelectedMap] = useState({});

  useEffect(() => {
    if (!pyq) return;
    const initial = {};
    for (const m of pyq.mappingDetails || []) {
      initial[String(m.topicId)] = {
        weightageMarks: m.weightageMarks !== null && m.weightageMarks !== undefined ? String(m.weightageMarks) : '',
        isPrimary: Boolean(m.isPrimary),
        relevance: m.relevance || 'core',
        mappingNote: m.mappingNote || '',
      };
    }
    setSelectedMap(initial);
    setQuery('');
    setError('');

    let active = true;
    const loadCoverage = async () => {
      if (!pyq.subjectId) {
        setCoverage({ modules: [] });
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await api.getSubjectPyqCoverage(pyq.subjectId);
        if (active) setCoverage(res.data || { modules: [] });
      } catch (err) {
        if (active) setError(err.message || 'Could not load theory modules for this subject.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCoverage();
    return () => {
      active = false;
    };
  }, [pyq]);

  const totalQuestionMarks = Number(pyq?.marks || 0);
  const selectedIds = Object.keys(selectedMap);
  const allocatedMarks = useMemo(() => {
    let sum = 0;
    for (const id of selectedIds) {
      const val = parseFloat(selectedMap[id].weightageMarks);
      if (Number.isFinite(val) && val >= 0) sum += val;
    }
    return Math.round(sum * 10) / 10;
  }, [selectedIds, selectedMap]);

  const remainingMarks = Math.round((totalQuestionMarks - allocatedMarks) * 10) / 10;
  const allocationPct =
    totalQuestionMarks > 0 ? Math.min(100, Math.round((allocatedMarks / totalQuestionMarks) * 100)) : 0;

  const filteredModules = useMemo(() => {
    const mods = coverage?.modules || [];
    const term = query.trim().toLowerCase();
    if (!term) return mods;
    return mods
      .map((unit) => {
        const unitMatch =
          `module ${unit.unitNumber} ${unit.title}`.toLowerCase().includes(term);
        const chapters = (unit.chapters || [])
          .map((ch) => {
            const chMatch = ch.title.toLowerCase().includes(term);
            const topics = (ch.topics || []).filter(
              (t) =>
                unitMatch ||
                chMatch ||
                t.title.toLowerCase().includes(term) ||
                String(t.slug || '').toLowerCase().includes(term)
            );
            return { ...ch, topics };
          })
          .filter((ch) => ch.topics.length > 0);
        return { ...unit, chapters };
      })
      .filter((unit) => unit.chapters.length > 0);
  }, [coverage, query]);

  if (!pyq) return null;

  const toggleTopic = (topicId) => {
    const key = String(topicId);
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[key]) {
        delete next[key];
      } else {
        const isFirst = Object.keys(next).length === 0;
        next[key] = {
          weightageMarks: isFirst && totalQuestionMarks > 0 ? String(totalQuestionMarks) : '',
          isPrimary: isFirst,
          relevance: isFirst ? 'core' : 'supporting',
          mappingNote: '',
        };
      }
      return next;
    });
  };

  const updateField = (topicId, field, value) => {
    const key = String(topicId);
    setSelectedMap((prev) => {
      if (!prev[key]) return prev;
      if (field === 'isPrimary' && value === true) {
        const cleared = {};
        for (const [k, v] of Object.entries(prev)) {
          cleared[k] = { ...v, isPrimary: k === key };
        }
        return cleared;
      }
      return {
        ...prev,
        [key]: { ...prev[key], [field]: value },
      };
    });
  };

  const handleEvenSplit = () => {
    if (selectedIds.length === 0 || totalQuestionMarks <= 0) return;
    const perTopic = Math.round((totalQuestionMarks / selectedIds.length) * 10) / 10;
    let running = 0;
    setSelectedMap((prev) => {
      const next = { ...prev };
      selectedIds.forEach((id, idx) => {
        const value =
          idx === selectedIds.length - 1
            ? Math.max(0, Math.round((totalQuestionMarks - running) * 10) / 10)
            : perTopic;
        running += value;
        next[id] = { ...next[id], weightageMarks: String(value) };
      });
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const mappings = selectedIds.map((topicId) => {
        const cfg = selectedMap[topicId];
        const parsed = cfg.weightageMarks !== '' ? Number(cfg.weightageMarks) : null;
        if (parsed !== null && (!Number.isFinite(parsed) || parsed < 0 || parsed > 200)) {
          throw new Error('Marks weightage must be between 0 and 200.');
        }
        return {
          topicId,
          weightageMarks: parsed,
          isPrimary: Boolean(cfg.isPrimary),
          relevance: cfg.relevance || 'core',
          ...(cfg.mappingNote?.trim() ? { mappingNote: cfg.mappingNote.trim() } : {}),
        };
      });
      const res = await api.bulkLinkPyqMappings(pyq._id, mappings);
      onSaved(res.data);
    } catch (err) {
      setError(err.message || 'Could not save theory module links.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0A1628]/25 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pyq-link-drawer-title"
    >
      <div className="flex h-full w-full max-w-5xl flex-col bg-[#F6F9FF] shadow-[0_20px_60px_rgba(10,22,40,0.18)]">
        {/* Drawer Header */}
        <header className="flex items-center justify-between gap-4 border-b border-[#E2ECFF] bg-white px-6 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
              Link Theory Modules &amp; Marks Weightage
            </p>
            <h2 id="pyq-link-drawer-title" className="truncate font-display text-xl font-semibold text-[#0A1628]">
              {subject?.subjectCode ? `${subject.subjectCode} · ` : ''}{subject?.title || 'Select modules'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close linking drawer"
            className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2ECFF] bg-white text-[#475569] transition hover:text-[#0A1628]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Split-Pane Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
          {/* Left Pane: Question & Weightage Summary */}
          <aside className="flex flex-col gap-5 overflow-y-auto border-b border-[#E2ECFF] bg-white p-6 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 font-medium text-[#2563EB]">
                {pyq.questionType || 'short'}
              </span>
              <span className="rounded-full bg-[#F8FAFF] px-2.5 py-0.5 font-semibold tabular-nums text-[#0A1628] ring-1 ring-[#E2ECFF]">
                {totalQuestionMarks} marks total
              </span>
              <span className="rounded-full bg-[#F8FAFF] px-2.5 py-0.5 tabular-nums text-[#475569] ring-1 ring-[#E2ECFF]">
                {pyq.year ? `${pyq.year}${pyq.session ? ` · ${pyq.session}` : ''}` : 'Year pending'}
              </span>
            </div>

            <div className="rounded-2xl border border-[#E2ECFF] bg-[#F8FAFF] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#475569]">
                Question Prompt
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#0A1628]">
                {pyq.questionText}
              </p>
              {pyq.sourceLocator && (
                <p className="mt-3 text-xs text-[#475569]">Source: {pyq.sourceLocator}</p>
              )}
            </div>

            {/* Marks Weightage Allocator */}
            <div className="space-y-3 rounded-2xl border border-[#E2ECFF] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0A1628]">Marks Weightage Allocation</p>
                <span className="text-xs font-semibold tabular-nums text-[#2563EB]">
                  {allocatedMarks} / {totalQuestionMarks}m
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#EBF2FF]">
                <div
                  className="h-full rounded-full bg-[#2563EB] transition-all duration-200"
                  style={{ width: `${allocationPct}%` }}
                />
              </div>
              <p className="text-xs text-[#475569]">
                {selectedIds.length === 0
                  ? 'Select one or more theory modules on the right to link this question.'
                  : remainingMarks === 0
                    ? 'Exact marks match — every mark is allocated across selected modules.'
                    : remainingMarks > 0
                      ? `${remainingMarks} marks still unallocated.`
                      : `Over-allocated by ${Math.abs(remainingMarks)} marks (allowed for overlapping concepts).`}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleEvenSplit}
                  disabled={selectedIds.length === 0 || totalQuestionMarks <= 0}
                  className="aroha-btn-secondary py-1.5 text-xs disabled:opacity-40"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Even Split</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMap({})}
                  disabled={selectedIds.length === 0}
                  className="aroha-btn-secondary py-1.5 text-xs disabled:opacity-40"
                >
                  <span>Clear All</span>
                </button>
              </div>
            </div>

            {selectedIds.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#0A1628]">
                  Selected Modules ({selectedIds.length})
                </p>
                <ul className="space-y-1.5 text-xs">
                  {selectedIds.map((tid) => {
                    let topicTitle = 'Selected topic';
                    let unitLabel = '';
                    for (const u of coverage?.modules || []) {
                      for (const c of u.chapters || []) {
                        const found = (c.topics || []).find((t) => String(t._id) === tid);
                        if (found) {
                          topicTitle = found.title;
                          unitLabel = `M${u.unitNumber}`;
                        }
                      }
                    }
                    const cfg = selectedMap[tid];
                    return (
                      <li
                        key={tid}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] px-3 py-2"
                      >
                        <span className="truncate text-[#0A1628]">
                          {unitLabel && <span className="mr-1.5 font-mono text-[#2563EB]">{unitLabel}</span>}
                          {topicTitle}
                        </span>
                        <span className="shrink-0 tabular-nums text-[#475569]">
                          {cfg.weightageMarks !== '' ? `${cfg.weightageMarks}m` : '—'}
                          {cfg.isPrimary ? ' · Primary' : ''}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </aside>

          {/* Right Pane: Module -> Chapter -> Topic Tree */}
          <div className="flex min-h-0 flex-col lg:col-span-7">
            <div className="border-b border-[#E2ECFF] bg-white px-6 py-3.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search theory modules, chapters, or topics..."
                  className="aroha-input h-10 pl-9 text-xs"
                />
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {error && (
                <p role="alert" className="rounded-xl border border-[#93C5FD] bg-[#EBF2FF] px-4 py-3 text-xs text-[#0A1628]">
                  {error}
                </p>
              )}

              {loading ? (
                <div className="rounded-2xl border border-[#E2ECFF] bg-white p-10 text-center text-sm text-[#475569]">
                  Loading theory modules...
                </div>
              ) : filteredModules.length === 0 ? (
                <div className="rounded-2xl border border-[#E2ECFF] bg-white p-10 text-center">
                  <BookOpen className="mx-auto h-7 w-7 text-[#93C5FD]" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-[#0A1628]">
                    {coverage?.modules?.length ? 'No matching theory modules' : 'No syllabus modules in this subject yet'}
                  </p>
                  <p className="mt-1 text-xs text-[#475569]">
                    {coverage?.modules?.length
                      ? 'Try clearing your search filter.'
                      : 'Import or add units, chapters, and topics in Subjects & Units first.'}
                  </p>
                </div>
              ) : (
                filteredModules.map((unit) => (
                  <section key={unit._id} className="overflow-hidden rounded-2xl border border-[#E2ECFF] bg-white">
                    <div className="flex items-center justify-between gap-2 border-b border-[#E2ECFF] bg-[#F8FAFF] px-4 py-3">
                      <h3 className="text-sm font-semibold text-[#0A1628]">
                        Module {unit.unitNumber}: {unit.title}
                      </h3>
                      <span className="shrink-0 text-[11px] tabular-nums text-[#475569]">
                        {unit.linkedPyqCount} PYQs · {unit.totalWeightageMarks}m total
                      </span>
                    </div>

                    <div className="divide-y divide-[#E2ECFF]">
                      {(unit.chapters || []).map((chapter) => (
                        <div key={chapter._id} className="px-4 py-3.5">
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#475569]">
                            {chapter.title}
                          </p>
                          <div className="space-y-2.5">
                            {(chapter.topics || []).map((topic) => {
                              const tid = String(topic._id);
                              const cfg = selectedMap[tid];
                              const checked = Boolean(cfg);
                              return (
                                <div
                                  key={tid}
                                  className={`rounded-xl border p-3 transition ${
                                    checked
                                      ? 'border-[#2563EB] bg-[#EBF2FF]/40'
                                      : 'border-[#E2ECFF] bg-white hover:border-[#93C5FD]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => toggleTopic(tid)}
                                    className="flex w-full items-start gap-3 text-left"
                                  >
                                    <span
                                      className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border text-white transition ${
                                        checked
                                          ? 'border-[#2563EB] bg-[#2563EB]'
                                          : 'border-[#CBD5E1] bg-white'
                                      }`}
                                      aria-hidden="true"
                                    >
                                      {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <p className="text-sm font-medium text-[#0A1628]">{topic.title}</p>
                                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                                        <span className="rounded-full bg-[#EBF2FF] px-2 py-0.5 font-medium text-[#2563EB]">
                                          {theoryBadgeLabel(topic.theoryStatus)}
                                        </span>
                                        <span className="text-[#475569] tabular-nums">
                                          {topic.linkedPyqCount} linked · {topic.totalWeightageMarks}m
                                        </span>
                                      </div>
                                    </div>
                                  </button>

                                  {checked && (
                                    <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[#E2ECFF] pt-3 sm:grid-cols-12">
                                      <div className="sm:col-span-3">
                                        <label
                                          htmlFor={`w-marks-${tid}`}
                                          className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#475569]"
                                        >
                                          Marks Weightage
                                        </label>
                                        <input
                                          id={`w-marks-${tid}`}
                                          type="number"
                                          min="0"
                                          max="200"
                                          step="0.5"
                                          value={cfg.weightageMarks}
                                          onChange={(e) => updateField(tid, 'weightageMarks', e.target.value)}
                                          placeholder="e.g. 5"
                                          className="aroha-input h-8 px-2.5 py-1 text-xs tabular-nums"
                                        />
                                      </div>
                                      <div className="sm:col-span-3">
                                        <label
                                          htmlFor={`w-rel-${tid}`}
                                          className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#475569]"
                                        >
                                          Relevance
                                        </label>
                                        <select
                                          id={`w-rel-${tid}`}
                                          value={cfg.relevance}
                                          onChange={(e) => updateField(tid, 'relevance', e.target.value)}
                                          className="aroha-input h-8 px-2 py-1 text-xs"
                                        >
                                          {RELEVANCE_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                                          ))}
                                        </select>
                                      </div>
                                      <div className="sm:col-span-4">
                                        <label
                                          htmlFor={`w-note-${tid}`}
                                          className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#475569]"
                                        >
                                          Rubric Note (optional)
                                        </label>
                                        <input
                                          id={`w-note-${tid}`}
                                          type="text"
                                          value={cfg.mappingNote}
                                          onChange={(e) => updateField(tid, 'mappingNote', e.target.value)}
                                          placeholder="e.g. Part (a) derivation"
                                          className="aroha-input h-8 px-2.5 py-1 text-xs"
                                        />
                                      </div>
                                      <div className="flex items-end sm:col-span-2">
                                        <label className="flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#E2ECFF] bg-white px-2 text-[11px] font-medium text-[#0A1628]">
                                          <input
                                            type="checkbox"
                                            checked={Boolean(cfg.isPrimary)}
                                            onChange={(e) => updateField(tid, 'isPrimary', e.target.checked)}
                                            className="accent-[#2563EB]"
                                          />
                                          <span>Primary</span>
                                        </label>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECFF] bg-white px-6 py-4">
          <p className="text-xs text-[#475569]">
            Links stay in <span className="font-medium text-[#0A1628]">pending</span> review until approved for student practice.
          </p>
          <div className="flex gap-2.5">
            <button type="button" onClick={onClose} className="aroha-btn-secondary py-2 text-xs">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="aroha-btn-primary py-2 text-xs disabled:opacity-50"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving Links...' : `Save Module Links (${selectedIds.length})`}</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

PyqModuleLinkDrawer.propTypes = {
  pyq: PropTypes.shape({
    _id: PropTypes.string,
    subjectId: PropTypes.string,
    marks: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    questionType: PropTypes.string,
    year: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    session: PropTypes.string,
    questionText: PropTypes.string,
    sourceLocator: PropTypes.string,
    mappingDetails: PropTypes.arrayOf(PropTypes.object),
  }).isRequired,
  subject: PropTypes.shape({
    subjectCode: PropTypes.string,
    title: PropTypes.string,
  }),
  onClose: PropTypes.func.isRequired,
  onSaved: PropTypes.func.isRequired,
};

export default PyqModuleLinkDrawer;

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FileText,
  Plus,
  Upload,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../contexts/AuthContext.jsx';

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 140) || 'item';
}

export function SubjectWorkspace() {
  const { subjectOfferingId } = useParams();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isSuperAdminView = pathname.startsWith('/super-admin');
  const basePath = isSuperAdminView ? '/super-admin' : '/ops';
  const canPublish = user?.role === 'super_admin';

  const [subject, setSubject] = useState(null);
  const [offering, setOffering] = useState(null);
  const [tree, setTree] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  // Full inline Unit creation state
  const [showAddUnit, setShowAddUnit] = useState(false);
  const [unitForm, setUnitForm] = useState({
    unitNumber: 1,
    title: '',
    description: '',
    status: 'draft',
  });

  // Inline Chapter creation keyed by unitId
  const [activeChapterUnitId, setActiveChapterUnitId] = useState(null);
  const [chapterTitle, setChapterTitle] = useState('');

  // Inline Topic creation keyed by chapterId
  const [activeTopicChapterId, setActiveTopicChapterId] = useState(null);
  const [topicTitle, setTopicTitle] = useState('');
  const [topicObjectives, setTopicObjectives] = useState('');

  // Expand/collapse units
  const [collapsedUnits, setCollapsedUnits] = useState({});

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getUnitTree(subjectOfferingId);
      const data = res.data || {};
      const loadedTree = data.tree || [];
      setTree(loadedTree);
      setSubject(data.subject || null);
      setOffering(data.subjectOffering || null);
      const maxUnit = loadedTree.reduce((max, u) => Math.max(max, Number(u.unitNumber || 0)), 0);
      setUnitForm((prev) => ({
        ...prev,
        unitNumber: maxUnit + 1,
      }));
    } catch (err) {
      setError(err.message || 'Could not load subject workspace.');
    } finally {
      setLoading(false);
    }
  }, [subjectOfferingId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const statusCounts = useMemo(() => {
    const counts = { units: tree.length, chapters: 0, draft: 0, in_review: 0, published: 0 };
    for (const unit of tree) {
      for (const chapter of unit.chapters || []) {
        counts.chapters += 1;
        for (const topic of chapter.topics || []) {
          const st = topic.status || 'draft';
          if (st === 'published') counts.published += 1;
          else if (st === 'in_review' || st === 'pending_review') counts.in_review += 1;
          else counts.draft += 1;
        }
      }
    }
    return counts;
  }, [tree]);

  const ensureReadyOffering = async () => {
    if (offering?._id && subject?._id) {
      return { subjectId: subject._id, offeringId: offering._id };
    }
    const targetSubjectId = subject?._id || subjectOfferingId;
    const ensured = await api.ensureSubjectOffering(targetSubjectId);
    const nextSubject = ensured.data?.subject || subject;
    const nextOffering = ensured.data?.subjectOffering || null;
    if (!nextSubject?._id || !nextOffering?._id) {
      throw new Error('Could not initialize a subject offering for this subject.');
    }
    setSubject(nextSubject);
    setOffering(nextOffering);
    return { subjectId: nextSubject._id, offeringId: nextOffering._id };
  };

  const handleCreateUnit = async (e) => {
    e.preventDefault();
    if (!unitForm.title.trim()) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const { subjectId, offeringId } = await ensureReadyOffering();
      const num = Math.max(1, parseInt(unitForm.unitNumber, 10) || tree.length + 1);
      await api.createUnit({
        subjectId,
        subjectOfferingId: offeringId,
        unitNumber: num,
        title: unitForm.title.trim(),
        slug: slugify(`unit-${num}-${unitForm.title}`),
        description: unitForm.description.trim() || undefined,
        displayOrder: Math.max(0, num - 1),
        status: canPublish ? unitForm.status : 'draft',
      });
      setUnitForm({ unitNumber: num + 1, title: '', description: '', status: 'draft' });
      setShowAddUnit(false);
      setMessage(`Unit ${num} created cleanly as ${canPublish ? unitForm.status : 'draft'}.`);
      await loadWorkspace();
    } catch (err) {
      setError(err.message || 'Could not create unit.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateChapter = async (e, unit) => {
    e.preventDefault();
    if (!chapterTitle.trim()) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const existingCount = unit.chapters?.length || 0;
      await api.createChapter({
        subjectId: unit.subjectId || subject?._id,
        unitId: unit._id,
        title: chapterTitle.trim(),
        slug: slugify(chapterTitle),
        displayOrder: existingCount,
        status: 'draft',
      });
      setChapterTitle('');
      setActiveChapterUnitId(null);
      setMessage(`Chapter added to Unit ${unit.unitNumber}.`);
      await loadWorkspace();
    } catch (err) {
      setError(err.message || 'Could not create chapter.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTopic = async (e, unit, chapter) => {
    e.preventDefault();
    if (!topicTitle.trim()) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const existingCount = chapter.topics?.length || 0;
      const objectives = topicObjectives
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);
      await api.createTopic({
        subjectId: chapter.subjectId || unit.subjectId || subject?._id,
        subjectOfferingId: offering?._id || unit.subjectOfferingId || undefined,
        unitId: unit._id,
        chapterId: chapter._id,
        title: topicTitle.trim(),
        slug: slugify(topicTitle),
        displayOrder: existingCount,
        learningObjectives: objectives,
        status: 'draft',
      });
      setTopicTitle('');
      setTopicObjectives('');
      setActiveTopicChapterId(null);
      setMessage(`Topic added to ${chapter.title}. Open "Theory" to author content blocks.`);
      await loadWorkspace();
    } catch (err) {
      setError(err.message || 'Could not create topic.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (type, item) => {
    if (!canPublish) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const next = item.status === 'published' ? 'draft' : 'published';
    try {
      if (type === 'unit') await api.updateUnit(item._id, { status: next });
      if (type === 'chapter') await api.updateChapter(item._id, { status: next });
      if (type === 'topic') await api.updateTopic(item._id, { status: next });
      setMessage(`${type.charAt(0).toUpperCase() + type.slice(1)} status set to ${next}.`);
      await loadWorkspace();
    } catch (err) {
      setError(err.message || `Could not update ${type} status.`);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="aroha-card-sm p-12 text-center text-sm text-[#475569]">
        Loading subject workspace...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2ECFF] pb-6">
        <div className="space-y-2">
          <Link
            to={`${basePath}/subjects`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] transition hover:text-[#2563EB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Subjects</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-medium text-[#2563EB]">
              {subject?.subjectCode || 'SUBJECT'}
            </span>
            {subject?.semesterNumber && (
              <span className="text-xs text-[#475569]">· Semester {subject.semesterNumber}</span>
            )}
            <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB]">
              {subject?.status || 'draft'}
            </span>
          </div>
          <h1 className="aroha-heading text-3xl sm:text-4xl">
            {subject?.title || 'Subject Unit Workspace'}
          </h1>
          <p className="max-w-2xl text-sm text-[#475569]">
            Structured upload flow: create Units, add Chapters inside each Unit, add Topics inside each Chapter, then author Theory blocks and link PYQs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to={`${basePath}/import`} className="aroha-btn-secondary py-2 text-xs">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bulk Import</span>
          </Link>
          <Link to={`${basePath}/pyqs`} className="aroha-btn-secondary py-2 text-xs">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Manage PYQs</span>
          </Link>
          <button
            type="button"
            onClick={() => setShowAddUnit((open) => !open)}
            className="aroha-btn-primary py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showAddUnit ? 'Close Unit Form' : 'Upload / Add Unit'}</span>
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

      {/* Pipeline Counters */}
      <section aria-label="Subject content overview" className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Units', count: statusCounts.units },
          { label: 'Chapters', count: statusCounts.chapters },
          { label: 'Draft Topics', count: statusCounts.draft },
          { label: 'In Review', count: statusCounts.in_review },
          { label: 'Published Topics', count: statusCounts.published },
        ].map((stage) => (
          <div key={stage.label} className="aroha-card-sm px-4 py-3.5">
            <p className="text-xs font-medium text-[#475569]">{stage.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#0A1628]">
              {stage.count}
            </p>
          </div>
        ))}
      </section>

      {/* Inline Full Unit Upload Panel */}
      {showAddUnit && (
        <form onSubmit={handleCreateUnit} className="aroha-card-sm space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="aroha-eyebrow">Step 1 · Add Unit</p>
              <h2 className="mt-1 text-lg font-semibold text-[#0A1628]">
                Create a new syllabus unit
              </h2>
            </div>
            <span className="rounded-full bg-[#EBF2FF] px-3 py-1 text-xs font-medium text-[#2563EB]">
              {offering ? 'Offering Linked' : 'Auto-links Offering on Save'}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="ws-unit-num" className="mb-1 block text-xs font-medium text-[#475569]">
                Unit # *
              </label>
              <input
                id="ws-unit-num"
                type="number"
                min="1"
                max="99"
                required
                value={unitForm.unitNumber}
                onChange={(e) => setUnitForm({ ...unitForm, unitNumber: e.target.value })}
                className="aroha-input tabular-nums"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="ws-unit-title" className="mb-1 block text-xs font-medium text-[#475569]">
                Unit Title *
              </label>
              <input
                id="ws-unit-title"
                required
                value={unitForm.title}
                onChange={(e) => setUnitForm({ ...unitForm, title: e.target.value })}
                placeholder="e.g. Introduction to Compiling"
                className="aroha-input"
              />
            </div>
            <div>
              <label htmlFor="ws-unit-status" className="mb-1 block text-xs font-medium text-[#475569]">
                Initial State
              </label>
              <select
                id="ws-unit-status"
                value={canPublish ? unitForm.status : 'draft'}
                disabled={!canPublish}
                onChange={(e) => setUnitForm({ ...unitForm, status: e.target.value })}
                className="aroha-input disabled:opacity-70"
              >
                <option value="draft">Draft</option>
                {canPublish && <option value="published">Published</option>}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ws-unit-desc" className="mb-1 block text-xs font-medium text-[#475569]">
              Unit Scope / Official Syllabus Wording (optional)
            </label>
            <textarea
              id="ws-unit-desc"
              rows={2}
              value={unitForm.description}
              onChange={(e) => setUnitForm({ ...unitForm, description: e.target.value })}
              placeholder="Paste the official MAKAUT unit summary or syllabus reference..."
              className="aroha-input"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#475569]">
              Slug auto-generates from the unit number and title.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAddUnit(false)}
                className="aroha-btn-secondary py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="aroha-btn-primary py-2 text-xs disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Save Unit'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Units Tree */}
      {tree.length === 0 ? (
        <div className="aroha-card-sm p-12 text-center">
          <BookOpen className="mx-auto h-7 w-7 text-[#93C5FD]" strokeWidth={1.75} aria-hidden="true" />
          <h2 className="aroha-heading mt-3 text-2xl">No units uploaded yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#475569]">
            Add your first unit right here inside the workspace or use Bulk Import to bring in units, chapters, and topics from CSV or JSON.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowAddUnit(true)}
              className="aroha-btn-primary py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add First Unit</span>
            </button>
            <Link to={`${basePath}/import`} className="aroha-btn-secondary py-2 text-xs">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bulk Import CSV/JSON</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {tree.map((unit) => {
            const isCollapsed = Boolean(collapsedUnits[unit._id]);
            return (
              <div key={unit._id} className="aroha-card-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECFF] bg-[#F8FAFF] px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedUnits((prev) => ({ ...prev, [unit._id]: !prev[unit._id] }))
                      }
                      className="focus-ring inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#475569] hover:text-[#2563EB]"
                      aria-label={isCollapsed ? 'Expand unit' : 'Collapse unit'}
                    >
                      {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                    </button>
                    <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#2563EB]">
                      Unit {unit.unitNumber}
                    </span>
                    <h3 className="font-sans text-base font-semibold text-[#0A1628]">{unit.title}</h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#475569] ring-1 ring-[#E2ECFF]">
                      {unit.status || 'draft'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[#475569]">
                      {unit.chapters?.length || 0} chapters
                    </span>
                    {canPublish && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleStatus('unit', unit)}
                        className="focus-ring rounded-full bg-white px-3 py-1 text-xs font-medium text-[#2563EB] ring-1 ring-[#E2ECFF] transition hover:bg-[#EBF2FF]"
                      >
                        {unit.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                    )}
                    <Link
                      to={`${basePath}/units/${unit._id}`}
                      className="focus-ring rounded-full bg-white px-3 py-1 text-xs font-medium text-[#0A1628] ring-1 ring-[#E2ECFF] transition hover:bg-[#EBF2FF]"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveChapterUnitId(activeChapterUnitId === unit._id ? null : unit._id);
                        setChapterTitle('');
                        setCollapsedUnits((prev) => ({ ...prev, [unit._id]: false }));
                      }}
                      className="focus-ring rounded-full bg-[#EBF2FF] px-3 py-1 text-xs font-medium text-[#2563EB] transition hover:bg-[#2563EB] hover:text-white"
                    >
                      + Chapter
                    </button>
                  </div>
                </div>

                {!isCollapsed && (
                  <div className="space-y-4 p-5">
                    {unit.description && (
                      <p className="text-sm text-[#475569]">{unit.description}</p>
                    )}

                    {/* Inline Add Chapter form */}
                    {activeChapterUnitId === unit._id && (
                      <form
                        onSubmit={(e) => handleCreateChapter(e, unit)}
                        className="flex flex-wrap items-end gap-2.5 rounded-2xl bg-[#F4F7FF] p-4"
                      >
                        <div className="min-w-[220px] flex-1">
                          <label className="mb-1 block text-xs font-medium text-[#475569]">
                            New Chapter Title inside Unit {unit.unitNumber}
                          </label>
                          <input
                            required
                            value={chapterTitle}
                            onChange={(e) => setChapterTitle(e.target.value)}
                            placeholder="e.g. Lexical Analysis"
                            className="aroha-input"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={busy}
                          className="aroha-btn-primary py-2.5 text-xs disabled:opacity-50"
                        >
                          Save Chapter
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveChapterUnitId(null)}
                          className="aroha-btn-secondary py-2.5 text-xs"
                        >
                          Cancel
                        </button>
                      </form>
                    )}

                    {(!unit.chapters || unit.chapters.length === 0) ? (
                      <p className="text-xs text-[#475569]">
                        No chapters yet. Click <span className="font-medium text-[#2563EB]">+ Chapter</span> above to start adding chapters and topics.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {unit.chapters.map((chapter) => (
                          <div
                            key={chapter._id}
                            className="space-y-2.5 rounded-2xl bg-[#F8FAFF] px-4 py-3.5 ring-1 ring-[#E2ECFF]"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="tabular-nums text-xs font-medium text-[#94A3B8]">
                                  {(chapter.displayOrder || 0) + 1}.
                                </span>
                                <span className="text-sm font-semibold text-[#0A1628]">
                                  {chapter.title}
                                </span>
                                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#475569] ring-1 ring-[#E2ECFF]">
                                  {chapter.status || 'draft'}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs text-[#475569]">
                                  {chapter.topics?.length || 0} topics
                                </span>
                                {canPublish && (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleToggleStatus('chapter', chapter)}
                                    className="focus-ring text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                                  >
                                    {chapter.status === 'published' ? 'Unpublish' : 'Publish'}
                                  </button>
                                )}
                                <Link
                                  to={`${basePath}/chapters/${chapter._id}`}
                                  className="focus-ring text-xs font-medium text-[#475569] hover:text-[#0A1628]"
                                >
                                  Edit
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveTopicChapterId(
                                      activeTopicChapterId === chapter._id ? null : chapter._id
                                    );
                                    setTopicTitle('');
                                    setTopicObjectives('');
                                  }}
                                  className="focus-ring rounded-full bg-[#EBF2FF] px-2.5 py-1 text-xs font-medium text-[#2563EB] transition hover:bg-[#2563EB] hover:text-white"
                                >
                                  + Topic
                                </button>
                              </div>
                            </div>

                            {/* Inline Add Topic form */}
                            {activeTopicChapterId === chapter._id && (
                              <form
                                onSubmit={(e) => handleCreateTopic(e, unit, chapter)}
                                className="space-y-2.5 rounded-xl bg-white p-3.5 ring-1 ring-[#E2ECFF]"
                              >
                                <div className="grid gap-2.5 sm:grid-cols-2">
                                  <input
                                    required
                                    value={topicTitle}
                                    onChange={(e) => setTopicTitle(e.target.value)}
                                    placeholder="Topic title (e.g. Role of Lexical Analyzer)"
                                    className="aroha-input"
                                  />
                                  <input
                                    value={topicObjectives}
                                    onChange={(e) => setTopicObjectives(e.target.value)}
                                    placeholder="Learning objectives separated by | (optional)"
                                    className="aroha-input"
                                  />
                                </div>
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setActiveTopicChapterId(null)}
                                    className="aroha-btn-secondary py-1.5 text-xs"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={busy}
                                    className="aroha-btn-primary py-1.5 text-xs disabled:opacity-50"
                                  >
                                    Save Topic
                                  </button>
                                </div>
                              </form>
                            )}

                            {chapter.topics && chapter.topics.length > 0 && (
                              <ul className="space-y-1.5 pt-1">
                                {chapter.topics.map((topic) => (
                                  <li
                                    key={topic._id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2 text-sm ring-1 ring-[#E2ECFF]/70"
                                  >
                                    <div className="flex items-center gap-2">
                                      <CheckCircle2
                                        className={`h-3.5 w-3.5 ${
                                          topic.status === 'published' ? 'text-[#2563EB]' : 'text-[#CBD5E1]'
                                        }`}
                                        aria-hidden="true"
                                      />
                                      <span className="text-[#0A1628]">{topic.title}</span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3">
                                      <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB]">
                                        {topic.status || 'draft'}
                                      </span>
                                      {canPublish && (
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() => handleToggleStatus('topic', topic)}
                                          className="focus-ring text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                                        >
                                          {topic.status === 'published' ? 'Unpublish' : 'Publish'}
                                        </button>
                                      )}
                                      <Link
                                        to={`${basePath}/topics/${topic._id}/edit`}
                                        className="focus-ring text-xs font-medium text-[#475569] hover:text-[#0A1628]"
                                      >
                                        Details
                                      </Link>
                                      <Link
                                        to={`${basePath}/topics/${topic._id}/content`}
                                        className="focus-ring text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                                      >
                                        Theory
                                      </Link>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SubjectWorkspace;
import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Columns2,
  Eye,
  Globe,
  PenLine,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { api } from '../api.js';
import { TheoryBlock } from '../components/TheoryBlock.jsx';

const BLOCK_TYPES = [
  { value: 'objectives', label: 'Learning Objectives' },
  { value: 'concept', label: 'Concept' },
  { value: 'definition', label: 'Definition' },
  { value: 'formula', label: 'Formula' },
  { value: 'derivation', label: 'Derivation' },
  { value: 'workedExample', label: 'Worked Example' },
  { value: 'figure', label: 'Figure Caption' },
  { value: 'mistake', label: 'Common Mistake' },
  { value: 'examRelevance', label: 'Exam Relevance' },
  { value: 'revision', label: 'Revision Note' },
];

const STATUS_STEPS = [
  { key: 'draft', number: 1, label: 'Draft', hint: 'Edit blocks and save changes' },
  { key: 'pending_review', number: 2, label: 'Pending Review', hint: 'Awaiting editorial verification' },
  { key: 'published', number: 3, label: 'Published', hint: 'Live for MAKAUT students' },
];

function getStepIndex(status) {
  if (status === 'published') return 2;
  if (status === 'in_review' || status === 'pending_review' || status === 'approved') return 1;
  return 0;
}

function formatStatusLabel(status) {
  if (!status) return 'Draft';
  if (status === 'in_review' || status === 'pending_review') return 'Pending Review';
  if (status === 'approved') return 'Approved';
  if (status === 'changes_requested') return 'Changes Requested';
  return status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ');
}

export function TopicContentEditor() {
  const { topicId } = useParams();
  const navigate = useNavigate();

  const [topic, setTopic] = useState(null);
  const [versions, setVersions] = useState([]);
  const [activeVersionId, setActiveVersionId] = useState(null);
  const [blocks, setBlocks] = useState([]);
  const [changeSummary, setChangeSummary] = useState('');
  const [viewMode, setViewMode] = useState('split'); // 'edit' | 'split' | 'preview'

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [topicRes, versionsRes] = await Promise.all([
        api.getTopic(topicId),
        api.getTheoryContentVersions(topicId).catch((err) => {
          if (err?.status === 404) return { data: { versions: [] } };
          throw err;
        }),
      ]);
      setTopic(topicRes.data?.topic || topicRes.data || null);
      const list = versionsRes.data?.versions || versionsRes.data?.items || [];
      setVersions(list);

      const draft = list.find((v) => v.status === 'draft') || list[0];
      if (draft) {
        setActiveVersionId(draft._id || draft.versionId || null);
        setBlocks(
          Array.isArray(draft.blocks)
            ? [...draft.blocks].sort((a, b) => (a.order || 0) - (b.order || 0))
            : []
        );
        setChangeSummary(draft.changeSummary || '');
      } else {
        setActiveVersionId(null);
        setBlocks([{ type: 'concept', content: '', order: 0 }]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load theory content.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicId]);

  const activeVersion = versions.find((v) => (v._id || v.versionId) === activeVersionId);
  const currentStepIndex = getStepIndex(activeVersion?.status);

  const reindex = (nextBlocks) => nextBlocks.map((b, i) => ({ ...b, order: i }));

  const addBlock = (type = 'concept') => {
    setBlocks((prev) => reindex([...prev, { type, content: '', order: prev.length }]));
  };

  const updateBlock = (index, field, value) => {
    setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, [field]: value } : b)));
  };

  const moveBlock = (index, direction) => {
    setBlocks((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return reindex(copy);
    });
  };

  const removeBlock = (index) => {
    setBlocks((prev) => reindex(prev.filter((_, i) => i !== index)));
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const normalized = reindex(blocks);
      if (activeVersion && activeVersion.status === 'draft') {
        await api.autosaveTheoryContent(topicId, activeVersion._id, {
          blocks: normalized,
          changeSummary: changeSummary || 'Updated draft',
        });
        setMessage('Draft saved.');
      } else {
        await api.createTheoryContent(topicId, {
          blocks: normalized,
          changeSummary: changeSummary || 'New draft version',
        });
        setMessage('New draft version created.');
      }
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not save draft.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!activeVersion) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await api.submitForReview(topicId, activeVersion._id, {});
      setMessage('Submitted for review.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not submit for review.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!activeVersion) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await api.publishTheoryContent(topicId, {
        version: activeVersion.version,
        changeSummary: changeSummary.trim() || `Published version ${activeVersion.version}`,
      });
      setMessage('Theory content published.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not publish version.');
    } finally {
      setSaving(false);
    }
  };

  const previewBlocks = useMemo(
    () => blocks.filter((b) => String(b.content || '').trim().length > 0),
    [blocks]
  );

  if (loading) {
    return (
      <div className="aroha-card-sm flex items-center justify-center p-12">
        <p className="font-sans text-sm text-[#475569]">Loading theory editor...</p>
      </div>
    );
  }

  const showEditorPane = viewMode === 'edit' || viewMode === 'split';
  const showPreviewPane = viewMode === 'preview' || viewMode === 'split';

  return (
    <div className="space-y-4 text-[#0A1628]">
      {/* Editor Toolbar */}
      <header className="aroha-card-sm px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E2ECFF] bg-white px-3 py-1.5 text-xs font-medium text-[#475569] transition hover:bg-[#EBF2FF] hover:text-[#0A1628]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-sans text-base font-semibold text-[#0A1628] sm:text-lg">
                {topic?.title || topicId}
              </h1>
              <p className="text-xs text-[#475569]">
                {activeVersion
                  ? `Version ${activeVersion.version ?? 1} · ${formatStatusLabel(activeVersion.status)}`
                  : 'New topic · saving creates Version 1 (Draft)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Switcher: Edit / Split / Preview */}
            <div
              role="group"
              aria-label="Editor layout"
              className="inline-flex items-center rounded-full border border-[#E2ECFF] bg-[#F8FAFF] p-0.5"
            >
              {[
                { id: 'edit', label: 'Edit', icon: PenLine },
                { id: 'split', label: 'Split', icon: Columns2 },
                { id: 'preview', label: 'Preview', icon: Eye },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  aria-pressed={viewMode === id}
                  className={`focus-ring inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
                    viewMode === id
                      ? 'bg-white text-[#2563EB] shadow-[0_1px_4px_rgba(10,22,40,0.06)]'
                      : 'text-[#475569] hover:text-[#0A1628]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={saving}
              className="aroha-btn-secondary py-1.5 text-xs"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {saving ? 'Saving...' : activeVersion?.status === 'draft' ? 'Save Draft' : 'Create Draft'}
              </span>
            </button>

            {activeVersion?.status === 'draft' && (
              <button
                type="button"
                onClick={handleSubmitReview}
                disabled={saving}
                className="aroha-btn-secondary border-[#2563EB] py-1.5 text-xs text-[#2563EB] hover:bg-[#EBF2FF]"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Submit for Review</span>
              </button>
            )}

            {activeVersion && ['draft', 'approved', 'in_review', 'pending_review'].includes(activeVersion.status) && (
              <button
                type="button"
                onClick={handlePublish}
                disabled={saving}
                className="aroha-btn-primary py-1.5 text-xs"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Publish</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Content Status Stepper: Draft → Pending Review → Published */}
        <section
          aria-label="Content publication status"
          className="aroha-card-sm px-5 py-4"
        >
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            {STATUS_STEPS.map((step, idx) => {
              const isDone = idx < currentStepIndex;
              const isCurrent = idx === currentStepIndex;
              return (
                <li
                  key={step.key}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                    isCurrent
                      ? 'border-[#2563EB] bg-[#EBF2FF]/65'
                      : 'border-[#E2ECFF] bg-[#FFFFFF]'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      isDone || isCurrent
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#EBF2FF] text-[#2563EB]'
                    }`}
                  >
                    {isDone ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                    ) : (
                      step.number
                    )}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`font-sans text-sm font-semibold ${
                        isCurrent ? 'text-[#0A1628]' : 'text-[#475569]'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="truncate text-[11px] text-[#475569]">{step.hint}</p>
                  </div>
                </li>
              );
            })}
          </ol>

          {activeVersion?.reviewComment && (
            <p className="mt-3 rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] px-4 py-2.5 text-xs text-[#475569]">
              <span className="font-semibold text-[#0A1628]">Reviewer note:</span>{' '}
              {activeVersion.reviewComment}
            </p>
          )}
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#93C5FD] bg-[#EBF2FF] px-4 py-3 text-sm text-[#0A1628]"
          >
            {error}
          </div>
        )}
        {message && (
          <div
            role="status"
            className="rounded-xl border border-[#E2ECFF] bg-white px-4 py-3 text-sm font-medium text-[#2563EB]"
          >
            {message}
          </div>
        )}

        {versions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E2ECFF] bg-white px-4 py-3">
            <span className="mr-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#475569]">
              Versions
            </span>
            {versions.map((v) => {
              const id = v._id || v.versionId;
              const isActive = id === activeVersionId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveVersionId(id);
                    setBlocks(
                      Array.isArray(v.blocks)
                        ? [...v.blocks].sort((a, b) => (a.order || 0) - (b.order || 0))
                        : []
                    );
                    setChangeSummary(v.changeSummary || '');
                  }}
                  className={`focus-ring rounded-full px-3 py-1 text-xs font-medium transition ${
                    isActive
                      ? 'bg-[#2563EB] text-white'
                      : 'border border-[#E2ECFF] bg-white text-[#475569] hover:bg-[#EBF2FF] hover:text-[#0A1628]'
                  }`}
                >
                  v{v.version ?? 1} · {formatStatusLabel(v.status)}
                </button>
              );
            })}
          </div>
        )}

        {/* Split-Pane Editor + Live Student Preview */}
        <div
          className={`grid grid-cols-1 items-start gap-6 ${
            viewMode === 'split' ? 'lg:grid-cols-2' : ''
          }`}
        >
          {showEditorPane && (
            <section aria-label="Block editor" className="space-y-4">
              <div className="aroha-card-sm p-4">
                <label
                  htmlFor="change-summary"
                  className="mb-1.5 block text-xs font-medium text-[#475569]"
                >
                  Change Summary
                </label>
                <input
                  id="change-summary"
                  type="text"
                  value={changeSummary}
                  onChange={(e) => setChangeSummary(e.target.value)}
                  placeholder="Describe what changed in this version..."
                  className="aroha-input"
                />
              </div>

              {blocks.map((block, idx) => (
                <div key={idx} className="aroha-card-sm space-y-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs tabular-nums text-[#94A3B8]">
                        #{idx + 1}
                      </span>
                      <select
                        aria-label={`Block ${idx + 1} type`}
                        value={block.type}
                        onChange={(e) => updateBlock(idx, 'type', e.target.value)}
                        className="rounded-lg border border-[#E2ECFF] bg-[#F8FAFF] px-2.5 py-1.5 text-xs font-medium text-[#0A1628] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                      >
                        {BLOCK_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveBlock(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move block ${idx + 1} up`}
                        className="focus-ring inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2ECFF] bg-white text-[#475569] transition hover:bg-[#EBF2FF] hover:text-[#0A1628] disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBlock(idx, 1)}
                        disabled={idx === blocks.length - 1}
                        aria-label={`Move block ${idx + 1} down`}
                        className="focus-ring inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2ECFF] bg-white text-[#475569] transition hover:bg-[#EBF2FF] hover:text-[#0A1628] disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBlock(idx)}
                        aria-label={`Remove block ${idx + 1}`}
                        className="focus-ring inline-flex items-center gap-1 rounded-lg border border-[#E2ECFF] bg-white px-2 py-1 text-xs font-medium text-[#475569] transition hover:border-[#2563EB] hover:bg-[#EBF2FF] hover:text-[#0A1628]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </div>
                  </div>
                  <textarea
                    aria-label={`Block ${idx + 1} content`}
                    rows={4}
                    value={block.content || ''}
                    onChange={(e) => updateBlock(idx, 'content', e.target.value)}
                    placeholder="Enter theory text or inline math using $...$ or $$...$$"
                    className="aroha-input font-sans leading-relaxed"
                  />
                </div>
              ))}

              <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white/70 p-4">
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#475569]">
                  Add Block
                </p>
                <div className="flex flex-wrap gap-2">
                  {BLOCK_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => addBlock(t.value)}
                      className="focus-ring inline-flex items-center gap-1 rounded-full border border-[#E2ECFF] bg-white px-3 py-1.5 text-xs font-medium text-[#2563EB] transition hover:border-[#2563EB] hover:bg-[#EBF2FF]"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {showPreviewPane && (
            <aside
              aria-label="Live student preview"
              className={`aroha-card-sm overflow-hidden ${
                viewMode === 'split' ? 'lg:sticky lg:top-24 lg:max-h-[calc(100vh-7.5rem)] lg:overflow-y-auto' : ''
              }`}
            >
              <div className="flex items-center justify-between border-b border-[#E2ECFF] bg-[#F8FAFF] px-5 py-3">
                <div>
                  <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
                    Live Student Preview
                  </p>
                  <p className="text-xs text-[#475569]">
                    Updates as you edit · {previewBlocks.length} visible{' '}
                    {previewBlocks.length === 1 ? 'block' : 'blocks'}
                  </p>
                </div>
                <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB]">
                  {formatStatusLabel(activeVersion?.status)}
                </span>
              </div>

              <div className="space-y-4 p-6">
                {topic?.title && (
                  <h2 className="aroha-heading border-b border-[#E2ECFF] pb-4 text-2xl sm:text-3xl">
                    {topic.title}
                  </h2>
                )}

                {previewBlocks.length === 0 ? (
                  <div className="rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] px-5 py-10 text-center">
                    <p className="text-sm font-medium text-[#0A1628]">Nothing to preview yet</p>
                    <p className="mt-1 text-xs text-[#475569]">
                      Start typing in any block on the left to see how students will read it.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {previewBlocks.map((block, idx) => (
                      <TheoryBlock key={`${idx}-${block.type}`} block={block} />
                    ))}
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}

export default TopicContentEditor;

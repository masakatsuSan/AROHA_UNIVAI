import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  List,
  Upload,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api } from '../api.js';

const SYLLABUS_CSV_TEMPLATE = [
  'disciplineCode,subjectCode,subjectTitle,semesterNumber,credits,unitNumber,unitTitle,chapterNumber,chapterTitle,topicTitle,topicSlug,estimatedStudyMinutes,learningObjectives,description',
  'CSE,PCC-CS501,Compiler Design,5,4,1,Introduction to Compiling,1,Lexical Analysis,Role of Lexical Analyzer,role-of-lexical-analyzer,35,"Define tokens|Explain input buffering",Core MAKAUT CSE Semester 5 syllabus',
  'CSE,PCC-CS501,Compiler Design,5,4,1,Introduction to Compiling,1,Lexical Analysis,Regular Expressions and Finite Automata,regex-finite-automata,45,"Convert regex to NFA|Minimize DFA",Core MAKAUT CSE Semester 5 syllabus',
  'CSE,PCC-CS501,Compiler Design,5,4,2,Syntax Analysis,1,Top-Down Parsing,LL(1) Grammar and FIRST/FOLLOW Sets,ll1-first-follow,50,"Compute FIRST and FOLLOW|Construct LL(1) table",Core MAKAUT CSE Semester 5 syllabus',
].join('\n');

const SYLLABUS_HIERARCHICAL_JSON_TEMPLATE = JSON.stringify(
  {
    disciplineCode: 'CSE',
    semesterNumber: 5,
    subjects: [
      {
        subjectCode: 'PCC-CS501',
        subjectTitle: 'Compiler Design',
        credits: 4,
        description: 'Core MAKAUT CSE Semester 5 syllabus — compiler phases, parsing, code generation.',
        modules: [
          {
            unitNumber: 1,
            unitTitle: 'Introduction to Compiling',
            description: 'Structure of a compiler and lexical analysis fundamentals.',
            chapters: [
              {
                chapterTitle: 'Lexical Analysis',
                topics: [
                  {
                    topicTitle: 'Role of Lexical Analyzer',
                    topicSlug: 'role-of-lexical-analyzer',
                    estimatedStudyMinutes: 35,
                    learningObjectives: ['Define tokens, patterns, and lexemes', 'Explain input buffering'],
                  },
                  {
                    topicTitle: 'Regular Expressions and Finite Automata',
                    topicSlug: 'regex-finite-automata',
                    estimatedStudyMinutes: 45,
                    learningObjectives: ['Convert regular expressions to NFA', 'Minimize DFA states'],
                  },
                ],
              },
            ],
          },
          {
            unitNumber: 2,
            unitTitle: 'Syntax Analysis',
            description: 'Context-free grammars, top-down and bottom-up parsing.',
            chapters: [
              {
                chapterTitle: 'Top-Down Parsing',
                topics: [
                  {
                    topicTitle: 'LL(1) Grammar and FIRST/FOLLOW Sets',
                    topicSlug: 'll1-first-follow',
                    estimatedStudyMinutes: 50,
                    learningObjectives: ['Compute FIRST and FOLLOW sets', 'Construct LL(1) parsing table'],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  null,
  2
);

const PYQ_CSV_TEMPLATE = [
  'subjectCode,questionType,marks,year,session,topicWeightages,questionText,explanation,sourceLocator',
  'PCC-CS501,short,5,2023,Odd,"role-of-lexical-analyzer:3|regex-finite-automata:2","Distinguish between a token, a pattern, and a lexeme with suitable examples.","Token is a category, pattern is the rule, lexeme is the matched character sequence.","MAKAUT Odd 2023 Paper Q2(a)"',
  'PCC-CS501,long,15,2022,Odd,"ll1-first-follow:10|role-of-lexical-analyzer:5","Compute FIRST and FOLLOW sets for the given arithmetic grammar and construct its LL(1) parsing table.","Verify absence of left recursion and factor common prefixes before computing sets.","MAKAUT Odd 2022 Paper Q4"',
].join('\n');

const PYQ_JSON_TEMPLATE = JSON.stringify(
  [
    {
      subjectCode: 'PCC-CS501',
      questionType: 'long',
      marks: 15,
      year: 2023,
      session: 'Odd',
      topicMappings: [
        {
          topicSlug: 'll1-first-follow',
          weightageMarks: 10,
          isPrimary: true,
          relevance: 'core',
          mappingNote: 'Main parsing table construction',
        },
        {
          topicSlug: 'role-of-lexical-analyzer',
          weightageMarks: 5,
          isPrimary: false,
          relevance: 'supporting',
          mappingNote: 'Token stream formulation',
        },
      ],
      questionText: 'Compute FIRST and FOLLOW sets for the given grammar and build the predictive LL(1) parsing table.',
      explanation: 'Eliminate left recursion first, then compute FIRST and FOLLOW before filling table entries.',
      sourceLocator: 'MAKAUT Odd 2023 Paper Q4(a)',
    },
  ],
  null,
  2
);

function escapeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function BulkImportPage() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const isSuperAdminView = pathname.startsWith('/super-admin');
  const basePath = isSuperAdminView ? '/super-admin' : '/ops';
  const fileInputRef = useRef(null);

  const [meta, setMeta] = useState({
    disciplines: [],
    curriculumVersions: [],
    subjects: [],
    recentImports: [],
    limits: { maxRows: 1000, maxBytes: 2_000_000 },
  });
  const [metaLoading, setMetaLoading] = useState(true);

  const [mode, setMode] = useState('syllabus');
  const [format, setFormat] = useState('json');
  const [departmentCode, setDepartmentCode] = useState('');
  const [conflictMode, setConflictMode] = useState('skip');
  const [defaultSemester, setDefaultSemester] = useState('');
  const [defaultCredits, setDefaultCredits] = useState('');
  const [curriculumVersionId, setCurriculumVersionId] = useState('');
  const [rawData, setRawData] = useState('');
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [previewView, setPreviewView] = useState('tree');
  const [validating, setValidating] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewSignature, setPreviewSignature] = useState('');
  const [commitResult, setCommitResult] = useState(null);

  const refreshMeta = async () => {
    try {
      const res = await api.getBulkImportMeta();
      const loaded = res.data || {};
      setMeta({
        disciplines: loaded.disciplines || [],
        curriculumVersions: loaded.curriculumVersions || [],
        subjects: loaded.subjects || [],
        recentImports: loaded.recentImports || [],
        limits: loaded.limits || { maxRows: 1000, maxBytes: 2_000_000 },
      });
      if (user?.role === 'operator' && loaded.disciplines?.length === 1) {
        setDepartmentCode(loaded.disciplines[0].code);
      }
      if (loaded.curriculumVersions?.length > 0 && !curriculumVersionId) {
        setCurriculumVersionId(loaded.curriculumVersions[0]._id);
      }
    } catch {
      // Non-fatal: admin can still paste and import
    } finally {
      setMetaLoading(false);
    }
  };

  useEffect(() => {
    refreshMeta();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentSignature = useMemo(
    () =>
      `${mode}::${format}::${conflictMode}::${departmentCode.trim().toUpperCase()}::${defaultSemester}::${defaultCredits}::${curriculumVersionId}::${rawData}`,
    [mode, format, conflictMode, departmentCode, defaultSemester, defaultCredits, curriculumVersionId, rawData]
  );

  const isPreviewFresh = Boolean(preview) && previewSignature === currentSignature;

  const handleLoadTemplate = (overrideFormat) => {
    const targetFormat = overrideFormat || format;
    if (overrideFormat) setFormat(overrideFormat);
    const content =
      mode === 'syllabus'
        ? targetFormat === 'csv'
          ? SYLLABUS_CSV_TEMPLATE
          : SYLLABUS_HIERARCHICAL_JSON_TEMPLATE
        : targetFormat === 'csv'
          ? PYQ_CSV_TEMPLATE
          : PYQ_JSON_TEMPLATE;
    setRawData(content);
    setFileName(
      mode === 'syllabus'
        ? targetFormat === 'json'
          ? 'makaut-syllabus-modules-sample.json'
          : 'makaut-syllabus-flat-sample.csv'
        : targetFormat === 'json'
          ? 'makaut-pyqs-weighted-sample.json'
          : 'makaut-pyqs-weighted-sample.csv'
    );
    setPreview(null);
    setCommitResult(null);
    setError('');
  };

  const handleDownloadTemplate = () => {
    const filename =
      mode === 'syllabus'
        ? format === 'json'
          ? 'aroha-makaut-syllabus-modules.json'
          : 'aroha-makaut-syllabus-flat.csv'
        : format === 'json'
          ? 'aroha-makaut-pyq-weighted.json'
          : 'aroha-makaut-pyq-weighted.csv';
    const content =
      mode === 'syllabus'
        ? format === 'csv'
          ? SYLLABUS_CSV_TEMPLATE
          : SYLLABUS_HIERARCHICAL_JSON_TEMPLATE
        : format === 'csv'
          ? PYQ_CSV_TEMPLATE
          : PYQ_JSON_TEMPLATE;
    downloadFile(
      filename,
      content,
      format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8'
    );
  };

  const handleDownloadErrors = () => {
    if (!preview?.errors?.length) return;
    const rows = [
      'row,message',
      ...preview.errors.map((e) => `${escapeCsvCell(e.row)},${escapeCsvCell(e.message)}`),
    ].join('\n');
    downloadFile('aroha-import-errors.csv', rows, 'text/csv;charset=utf-8');
  };

  const readSelectedFile = (file) => {
    if (!file) return;
    const maxBytes = meta.limits?.maxBytes || 2_000_000;
    if (file.size > maxBytes) {
      setError(`File exceeds the ${Math.round(maxBytes / 1_000_000)} MB limit. Split large batches.`);
      return;
    }
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.json')) setFormat('json');
    else if (lower.endsWith('.csv')) setFormat('csv');

    const reader = new FileReader();
    reader.onload = () => {
      setRawData(String(reader.result || ''));
      setFileName(file.name);
      setPreview(null);
      setCommitResult(null);
      setError('');
    };
    reader.onerror = () => {
      setError('Could not read the selected file.');
    };
    reader.readAsText(file);
  };

  const handleFileChange = (event) => {
    readSelectedFile(event.target.files?.[0]);
    event.target.value = '';
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) readSelectedFile(file);
  };

  const buildPayload = (dryRun) => ({
    mode,
    format,
    rawData,
    dryRun,
    conflictMode,
    ...(departmentCode.trim() ? { departmentCode: departmentCode.trim().toUpperCase() } : {}),
    ...(defaultSemester ? { defaultSemester: Number(defaultSemester) } : {}),
    ...(defaultCredits !== '' ? { defaultCredits: Number(defaultCredits) } : {}),
    ...(curriculumVersionId ? { curriculumVersionId } : {}),
  });

  const handleDryRun = async () => {
    if (!rawData.trim()) {
      setError('Upload a CSV/JSON file or paste syllabus data before validating.');
      return;
    }
    setValidating(true);
    setError('');
    setCommitResult(null);
    try {
      const res = await api.bulkImport(buildPayload(true));
      const data = res.data || null;
      setPreview(data);
      setPreviewSignature(currentSignature);
      if (data?.previewTree?.length > 0) setPreviewView('tree');
      else setPreviewView('table');
    } catch (err) {
      setPreview(null);
      setError(err.message || 'Validation failed.');
    } finally {
      setValidating(false);
    }
  };

  const handleCommit = async () => {
    if (!isPreviewFresh || !preview) return;
    if (preview.validCount === 0 && conflictMode === 'skip') return;
    setCommitting(true);
    setError('');
    try {
      const res = await api.bulkImport(buildPayload(false));
      setCommitResult(res.data || null);
      await refreshMeta();
    } catch (err) {
      setError(err.message || 'Import commit failed.');
    } finally {
      setCommitting(false);
    }
  };

  const canCommit =
    isPreviewFresh &&
    Boolean(preview) &&
    (preview.validCount > 0 || (conflictMode === 'update_existing' && preview.totalRows > preview.errorCount));

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2ECFF] pb-6">
        <div className="max-w-2xl">
          <p className="aroha-eyebrow">
            {user?.role === 'super_admin' ? 'Global Admin · Bulk Import' : 'Department Ops · Bulk Import'}
          </p>
          <h1 className="aroha-heading mt-2 text-3xl sm:text-4xl">
            Import MAKAUT syllabus &amp; PYQs
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            Push entire subjects, modules, chapters, topics, or marks-weighted PYQs in a single batch.
            Every new item lands strictly as a <span className="font-medium text-[#0A1628]">draft</span> until reviewed and published.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleLoadTemplate('json')}
            className="aroha-btn-secondary py-2 text-xs"
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{mode === 'syllabus' ? 'Modules JSON Sample' : 'Weighted PYQ JSON'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleLoadTemplate('csv')}
            className="aroha-btn-secondary py-2 text-xs"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CSV Sample</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="aroha-btn-secondary py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Template</span>
          </button>
        </div>
      </header>

      {/* Workflow Stepper */}
      <ol aria-label="Import workflow" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          {
            step: '1',
            label: 'Upload or Paste',
            hint: `Up to ${meta.limits?.maxRows || 1000} rows · ${Math.round((meta.limits?.maxBytes || 2_000_000) / 1_000_000)} MB`,
            active: !preview && !commitResult,
            done: Boolean(preview || commitResult),
          },
          {
            step: '2',
            label: 'Validate Structure',
            hint: 'Dry-run tree & error check',
            active: Boolean(preview && !commitResult),
            done: Boolean(commitResult),
          },
          {
            step: '3',
            label: 'Push as Drafts',
            hint: 'Safe & audited database write',
            active: Boolean(commitResult),
            done: Boolean(commitResult),
          },
        ].map((item) => (
          <li
            key={item.step}
            className={`flex items-center gap-3 rounded-2xl border px-4 py-3.5 transition ${
              item.active
                ? 'border-[#2563EB] bg-[#EBF2FF]/65 text-[#0A1628]'
                : 'border-[#E2ECFF] bg-white text-[#475569]'
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                item.active || item.done
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[#EBF2FF] text-[#2563EB]'
              }`}
            >
              {item.done && !item.active ? '✓' : item.step}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#0A1628]">{item.label}</p>
              <p className="truncate text-[11px] text-[#475569]">{item.hint}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* Main Controls Card */}
      <section className="aroha-card-sm space-y-6 p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#475569]">Content Type</p>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] p-1">
              {[
                { id: 'syllabus', label: 'Syllabus' },
                { id: 'pyq', label: 'PYQs' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setMode(opt.id);
                    setPreview(null);
                    setCommitResult(null);
                    setError('');
                  }}
                  className={`focus-ring rounded-lg px-3 py-2 text-xs font-medium transition ${
                    mode === opt.id
                      ? 'bg-white text-[#2563EB] shadow-[0_1px_4px_rgba(10,22,40,0.06)]'
                      : 'text-[#475569] hover:text-[#0A1628]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-[#475569]">Input Format</p>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] p-1">
              {[
                { id: 'json', label: 'JSON' },
                { id: 'csv', label: 'CSV' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFormat(opt.id);
                    setPreview(null);
                    setCommitResult(null);
                    setError('');
                  }}
                  className={`focus-ring rounded-lg px-3 py-2 text-xs font-medium transition ${
                    format === opt.id
                      ? 'bg-white text-[#2563EB] shadow-[0_1px_4px_rgba(10,22,40,0.06)]'
                      : 'text-[#475569] hover:text-[#0A1628]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="import-dept-code" className="mb-1.5 block text-xs font-medium text-[#475569]">
              Department / Branch
            </label>
            {meta.disciplines.length > 0 ? (
              <select
                id="import-dept-code"
                value={departmentCode}
                disabled={user?.role === 'operator' && meta.disciplines.length === 1}
                onChange={(e) => setDepartmentCode(e.target.value)}
                className="aroha-input h-[42px] disabled:bg-[#F8FAFF]"
              >
                {user?.role === 'super_admin' && <option value="">From file rows (auto)</option>}
                {meta.disciplines.map((d) => (
                  <option key={d._id} value={d.code}>
                    {d.code} · {d.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="import-dept-code"
                type="text"
                value={departmentCode}
                onChange={(e) => setDepartmentCode(e.target.value)}
                placeholder="e.g. CSE, ECE, EE"
                className="aroha-input h-[42px] uppercase"
              />
            )}
          </div>

          <div>
            <label htmlFor="import-conflict-mode" className="mb-1.5 block text-xs font-medium text-[#475569]">
              Existing Draft Handling
            </label>
            <select
              id="import-conflict-mode"
              value={conflictMode}
              onChange={(e) => setConflictMode(e.target.value)}
              className="aroha-input h-[42px]"
            >
              <option value="skip">Skip existing duplicates</option>
              <option value="update_existing">Update existing drafts</option>
            </select>
          </div>
        </div>

        {/* Optional MAKAUT Defaults */}
        {mode === 'syllabus' && (
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] p-4 sm:grid-cols-3">
            <div>
              <label htmlFor="import-default-sem" className="mb-1 block text-[11px] font-medium text-[#475569]">
                Default Semester (if omitted)
              </label>
              <select
                id="import-default-sem"
                value={defaultSemester}
                onChange={(e) => setDefaultSemester(e.target.value)}
                className="aroha-input h-9 py-1 text-xs"
              >
                <option value="">Read from file</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>Semester {n}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="import-default-credits" className="mb-1 block text-[11px] font-medium text-[#475569]">
                Default Credits (if omitted)
              </label>
              <input
                id="import-default-credits"
                type="number"
                min="0"
                max="20"
                step="0.5"
                value={defaultCredits}
                onChange={(e) => setDefaultCredits(e.target.value)}
                placeholder="e.g. 4"
                className="aroha-input h-9 py-1 text-xs tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="import-curriculum" className="mb-1 block text-[11px] font-medium text-[#475569]">
                Curriculum Version
              </label>
              <select
                id="import-curriculum"
                value={curriculumVersionId}
                onChange={(e) => setCurriculumVersionId(e.target.value)}
                className="aroha-input h-9 py-1 text-xs"
              >
                <option value="">Default active curriculum</option>
                {meta.curriculumVersions.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.version} · {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Drag & Drop File Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-6 text-center transition ${
            isDragging
              ? 'border-[#2563EB] bg-[#EBF2FF]'
              : 'border-[#CBD5E1] bg-[#F8FAFF]/70 hover:border-[#93C5FD]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.json,text/csv,application/json"
            onChange={handleFileChange}
            className="sr-only"
            id="import-file-upload"
          />
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#2563EB]">
            <Upload className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-sm font-medium text-[#0A1628]">
            {fileName ? `Loaded: ${fileName}` : 'Drop a MAKAUT syllabus JSON or CSV file here'}
          </p>
          <p className="mt-0.5 text-xs text-[#475569]">
            {mode === 'syllabus'
              ? 'Supports flat rows (unitNumber / moduleNumber) and nested { subjects: [{ modules: [{ chapters: [{ topics }] }] }] } JSON.'
              : 'Supports topicSlugs, CSV topicWeightages (slug:marks|slug2:marks), or JSON topicMappings with weightageMarks.'}
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="aroha-btn-secondary mt-3 py-1.5 text-xs"
          >
            Choose File
          </button>
        </div>

        {/* Raw Editor */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="import-raw-data" className="text-xs font-medium text-[#475569]">
              Or paste / inspect {format.toUpperCase()} payload directly
            </label>
            {rawData && (
              <button
                type="button"
                onClick={() => {
                  setRawData('');
                  setFileName('');
                  setPreview(null);
                  setCommitResult(null);
                }}
                className="text-xs font-medium text-[#475569] hover:text-[#2563EB]"
              >
                Clear editor
              </button>
            )}
          </div>
          <textarea
            id="import-raw-data"
            rows={10}
            value={rawData}
            onChange={(e) => {
              setRawData(e.target.value);
              setCommitResult(null);
              if (error) setError('');
            }}
            placeholder={
              mode === 'syllabus' && format === 'json'
                ? 'Paste hierarchical MAKAUT { "subjects": [{ "modules": [...] }] } JSON or click "Modules JSON Sample"...'
                : format === 'csv'
                  ? 'Paste CSV with header row or click "CSV Sample"...'
                  : 'Paste a JSON array of objects or load a sample above...'
            }
            className="aroha-input font-mono text-xs leading-relaxed"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-[#93C5FD] bg-[#EBF2FF] px-4 py-3 text-sm text-[#0A1628]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[#475569]">
            Published live records are never overwritten; updates apply only to existing <span className="font-medium text-[#0A1628]">drafts</span>.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDryRun}
              disabled={validating || committing}
              className="aroha-btn-secondary py-2 text-xs"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{validating ? 'Validating...' : 'Validate & Preview'}</span>
            </button>
            <button
              type="button"
              onClick={handleCommit}
              disabled={!canCommit || committing}
              className="aroha-btn-primary py-2 text-xs disabled:opacity-45"
            >
              <span>{committing ? 'Importing...' : 'Commit as Drafts'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Commit Success Banner */}
      {commitResult && (
        <section
          role="status"
          className="aroha-card-sm space-y-4 border-[#2563EB] bg-[#EBF2FF]/55 p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
              <div>
                <h2 className="font-sans text-base font-semibold text-[#0A1628]">
                  Import pushed safely as drafts
                </h2>
                <p className="text-xs text-[#475569]">
                  Layout: {commitResult.sourceLayout?.replace('_', ' ') || format.toUpperCase()} · {commitResult.duplicateCount || 0} duplicates skipped
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`${basePath}/pyqs`} className="aroha-btn-secondary py-1.5 text-xs">
                <span>Link PYQs</span>
              </Link>
              <Link to={`${basePath}/subjects`} className="aroha-btn-primary py-1.5 text-xs">
                <span>All Subjects</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {[
              ...Object.entries(commitResult.created || {}).map(([k, v]) => ({ label: `New ${k}`, value: v })),
              ...Object.entries(commitResult.updated || {})
                .filter(([, v]) => v > 0)
                .map(([k, v]) => ({ label: `Updated ${k}`, value: v })),
            ]
              .filter((item) => item.value > 0)
              .map((item) => (
                <div key={item.label} className="rounded-xl border border-[#E2ECFF] bg-white px-3.5 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#475569]">
                    {item.label}
                  </p>
                  <p className="mt-0.5 font-display text-xl font-semibold tabular-nums text-[#0A1628]">
                    {item.value}
                  </p>
                </div>
              ))}
          </div>

          {commitResult.importedSubjects?.length > 0 && (
            <div className="space-y-2 border-t border-[#E2ECFF] pt-3">
              <p className="text-xs font-medium text-[#475569]">Jump directly into imported subjects:</p>
              <div className="flex flex-wrap gap-2">
                {commitResult.importedSubjects.map((subj) => (
                  <Link
                    key={subj._id}
                    to={`${basePath}/subjects/${subj.offeringId || subj._id}`}
                    className="inline-flex items-center gap-2 rounded-full border border-[#E2ECFF] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0A1628] transition hover:border-[#2563EB] hover:text-[#2563EB]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                    <span className="font-mono">{subj.subjectCode}</span>
                    <span className="text-[#475569]">· {subj.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Validation Preview */}
      {preview && (
        <section className="space-y-4" aria-labelledby="heading-import-preview">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="heading-import-preview" className="aroha-heading text-2xl">
                Validation Preview
              </h2>
              <p className="mt-0.5 text-xs text-[#475569]">
                Detected layout:{' '}
                <span className="font-medium text-[#0A1628]">
                  {preview.sourceLayout === 'hierarchical_json'
                    ? 'Hierarchical MAKAUT Modules JSON'
                    : preview.sourceLayout === 'flat_csv'
                      ? 'Flat CSV rows'
                      : 'Flat JSON rows'}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!isPreviewFresh && (
                <span className="rounded-full bg-[#EBF2FF] px-3 py-1 text-xs font-medium text-[#2563EB]">
                  Input changed — re-validate before committing
                </span>
              )}
              {preview.previewTree?.length > 0 && (
                <div className="inline-flex rounded-xl border border-[#E2ECFF] bg-[#F8FAFF] p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewView('tree')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                      previewView === 'tree' ? 'bg-white text-[#2563EB]' : 'text-[#475569]'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tree</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewView('table')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                      previewView === 'table' ? 'bg-white text-[#2563EB]' : 'text-[#475569]'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Table</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Total Rows', value: preview.totalRows },
              {
                label: mode === 'syllabus' ? 'Subjects / Modules' : 'Valid New',
                value:
                  mode === 'syllabus' && preview.summary
                    ? `${preview.summary.subjects} / ${preview.summary.units}`
                    : preview.validCount,
              },
              { label: 'Duplicates', value: preview.duplicateCount },
              { label: 'Errors', value: preview.errorCount },
            ].map((stat) => (
              <div key={stat.label} className="aroha-card-sm p-4">
                <p className="text-xs font-medium text-[#475569]">{stat.label}</p>
                <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#0A1628]">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {preview.errors?.length > 0 && (
            <div className="aroha-card-sm space-y-3 border-[#93C5FD] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
                  Row Errors ({preview.errors.length})
                </p>
                <button
                  type="button"
                  onClick={handleDownloadErrors}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download Error CSV</span>
                </button>
              </div>
              <ul className="max-h-56 space-y-1.5 overflow-y-auto text-xs text-[#0A1628]">
                {preview.errors.map((errItem, idx) => (
                  <li key={`${errItem.row}-${idx}`}>
                    <span className="font-semibold tabular-nums">Row {errItem.row}:</span>{' '}
                    <span className="text-[#475569]">{errItem.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Hierarchy Tree Preview */}
          {mode === 'syllabus' && previewView === 'tree' && preview.previewTree?.length > 0 && (
            <div className="space-y-4">
              {preview.previewTree.map((subj) => (
                <div key={subj.subjectCode} className="aroha-card-sm overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECFF] bg-[#F8FAFF] px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#EBF2FF] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#2563EB]">
                        {subj.subjectCode}
                      </span>
                      <span className="text-sm font-semibold text-[#0A1628]">{subj.subjectTitle}</span>
                      <span className="text-xs text-[#475569]">
                        {subj.disciplineCode} · Sem {subj.semesterNumber}
                        {subj.credits !== null ? ` · ${subj.credits} credits` : ''}
                      </span>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#475569] ring-1 ring-[#E2ECFF]">
                      {subj.unitCount} module{subj.unitCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="divide-y divide-[#E2ECFF]">
                    {subj.units.map((unit) => (
                      <div key={unit.unitNumber} className="px-5 py-4">
                        <p className="text-sm font-semibold text-[#0A1628]">
                          Module {unit.unitNumber}: {unit.unitTitle}
                        </p>
                        <div className="mt-2.5 space-y-2 pl-4 border-l border-[#E2ECFF]">
                          {unit.chapters.map((ch) => (
                            <div key={ch.chapterTitle}>
                              <p className="text-xs font-medium text-[#475569]">{ch.chapterTitle}</p>
                              <ul className="mt-1 flex flex-wrap gap-1.5">
                                {ch.topics.map((t) => (
                                  <li
                                    key={t.topicSlug}
                                    className="rounded-lg bg-[#F8FAFF] px-2.5 py-1 text-xs text-[#0A1628] ring-1 ring-[#E2ECFF]"
                                  >
                                    {t.topicTitle}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Flat Table Preview */}
          {(previewView === 'table' || mode === 'pyq') && preview.previewRows?.length > 0 && (
            <div className="aroha-card-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2ECFF] bg-[#F8FAFF] text-[11px] font-semibold uppercase tracking-[0.08em] text-[#475569]">
                      <th className="px-4 py-3">Row</th>
                      {mode === 'syllabus' ? (
                        <>
                          <th className="px-4 py-3">Dept</th>
                          <th className="px-4 py-3">Subject</th>
                          <th className="px-4 py-3">Sem</th>
                          <th className="px-4 py-3">Module</th>
                          <th className="px-4 py-3">Chapter</th>
                          <th className="px-4 py-3">Topic</th>
                        </>
                      ) : (
                        <>
                          <th className="px-4 py-3">Subject</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3">Marks</th>
                          <th className="px-4 py-3">Year</th>
                          <th className="px-4 py-3">Linked Topics &amp; Weightage</th>
                        </>
                      )}
                      <th className="px-4 py-3">State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2ECFF]">
                    {preview.previewRows.map((row) => (
                      <tr key={row.row} className="hover:bg-[#F8FAFF]">
                        <td className="px-4 py-3 tabular-nums text-[#475569]">{row.row}</td>
                        {mode === 'syllabus' ? (
                          <>
                            <td className="px-4 py-3 font-medium text-[#0A1628]">{row.disciplineCode}</td>
                            <td className="px-4 py-3 font-mono text-[#0A1628]">{row.subjectCode}</td>
                            <td className="px-4 py-3 tabular-nums text-[#475569]">{row.semesterNumber}</td>
                            <td className="px-4 py-3 text-[#475569]">{row.unit}</td>
                            <td className="px-4 py-3 text-[#475569]">{row.chapter}</td>
                            <td className="px-4 py-3 font-medium text-[#0A1628]">{row.topic}</td>
                          </>
                        ) : (
                          <>
                            <td className="px-4 py-3 font-mono text-[#0A1628]">{row.subjectCode}</td>
                            <td className="px-4 py-3 text-[#475569]">{row.questionType}</td>
                            <td className="px-4 py-3 tabular-nums text-[#0A1628]">{row.marks}</td>
                            <td className="px-4 py-3 tabular-nums text-[#475569]">
                              {row.year ? `${row.year}${row.session ? ` · ${row.session}` : ''}` : '—'}
                            </td>
                            <td className="px-4 py-3 text-[#475569]">
                              {row.topics?.length > 0 ? row.topics.join(', ') : 'Unmapped'}
                            </td>
                          </>
                        )}
                        <td className="px-4 py-3">
                          <span className="inline-flex rounded-full bg-[#EBF2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB]">
                            {row.duplicate ? 'duplicate' : 'draft'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Existing Subject Codes & Recent Import History */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="aroha-card-sm space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0A1628]">Existing Subjects in Scope</h2>
            <span className="text-xs tabular-nums text-[#475569]">{meta.subjects.length}</span>
          </div>
          {metaLoading ? (
            <p className="text-xs text-[#475569]">Loading subjects...</p>
          ) : meta.subjects.length === 0 ? (
            <p className="text-xs text-[#475569]">
              No subjects yet. Load the <span className="font-medium text-[#0A1628]">Modules JSON Sample</span> above to push your first MAKAUT syllabus.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {meta.subjects.slice(0, 24).map((s) => (
                <Link
                  key={s._id}
                  to={`${basePath}/subjects/${s._id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFF] px-2.5 py-1 text-xs text-[#0A1628] ring-1 ring-[#E2ECFF] transition hover:text-[#2563EB] hover:ring-[#93C5FD]"
                >
                  <span className="font-mono font-medium">{s.subjectCode}</span>
                  <span className="text-[#475569]">S{s.semesterNumber || '—'}</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="aroha-card-sm space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0A1628]">
              <Clock className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              <span>Recent Imports</span>
            </h2>
          </div>
          {meta.recentImports.length === 0 ? (
            <p className="text-xs text-[#475569]">No bulk imports recorded yet.</p>
          ) : (
            <ul className="divide-y divide-[#E2ECFF] text-xs">
              {meta.recentImports.slice(0, 5).map((entry) => {
                const d = entry.details || {};
                const createdTotal = Object.values(d.created || {}).reduce((s, n) => s + (Number(n) || 0), 0);
                return (
                  <li key={entry._id} className="flex items-center justify-between gap-2 py-2">
                    <div>
                      <p className="font-medium text-[#0A1628]">
                        {d.mode === 'pyq' ? 'PYQ Import' : 'Syllabus Import'} · {String(d.format || '').toUpperCase()}
                      </p>
                      <p className="text-[#475569]">
                        {createdTotal} created · {d.duplicateCount || 0} duplicates · {d.errorCount || 0} errors
                      </p>
                    </div>
                    <span className="shrink-0 tabular-nums text-[#475569]">
                      {entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : '—'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default BulkImportPage;

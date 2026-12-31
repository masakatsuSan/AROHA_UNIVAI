import { z } from 'zod';
import { AppError } from '../../shared/errors/AppError.js';
import {
  Institution,
  Programme,
  Discipline,
  CurriculumVersion,
  Subject,
  SubjectOffering,
  Unit,
  Chapter,
  Topic,
  PYQ,
  PYQTopicMapping,
} from './models.js';
import { AcademicYear } from './hierarchyModels.js';
import { AuditLog } from '../auth/models.js';
import { auditLog } from '../auth/service.js';

export const MAX_IMPORT_BYTES = 2_000_000;
export const MAX_IMPORT_ROWS = 1000;

const QUESTION_TYPES = ['mcq', 'short', 'long', 'numerical', 'derivation', 'programming'];
const MAPPING_RELEVANCE = ['core', 'supporting', 'revision'];

function hasUnsafeMarkup(val) {
  if (!val || typeof val !== 'string') return false;
  return (
    /<\s*(script|style|iframe|object|embed|applet|svg|math|link|meta|base)\b/i.test(val) ||
    /(javascript|vbscript)\s*:/i.test(val) ||
    /<[^>]*\bon[a-z]+\s*=/i.test(val)
  );
}

const safeText = (schema) =>
  schema.refine((val) => !val || !hasUnsafeMarkup(val), 'Value contains unsafe HTML markup');

export const bulkImportRequestSchema = z.object({
  mode: z.enum(['syllabus', 'pyq']),
  format: z.enum(['csv', 'json']),
  rawData: z
    .string()
    .min(1, 'Import data is required')
    .max(MAX_IMPORT_BYTES, 'Payload exceeds 2 MB limit'),
  dryRun: z.boolean().default(true),
  conflictMode: z.enum(['skip', 'update_existing']).default('skip'),
  departmentCode: z.string().trim().max(32).optional(),
  defaultSemester: z.coerce.number().int().min(1).max(16).optional(),
  defaultCredits: z.coerce.number().min(0).max(20).optional(),
  curriculumVersionId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
});

const syllabusRowSchema = z.object({
  subjectCode: z.string().trim().min(2).max(40).transform((v) => v.toUpperCase()),
  subjectTitle: safeText(z.string().trim().min(2).max(200)),
  semesterNumber: z.coerce.number().int().min(1).max(16),
  credits: z.coerce.number().min(0).max(20).optional(),
  disciplineCode: z.string().trim().min(2).max(32).transform((v) => v.toUpperCase()),
  unitNumber: z.coerce.number().int().min(1).max(99),
  unitTitle: safeText(z.string().trim().min(2).max(200)),
  unitDescription: safeText(z.string().trim().max(1000)).optional(),
  chapterNumber: z.coerce.number().int().min(1).max(999).optional(),
  chapterTitle: safeText(z.string().trim().min(2).max(200)),
  topicTitle: safeText(z.string().trim().min(2).max(240)),
  topicSlug: z.string().trim().max(160).optional(),
  estimatedStudyMinutes: z.coerce.number().int().min(1).max(600).optional(),
  learningObjectives: z.union([z.array(safeText(z.string().trim().max(300))), safeText(z.string().max(1500))]).optional(),
  description: safeText(z.string().trim().max(1000)).optional(),
});

const pyqOptionSchema = z.object({
  text: safeText(z.string().trim().min(1).max(500)),
  isCorrect: z.boolean().default(false),
});

const pyqTopicWeightSchema = z.object({
  topicSlug: z.string().trim().min(1).max(160),
  weightageMarks: z.coerce.number().min(0).max(200).optional(),
  isPrimary: z.boolean().optional(),
  relevance: z.enum(MAPPING_RELEVANCE).optional(),
  mappingNote: safeText(z.string().trim().max(500)).optional(),
});

const pyqRowSchema = z.object({
  questionText: safeText(z.string().trim().min(5).max(5000)),
  subjectCode: z.string().trim().min(2).max(40).transform((v) => v.toUpperCase()),
  disciplineCode: z.string().trim().min(2).max(32).transform((v) => v.toUpperCase()).optional(),
  semesterNumber: z.coerce.number().int().min(1).max(16).optional(),
  topicSlugs: z.union([z.array(z.string().trim().max(160)), z.string().max(1000)]).optional(),
  topicSlug: z.string().trim().max(160).optional(),
  topicWeightages: z.string().max(1500).optional(),
  topicMappings: z.array(pyqTopicWeightSchema).max(30).optional(),
  year: z.coerce.number().int().min(1990).max(2100).optional(),
  session: z.string().trim().max(60).optional(),
  marks: z.coerce.number().min(0).max(200),
  questionType: z.enum(QUESTION_TYPES).default('short'),
  options: z.union([z.array(pyqOptionSchema), z.string().max(2000)]).optional(),
  explanation: safeText(z.string().trim().max(5000)).optional(),
  solution: safeText(z.string().trim().max(10000)).optional(),
  sourceLocator: safeText(z.string().trim().max(300)).optional(),
});

export function toSlug(value) {
  return (
    String(value || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 140) || 'item'
  );
}

export function parseCsv(raw) {
  const text = String(raw || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((c) => c !== '')) rows.push(row);

  if (inQuotes) {
    throw new AppError('Malformed CSV: unterminated quoted field', 400);
  }
  if (rows.length < 2) {
    throw new AppError('CSV must include a header row and at least one data row', 400);
  }

  const headers = rows[0].map((h) => h.trim());
  if (headers.some((h) => !h)) {
    throw new AppError('CSV header row contains an empty column name', 400);
  }

  return rows.slice(1).map((values) => {
    const obj = {};
    headers.forEach((header, idx) => {
      const val = values[idx];
      if (val !== undefined && val !== '') {
        obj[header] = val;
      }
    });
    return obj;
  });
}

function normalizeRowAliases(rawRow = {}, defaults = {}) {
  const row = { ...rawRow };
  if (row.courseCode && !row.subjectCode) row.subjectCode = row.courseCode;
  if (row.courseTitle && !row.subjectTitle) row.subjectTitle = row.courseTitle;
  if (row.subjectName && !row.subjectTitle) row.subjectTitle = row.subjectName;
  if (row.branch && !row.disciplineCode) row.disciplineCode = row.branch;
  if (row.departmentCode && !row.disciplineCode) row.disciplineCode = row.departmentCode;
  if (row.semester && !row.semesterNumber) row.semesterNumber = row.semester;
  if (row.moduleNumber && !row.unitNumber) row.unitNumber = row.moduleNumber;
  if (row.moduleTitle && !row.unitTitle) row.unitTitle = row.moduleTitle;
  if (row.moduleDescription && !row.unitDescription) row.unitDescription = row.moduleDescription;
  if (row.studyMinutes && !row.estimatedStudyMinutes) row.estimatedStudyMinutes = row.studyMinutes;
  if (row.question && !row.questionText) row.questionText = row.question;
  if (row.source && !row.sourceLocator) row.sourceLocator = row.source;
  if (row.type && !row.questionType) row.questionType = String(row.type).toLowerCase();

  if (!row.disciplineCode && defaults.departmentCode) row.disciplineCode = defaults.departmentCode;
  if (!row.semesterNumber && defaults.defaultSemester) row.semesterNumber = defaults.defaultSemester;
  if (row.credits === undefined && defaults.defaultCredits !== undefined) row.credits = defaults.defaultCredits;

  return row;
}

/**
 * Flatten hierarchical MAKAUT JSON syllabus objects:
 *   { disciplineCode, semesterNumber, subjects: [{ subjectCode, subjectTitle, credits, modules: [{ unitNumber, unitTitle, chapters: [{ chapterTitle, topics: [...] }] }] }] }
 * Also accepts direct array of subjects or a single subject object with `modules` or `units`.
 */
function flattenHierarchicalSyllabus(parsed, defaults = {}) {
  const rootDept = parsed?.disciplineCode || parsed?.departmentCode || parsed?.branch || defaults.departmentCode;
  const rootSem = parsed?.semesterNumber || parsed?.semester || defaults.defaultSemester;

  let subjects = null;
  if (Array.isArray(parsed?.subjects)) {
    subjects = parsed.subjects;
  } else if (Array.isArray(parsed) && parsed.some((item) => Array.isArray(item?.modules) || Array.isArray(item?.units))) {
    subjects = parsed;
  } else if (parsed && typeof parsed === 'object' && (Array.isArray(parsed.modules) || Array.isArray(parsed.units))) {
    subjects = [parsed];
  }

  if (!subjects) return null;

  const flatRows = [];
  for (const subj of subjects) {
    const modules = Array.isArray(subj.modules)
      ? subj.modules
      : Array.isArray(subj.units)
        ? subj.units
        : [];
    const baseSubj = {
      disciplineCode: subj.disciplineCode || subj.departmentCode || subj.branch || rootDept,
      subjectCode: subj.subjectCode || subj.courseCode || subj.code,
      subjectTitle: subj.subjectTitle || subj.courseTitle || subj.title || subj.name,
      semesterNumber: subj.semesterNumber || subj.semester || rootSem,
      credits: subj.credits ?? defaults.defaultCredits,
      description: subj.description,
    };

    if (modules.length === 0) {
      flatRows.push(baseSubj);
      continue;
    }

    modules.forEach((mod, mIdx) => {
      const unitNumber = mod.unitNumber ?? mod.moduleNumber ?? mIdx + 1;
      const unitTitle = mod.unitTitle || mod.moduleTitle || mod.title || `Module ${unitNumber}`;
      const unitDescription = mod.unitDescription || mod.moduleDescription || mod.description;
      const chapters = Array.isArray(mod.chapters) ? mod.chapters : [];

      if (chapters.length === 0 && Array.isArray(mod.topics) && mod.topics.length > 0) {
        mod.topics.forEach((t) => {
          const topicObj = typeof t === 'string' ? { topicTitle: t } : t || {};
          flatRows.push({
            ...baseSubj,
            unitNumber,
            unitTitle,
            unitDescription,
            chapterNumber: 1,
            chapterTitle: unitTitle,
            topicTitle: topicObj.topicTitle || topicObj.title || topicObj.name,
            topicSlug: topicObj.topicSlug || topicObj.slug,
            estimatedStudyMinutes: topicObj.estimatedStudyMinutes || topicObj.studyMinutes,
            learningObjectives: topicObj.learningObjectives,
          });
        });
        return;
      }

      chapters.forEach((ch, cIdx) => {
        const chapterNumber = ch.chapterNumber ?? cIdx + 1;
        const chapterTitle = ch.chapterTitle || ch.title || ch.name || `Chapter ${chapterNumber}`;
        const topics = Array.isArray(ch.topics) ? ch.topics : [];

        if (topics.length === 0) {
          flatRows.push({
            ...baseSubj,
            unitNumber,
            unitTitle,
            unitDescription,
            chapterNumber,
            chapterTitle,
            topicTitle: chapterTitle,
          });
          return;
        }

        topics.forEach((t) => {
          const topicObj = typeof t === 'string' ? { topicTitle: t } : t || {};
          flatRows.push({
            ...baseSubj,
            unitNumber,
            unitTitle,
            unitDescription,
            chapterNumber,
            chapterTitle,
            topicTitle: topicObj.topicTitle || topicObj.title || topicObj.name,
            topicSlug: topicObj.topicSlug || topicObj.slug,
            estimatedStudyMinutes: topicObj.estimatedStudyMinutes || topicObj.studyMinutes,
            learningObjectives: topicObj.learningObjectives,
          });
        });
      });
    });
  }

  return flatRows;
}

function parseRawRows(mode, format, rawData, defaults = {}) {
  if (format === 'csv') {
    return {
      rows: parseCsv(rawData).map((r) => normalizeRowAliases(r, defaults)),
      sourceLayout: 'flat_csv',
    };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawData);
  } catch {
    throw new AppError('Invalid JSON payload', 400);
  }

  if (mode === 'syllabus') {
    const flattened = flattenHierarchicalSyllabus(parsed, defaults);
    if (flattened) {
      if (flattened.length === 0) {
        throw new AppError('Hierarchical syllabus JSON contained no importable modules or topics', 400);
      }
      return {
        rows: flattened.map((r) => normalizeRowAliases(r, defaults)),
        sourceLayout: 'hierarchical_json',
      };
    }
  }

  const rows = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.rows)
      ? parsed.rows
      : Array.isArray(parsed?.items)
        ? parsed.items
        : Array.isArray(parsed?.questions)
          ? parsed.questions
          : null;
  if (!rows || rows.length === 0) {
    throw new AppError(
      mode === 'syllabus'
        ? 'JSON must be a non-empty array of row objects or a hierarchical { subjects: [{ modules: [...] }] } document'
        : 'JSON must be a non-empty array of question objects',
      400
    );
  }
  return {
    rows: rows.map((r) => normalizeRowAliases(r, defaults)),
    sourceLayout: 'flat_json',
  };
}

function normalizeList(value, separator = /[|,]/) {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return value.split(separator).map((v) => v.trim()).filter(Boolean);
  }
  return [];
}

function normalizeOptions(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return [];
  const trimmed = value.trim();
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return [];
    }
  }
  return trimmed
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((text) => ({ text, isCorrect: false }));
}

/**
 * Parse PYQ topic weightage directives from:
 *   - `topicMappings`: [{ topicSlug, weightageMarks, isPrimary, relevance, mappingNote }]
 *   - `topicWeightages`: "slug-a:5|slug-b:10"
 *   - `topicSlugs` / `topicSlug`
 */
function normalizeTopicMappings(data) {
  const bySlug = new Map();

  const add = (slugRaw, extra = {}) => {
    const slug = toSlug(slugRaw);
    if (!slug || slug === 'item') return;
    const prev = bySlug.get(slug) || { topicSlug: slug };
    bySlug.set(slug, {
      ...prev,
      ...Object.fromEntries(Object.entries(extra).filter(([, v]) => v !== undefined)),
    });
  };

  for (const slug of normalizeList(data.topicSlugs)) add(slug);
  if (data.topicSlug) {
    for (const slug of normalizeList(data.topicSlug)) add(slug);
  }
  if (data.topicWeightages) {
    for (const pair of normalizeList(data.topicWeightages, /[|;]/)) {
      const [slugPart, weightPart] = pair.split(':').map((s) => s.trim());
      if (!slugPart) continue;
      const weight = weightPart !== undefined && weightPart !== '' ? Number(weightPart) : undefined;
      add(slugPart, {
        weightageMarks: Number.isFinite(weight) && weight >= 0 && weight <= 200 ? weight : undefined,
      });
    }
  }
  if (Array.isArray(data.topicMappings)) {
    for (const entry of data.topicMappings) {
      add(entry.topicSlug, {
        weightageMarks: entry.weightageMarks,
        isPrimary: entry.isPrimary,
        relevance: entry.relevance,
        mappingNote: entry.mappingNote,
      });
    }
  }

  return Array.from(bySlug.values());
}

function yearNumberForSemester(semesterNumber) {
  return Math.max(1, Math.ceil(semesterNumber / 2));
}

function idStr(docOrId) {
  if (!docOrId) return null;
  return String(docOrId._id || docOrId);
}

function buildSyllabusPreviewTree(rows) {
  const subjectMap = new Map();
  for (const r of rows) {
    if (!subjectMap.has(r.subjectCode)) {
      subjectMap.set(r.subjectCode, {
        subjectCode: r.subjectCode,
        subjectTitle: r.subjectTitle,
        disciplineCode: r.disciplineCode,
        semesterNumber: r.semesterNumber,
        credits: r.credits ?? null,
        units: new Map(),
      });
    }
    const subj = subjectMap.get(r.subjectCode);
    const uKey = String(r.unitNumber);
    if (!subj.units.has(uKey)) {
      subj.units.set(uKey, {
        unitNumber: r.unitNumber,
        unitTitle: r.unitTitle,
        chapters: new Map(),
      });
    }
    const unit = subj.units.get(uKey);
    const cSlug = toSlug(r.chapterTitle);
    if (!unit.chapters.has(cSlug)) {
      unit.chapters.set(cSlug, {
        chapterTitle: r.chapterTitle,
        topics: [],
      });
    }
    unit.chapters.get(cSlug).topics.push({
      topicTitle: r.topicTitle,
      topicSlug: r.topicSlug,
      objectivesCount: r.learningObjectivesList.length,
    });
  }

  return Array.from(subjectMap.values()).slice(0, 15).map((s) => ({
    subjectCode: s.subjectCode,
    subjectTitle: s.subjectTitle,
    disciplineCode: s.disciplineCode,
    semesterNumber: s.semesterNumber,
    credits: s.credits,
    unitCount: s.units.size,
    units: Array.from(s.units.values())
      .sort((a, b) => a.unitNumber - b.unitNumber)
      .map((u) => ({
        unitNumber: u.unitNumber,
        unitTitle: u.unitTitle,
        chapters: Array.from(u.chapters.values()).map((c) => ({
          chapterTitle: c.chapterTitle,
          topics: c.topics.slice(0, 25),
          topicCount: c.topics.length,
        })),
      })),
  }));
}

export async function getBulkImportMeta(actor) {
  if (!actor || !['super_admin', 'operator'].includes(actor.role)) {
    throw new AppError('Only admins can view bulk import metadata', 403);
  }

  const institution = await Institution.findOne({ status: { $ne: 'archived' } }).lean();
  if (!institution) {
    return {
      institution: null,
      disciplines: [],
      subjects: [],
      curriculumVersions: [],
      recentImports: [],
      limits: { maxRows: MAX_IMPORT_ROWS, maxBytes: MAX_IMPORT_BYTES },
    };
  }

  const [disciplines, curriculumVersions, allSubjects] = await Promise.all([
    Discipline.find({ institutionId: institution._id }).sort({ code: 1 }).lean(),
    CurriculumVersion.find({ institutionId: institution._id }).sort({ version: 1 }).lean(),
    Subject.find({ institutionId: institution._id }).sort({ semesterNumber: 1, subjectCode: 1 }).lean(),
  ]);

  const scopedDisciplines =
    actor.role === 'operator'
      ? disciplines.filter((d) => idStr(d) === idStr(actor.departmentId))
      : disciplines;

  const scopedSubjects =
    actor.role === 'operator'
      ? allSubjects.filter((s) => idStr(s.disciplineId) === idStr(actor.departmentId))
      : allSubjects;

  const auditQuery = {
    action: 'bulk_import',
    ...(actor.role === 'operator' && actor.departmentId ? { departmentId: actor.departmentId } : {}),
  };

  let recentImports = [];
  try {
    recentImports = await AuditLog.find(auditQuery)
      .sort({ createdAt: -1 })
      .limit(10)
      .select('actorId targetType departmentId details newValue createdAt')
      .lean();
  } catch {
    recentImports = [];
  }

  return {
    institution: { _id: institution._id, name: institution.name, code: institution.code },
    disciplines: scopedDisciplines.map((d) => ({ _id: d._id, code: d.code, name: d.name })),
    curriculumVersions: curriculumVersions.map((c) => ({ _id: c._id, name: c.name, version: c.version })),
    subjects: scopedSubjects.slice(0, 100).map((s) => ({
      _id: s._id,
      subjectCode: s.subjectCode,
      title: s.title,
      semesterNumber: s.semesterNumber,
      disciplineId: s.disciplineId,
      status: s.status,
    })),
    recentImports: recentImports.map((entry) => ({
      _id: entry._id,
      targetType: entry.targetType,
      details: entry.details || entry.newValue || {},
      createdAt: entry.createdAt,
    })),
    limits: { maxRows: MAX_IMPORT_ROWS, maxBytes: MAX_IMPORT_BYTES },
  };
}

export async function runBulkImport(payload, actor, deps = {}) {
  const models = deps.models || {
    Institution,
    Programme,
    Discipline,
    CurriculumVersion,
    AcademicYear,
    Subject,
    SubjectOffering,
    Unit,
    Chapter,
    Topic,
    PYQ,
    PYQTopicMapping,
  };
  const writeAudit = deps.auditFn || auditLog;

  if (!actor || !['super_admin', 'operator'].includes(actor.role)) {
    throw new AppError('Only admins can run bulk imports', 403);
  }

  const parsedInput = bulkImportRequestSchema.safeParse(payload);
  if (!parsedInput.success) {
    throw new AppError(
      parsedInput.error.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; '),
      400
    );
  }

  const {
    mode,
    format,
    rawData,
    dryRun,
    conflictMode,
    departmentCode,
    defaultSemester,
    defaultCredits,
    curriculumVersionId,
  } = parsedInput.data;

  const { rows: rawRows, sourceLayout } = parseRawRows(mode, format, rawData, {
    departmentCode,
    defaultSemester,
    defaultCredits,
  });

  if (rawRows.length > MAX_IMPORT_ROWS) {
    throw new AppError(`Too many rows (${rawRows.length}). Maximum per import is ${MAX_IMPORT_ROWS}.`, 400);
  }

  const institution = await models.Institution.findOne({ status: { $ne: 'archived' } });
  if (!institution) {
    throw new AppError('No active institution configured. Seed academic structure first.', 400);
  }

  const disciplines = await models.Discipline.find({ institutionId: institution._id });
  const disciplineByCode = new Map(disciplines.map((d) => [String(d.code).toUpperCase(), d]));
  const disciplineById = new Map(disciplines.map((d) => [idStr(d), d]));

  let operatorDiscipline = null;
  if (actor.role === 'operator') {
    if (!actor.departmentId) {
      throw new AppError('Operator account is not assigned to a department', 403);
    }
    operatorDiscipline = disciplineById.get(idStr(actor.departmentId)) || null;
    if (!operatorDiscipline) {
      throw new AppError('Assigned department not found', 403);
    }
    if (departmentCode && departmentCode.toUpperCase() !== operatorDiscipline.code.toUpperCase()) {
      throw new AppError(
        `Insufficient permissions: ${operatorDiscipline.code} admin cannot import into ${departmentCode.toUpperCase()}`,
        403
      );
    }
  }

  const schema = mode === 'syllabus' ? syllabusRowSchema : pyqRowSchema;
  const errors = [];
  const validRows = [];
  const seenKeys = new Set();
  let duplicateCount = 0;

  for (let idx = 0; idx < rawRows.length; idx += 1) {
    const rowNumber = idx + 1;
    const rawRow = rawRows[idx];
    const check = schema.safeParse(rawRow);
    if (!check.success) {
      errors.push({
        row: rowNumber,
        message: check.error.issues.map((i) => `${i.path.join('.') || 'row'}: ${i.message}`).join('; '),
      });
      continue;
    }

    const data = check.data;
    const rowDeptCode = (data.disciplineCode || departmentCode || operatorDiscipline?.code || '').toUpperCase();

    if (actor.role === 'operator' && rowDeptCode && rowDeptCode !== operatorDiscipline.code.toUpperCase()) {
      throw new AppError(
        `Insufficient permissions on row ${rowNumber}: ${operatorDiscipline.code} admin cannot import ${rowDeptCode} content`,
        403
      );
    }

    if (mode === 'syllabus') {
      const discipline = disciplineByCode.get(rowDeptCode);
      if (!discipline) {
        errors.push({
          row: rowNumber,
          message: `Unknown disciplineCode "${rowDeptCode || 'missing'}"`,
        });
        continue;
      }
      const slug = data.topicSlug ? toSlug(data.topicSlug) : toSlug(data.topicTitle);
      const key = `${data.subjectCode}|${data.semesterNumber}|${data.unitNumber}|${toSlug(data.chapterTitle)}|${slug}`;
      if (seenKeys.has(key)) {
        duplicateCount += 1;
        continue;
      }
      seenKeys.add(key);
      validRows.push({
        row: rowNumber,
        ...data,
        disciplineCode: discipline.code,
        disciplineId: discipline._id,
        topicSlug: slug,
        learningObjectivesList: normalizeList(data.learningObjectives, /\|/),
      });
    } else {
      const yearKey = data.year || '';
      const sessionKey = (data.session || '').toLowerCase();
      const key = `${data.questionText.toLowerCase()}|${yearKey}|${sessionKey}`;
      if (seenKeys.has(key)) {
        duplicateCount += 1;
        continue;
      }
      seenKeys.add(key);
      const topicMappingsList = normalizeTopicMappings(data);
      validRows.push({
        row: rowNumber,
        ...data,
        disciplineCode: rowDeptCode || undefined,
        topicMappingsList,
        topicSlugsList: topicMappingsList.map((m) => m.topicSlug),
        normalizedOptions: normalizeOptions(data.options),
      });
    }
  }

  const existingSubjects = await models.Subject.find({ institutionId: institution._id });
  const subjectByCode = new Map(existingSubjects.map((s) => [String(s.subjectCode).toUpperCase(), s]));

  if (mode === 'pyq') {
    for (const row of validRows) {
      const subject = subjectByCode.get(row.subjectCode);
      if (!subject) {
        errors.push({ row: row.row, message: `Unknown subjectCode "${row.subjectCode}". Import syllabus first.` });
        row._invalid = true;
        continue;
      }
      if (
        actor.role === 'operator' &&
        subject.disciplineId &&
        idStr(subject.disciplineId) !== idStr(operatorDiscipline._id)
      ) {
        throw new AppError(
          `Insufficient permissions on row ${row.row}: subject ${row.subjectCode} belongs to another department`,
          403
        );
      }
      const existingPyq = await models.PYQ.findOne({
        questionText: row.questionText,
        ...(row.year ? { year: row.year } : {}),
        ...(row.session ? { session: row.session } : {}),
      });
      if (existingPyq) {
        row._duplicate = true;
        duplicateCount += 1;
      }
    }
  }

  const actionableRows = validRows.filter((r) => !r._invalid);
  const previewRows = actionableRows.slice(0, 60).map((r) =>
    mode === 'syllabus'
      ? {
          row: r.row,
          disciplineCode: r.disciplineCode,
          subjectCode: r.subjectCode,
          subjectTitle: r.subjectTitle,
          semesterNumber: r.semesterNumber,
          credits: r.credits ?? null,
          unit: `U${r.unitNumber}: ${r.unitTitle}`,
          chapter: r.chapterTitle,
          topic: r.topicTitle,
          topicSlug: r.topicSlug,
          status: 'draft',
        }
      : {
          row: r.row,
          subjectCode: r.subjectCode,
          questionType: r.questionType,
          marks: r.marks,
          year: r.year || null,
          session: r.session || null,
          topics: r.topicMappingsList.map((m) =>
            m.weightageMarks !== undefined ? `${m.topicSlug} (${m.weightageMarks}m)` : m.topicSlug
          ),
          duplicate: Boolean(r._duplicate),
          status: 'draft',
        }
  );

  const previewTree = mode === 'syllabus' ? buildSyllabusPreviewTree(actionableRows) : [];
  const uniqueSubjectsCount =
    mode === 'syllabus' ? new Set(actionableRows.map((r) => r.subjectCode)).size : 0;
  const uniqueUnitsCount =
    mode === 'syllabus'
      ? new Set(actionableRows.map((r) => `${r.subjectCode}|${r.unitNumber}`)).size
      : 0;

  if (dryRun) {
    return {
      mode,
      sourceLayout,
      conflictMode,
      dryRun: true,
      totalRows: rawRows.length,
      validCount: actionableRows.filter((r) => !r._duplicate).length,
      duplicateCount,
      errorCount: errors.length,
      summary: {
        subjects: uniqueSubjectsCount,
        units: uniqueUnitsCount,
        topics: mode === 'syllabus' ? actionableRows.length : 0,
      },
      previewRows,
      previewTree,
      errors,
    };
  }

  const created = {
    subjects: 0,
    offerings: 0,
    units: 0,
    chapters: 0,
    topics: 0,
    pyqs: 0,
    mappings: 0,
  };
  const updated = {
    subjects: 0,
    units: 0,
    chapters: 0,
    topics: 0,
  };
  let skippedDuplicates = duplicateCount;
  const importedSubjectsMap = new Map();

  const actorId = actor.id || actor._id || actor.userId;

  if (mode === 'syllabus') {
    const programme = await models.Programme.findOne({ institutionId: institution._id });
    const curriculum = curriculumVersionId
      ? (await models.CurriculumVersion.findOne({ _id: curriculumVersionId, institutionId: institution._id })) ||
        (await models.CurriculumVersion.findOne({ institutionId: institution._id }))
      : await models.CurriculumVersion.findOne({ institutionId: institution._id });
    const academicYears = models.AcademicYear
      ? await models.AcademicYear.find({ institutionId: institution._id })
      : [];
    const yearByNum = new Map(academicYears.map((y) => [Number(y.yearNumber), y]));

    for (const row of actionableRows) {
      let subject = subjectByCode.get(row.subjectCode);
      const academicYear = yearByNum.get(yearNumberForSemester(row.semesterNumber));

      if (!subject) {
        subject = await models.Subject.create({
          institutionId: institution._id,
          subjectCode: row.subjectCode,
          title: row.subjectTitle,
          slug: toSlug(`${row.subjectCode}-${row.subjectTitle}`),
          disciplineId: row.disciplineId,
          disciplineScopes: [row.disciplineCode],
          programmeId: programme?._id,
          academicYearId: academicYear?._id,
          semesterNumber: row.semesterNumber,
          curriculumVersionId: curriculum?._id,
          description: row.description,
          status: 'draft',
          createdBy: actorId,
        });
        subjectByCode.set(row.subjectCode, subject);
        created.subjects += 1;
      } else if (conflictMode === 'update_existing' && subject.status === 'draft' && typeof subject.save === 'function') {
        let changed = false;
        if (row.subjectTitle && subject.title !== row.subjectTitle) {
          subject.title = row.subjectTitle;
          changed = true;
        }
        if (row.description && subject.description !== row.description) {
          subject.description = row.description;
          changed = true;
        }
        if (changed) {
          subject.updatedBy = actorId;
          await subject.save();
          updated.subjects += 1;
        }
      }

      let offering = await models.SubjectOffering.findOne({
        subjectId: subject._id,
        curriculumVersionId: curriculum?._id,
        semesterNumber: row.semesterNumber,
      });
      if (!offering) {
        offering = await models.SubjectOffering.create({
          subjectId: subject._id,
          institutionId: institution._id,
          programmeId: programme?._id,
          disciplineId: row.disciplineId,
          curriculumVersionId: curriculum?._id,
          academicYearId: academicYear?._id,
          semesterNumber: row.semesterNumber,
          courseCode: row.subjectCode,
          ...(row.credits !== undefined ? { credits: row.credits } : {}),
          availabilityScope: 'university_wide',
          applicabilityStatus: 'pending',
          createdBy: actorId,
        });
        created.offerings += 1;
      } else if (
        conflictMode === 'update_existing' &&
        row.credits !== undefined &&
        offering.credits !== row.credits &&
        typeof offering.save === 'function'
      ) {
        offering.credits = row.credits;
        offering.updatedBy = actorId;
        await offering.save();
      }

      importedSubjectsMap.set(row.subjectCode, {
        _id: subject._id,
        subjectCode: subject.subjectCode,
        title: subject.title,
        semesterNumber: row.semesterNumber,
        offeringId: offering._id,
      });

      let unit = await models.Unit.findOne({
        subjectOfferingId: offering._id,
        unitNumber: row.unitNumber,
      });
      if (!unit) {
        unit = await models.Unit.create({
          subjectId: subject._id,
          subjectOfferingId: offering._id,
          unitNumber: row.unitNumber,
          title: row.unitTitle,
          slug: toSlug(`unit-${row.unitNumber}-${row.unitTitle}`),
          ...(row.unitDescription ? { description: row.unitDescription } : {}),
          displayOrder: Math.max(0, row.unitNumber - 1),
          status: 'draft',
          createdBy: actorId,
        });
        created.units += 1;
      } else if (conflictMode === 'update_existing' && unit.status === 'draft' && typeof unit.save === 'function') {
        let changed = false;
        if (row.unitTitle && unit.title !== row.unitTitle) {
          unit.title = row.unitTitle;
          changed = true;
        }
        if (row.unitDescription && unit.description !== row.unitDescription) {
          unit.description = row.unitDescription;
          changed = true;
        }
        if (changed) {
          unit.updatedBy = actorId;
          await unit.save();
          updated.units += 1;
        }
      }

      const chapterSlug = toSlug(row.chapterTitle);
      let chapter = await models.Chapter.findOne({
        unitId: unit._id,
        slug: chapterSlug,
      });
      if (!chapter) {
        chapter = await models.Chapter.create({
          subjectId: subject._id,
          unitId: unit._id,
          title: row.chapterTitle,
          slug: chapterSlug,
          displayOrder: Math.max(0, (row.chapterNumber || 1) - 1),
          status: 'draft',
          createdBy: actorId,
        });
        created.chapters += 1;
      }

      const existingTopic = await models.Topic.findOne({
        chapterId: chapter._id,
        slug: row.topicSlug,
      });
      if (existingTopic) {
        if (
          conflictMode === 'update_existing' &&
          existingTopic.status === 'draft' &&
          typeof existingTopic.save === 'function'
        ) {
          let changed = false;
          if (row.topicTitle && existingTopic.title !== row.topicTitle) {
            existingTopic.title = row.topicTitle;
            changed = true;
          }
          if (row.learningObjectivesList.length > 0) {
            existingTopic.learningObjectives = row.learningObjectivesList;
            changed = true;
          }
          if (row.estimatedStudyMinutes !== undefined) {
            existingTopic.estimatedStudyMinutes = row.estimatedStudyMinutes;
            changed = true;
          }
          if (changed) {
            existingTopic.updatedBy = actorId;
            await existingTopic.save();
            updated.topics += 1;
          } else {
            skippedDuplicates += 1;
          }
        } else {
          skippedDuplicates += 1;
        }
      } else {
        await models.Topic.create({
          subjectId: subject._id,
          subjectOfferingId: offering._id,
          unitId: unit._id,
          chapterId: chapter._id,
          title: row.topicTitle,
          slug: row.topicSlug,
          displayOrder: 0,
          learningObjectives: row.learningObjectivesList,
          ...(row.estimatedStudyMinutes !== undefined
            ? { estimatedStudyMinutes: row.estimatedStudyMinutes }
            : {}),
          status: 'draft',
          createdBy: actorId,
        });
        created.topics += 1;
      }
    }
  } else {
    for (const row of actionableRows) {
      const subject = subjectByCode.get(row.subjectCode);
      let pyqDoc = await models.PYQ.findOne({
        questionText: row.questionText,
        ...(row.year ? { year: row.year } : {}),
        ...(row.session ? { session: row.session } : {}),
      });

      const matchedTopics = [];
      if (row.topicSlugsList.length > 0) {
        const topics = await models.Topic.find({
          subjectId: subject._id,
          slug: { $in: row.topicSlugsList },
        });
        const weightBySlug = new Map(row.topicMappingsList.map((m) => [m.topicSlug, m]));
        for (const t of topics) {
          matchedTopics.push({
            topic: t,
            meta: weightBySlug.get(t.slug) || {},
          });
        }
      }

      if (!pyqDoc) {
        pyqDoc = await models.PYQ.create({
          subjectId: subject._id,
          universityId: institution._id,
          departmentId: subject.disciplineId,
          curriculumVersionId: subject.curriculumVersionId,
          semesterNumber: row.semesterNumber || subject.semesterNumber,
          questionType: row.questionType,
          questionText: row.questionText,
          options: row.normalizedOptions,
          marks: row.marks,
          year: row.year,
          session: row.session,
          sourceLocator: row.sourceLocator,
          explanation: row.explanation,
          solution: row.solution,
          verificationState: 'pending',
          status: 'draft',
          topicMappings: matchedTopics.map((m) => m.topic._id),
          createdBy: actorId,
        });
        created.pyqs += 1;
      }

      for (const { topic, meta } of matchedTopics) {
        const exists = await models.PYQTopicMapping.findOne({
          pyqId: pyqDoc._id,
          topicId: topic._id,
        });
        if (!exists) {
          await models.PYQTopicMapping.create({
            pyqId: pyqDoc._id,
            topicId: topic._id,
            subjectId: subject._id,
            unitId: topic.unitId || undefined,
            chapterId: topic.chapterId || undefined,
            weightageMarks: meta.weightageMarks ?? null,
            isPrimary: Boolean(meta.isPrimary),
            relevance: meta.relevance || 'core',
            ...(meta.mappingNote ? { mappingNote: meta.mappingNote } : {}),
            status: 'pending',
            mappedBy: actorId,
            mappedAt: new Date(),
            createdBy: actorId,
          });
          created.mappings += 1;
        }
      }
    }
  }

  try {
    await writeAudit({
      actorId,
      action: 'bulk_import',
      targetType: mode === 'syllabus' ? 'SyllabusImport' : 'PyqImport',
      departmentId: operatorDiscipline?._id || undefined,
      details: {
        mode,
        format,
        sourceLayout,
        conflictMode,
        totalRows: rawRows.length,
        created,
        updated,
        duplicateCount: skippedDuplicates,
        errorCount: errors.length,
      },
    });
  } catch {
    // Non-fatal audit fallback for isolated test runs
  }

  return {
    mode,
    sourceLayout,
    conflictMode,
    dryRun: false,
    totalRows: rawRows.length,
    created,
    updated,
    duplicateCount: skippedDuplicates,
    errorCount: errors.length,
    importedSubjects: Array.from(importedSubjectsMap.values()),
    previewRows,
    previewTree,
    errors,
  };
}

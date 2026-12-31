import { z } from 'zod';

const mongoId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ObjectId');

const statusAcademic = z.enum(['draft', 'in_review', 'published', 'archived']);
const scopeEnum = z.enum(['university_wide', 'selected_colleges']);
const availabilityScopeEnum = z.enum([
  'university_wide',
  'selected_colleges',
  'programme_branch_batch',
]);
const applicabilityStatusEnum = z.enum(['verified', 'pending', 'retired']);
const disciplineScopes = z.array(z.string().trim().min(1).max(32).toUpperCase());

const baseFields = {
  createdBy: mongoId.optional(),
  updatedBy: mongoId.optional(),
};

export const institutionCreateSchema = z.object({
  name: z.string().trim().min(1, 'Institution name is required'),
  code: z.string().trim().min(1, 'Institution code is required').toUpperCase(),
  slug: z.string().trim().min(1, 'Institution slug is required').toLowerCase(),
  status: statusAcademic.default('draft'),
  ...baseFields,
});

export const collegeCreateSchema = z.object({
  institutionId: mongoId,
  name: z.string().trim().min(1, 'College name is required'),
  code: z.string().trim().min(1, 'College code is required').toUpperCase(),
  slug: z.string().trim().min(1, 'College slug is required').toLowerCase(),
  status: statusAcademic.default('draft'),
  ...baseFields,
});

export const programmeCreateSchema = z.object({
  institutionId: mongoId,
  name: z.string().trim().min(1, 'Programme name is required'),
  code: z.string().trim().min(1, 'Programme code is required').toUpperCase(),
  slug: z.string().trim().min(1, 'Programme slug is required').toLowerCase(),
  status: statusAcademic.default('draft'),
  ...baseFields,
});

export const disciplineCreateSchema = z.object({
  institutionId: mongoId,
  name: z.string().trim().min(1, 'Discipline name is required'),
  code: z.string().trim().min(1, 'Discipline code is required').toUpperCase(),
  slug: z.string().trim().min(1, 'Discipline slug is required').toLowerCase(),
  scope: scopeEnum,
  description: z.string().trim().optional().nullable(),
  status: statusAcademic.default('draft'),
  ...baseFields,
});

export const academicYearCreateSchema = z.object({
  institutionId: mongoId,
  programmeId: mongoId.optional().nullable(),
  label: z.string().trim().min(1, 'Academic year label is required'),
  yearNumber: z.number().int().min(1).max(10),
  semesterNumbers: z.array(z.number().int().min(1).max(16)).default([]),
  displayOrder: z.number().int().min(0).default(0),
  status: statusAcademic.default('draft'),
  ...baseFields,
});

export const semesterCreateSchema = z.object({
  institutionId: mongoId,
  programmeId: mongoId.optional().nullable(),
  academicYearId: mongoId.optional().nullable(),
  semesterNumber: z.number().int().min(1).max(16),
  label: z.string().trim().min(1, 'Semester label is required'),
  status: statusAcademic.default('draft'),
  ...baseFields,
});

export const academicBatchCreateSchema = z.object({
  institutionId: mongoId,
  name: z.string().trim().min(1, 'Academic batch name is required'),
  year: z.number().int().min(1900).max(2100),
  status: statusAcademic.default('draft'),
  ...baseFields,
});

export const curriculumVersionCreateSchema = z.object({
  institutionId: mongoId,
  name: z.string().trim().min(1, 'Curriculum version name is required'),
  version: z.string().trim().min(1, 'Curriculum version is required'),
  effectiveFrom: z.string().datetime().optional().nullable(),
  effectiveTo: z.string().datetime().optional().nullable(),
  status: statusAcademic.default('draft'),
  ...baseFields,
});

export const subjectCreateSchema = z.object({
  institutionId: mongoId,
  subjectCode: z
    .string()
    .trim()
    .min(1, 'Subject code is required')
    .toUpperCase(),
  title: z.string().trim().min(1, 'Subject title is required'),
  slug: z.string().trim().min(1, 'Subject slug is required').toLowerCase(),
  disciplineScopes: disciplineScopes.default(['COMMON']),
  programmeId: mongoId.optional().nullable(),
  disciplineId: mongoId.optional().nullable(),
  academicYearId: mongoId.optional().nullable(),
  semesterNumber: z.number().int().min(1).max(16).optional().nullable(),
  curriculumVersionId: mongoId.optional().nullable(),
  assignedAdminId: mongoId.optional().nullable(),
  description: z.string().trim().optional().nullable(),
  status: statusAcademic.default('draft'),
  ...baseFields,
});

export const subjectOfferingCreateSchema = z.object({
  subjectId: mongoId,
  institutionId: mongoId,
  programmeId: mongoId.optional().nullable(),
  disciplineId: mongoId.optional().nullable(),
  collegeIds: z.array(mongoId).default([]),
  academicBatchIds: z.array(mongoId).default([]),
  curriculumVersionId: mongoId.optional().nullable(),
  academicYearId: mongoId.optional().nullable(),
  semesterNumber: z.number().int().min(1).max(16).optional(),
  courseCode: z.string().trim().optional().nullable(),
  credits: z.number().int().min(0).optional(),
  availabilityScope: availabilityScopeEnum,
  applicabilityStatus: applicabilityStatusEnum,
  sourceDocumentId: z.string().trim().optional().nullable(),
  verifiedBy: mongoId.optional().nullable(),
  verifiedAt: z.string().datetime().optional().nullable(),
  ...baseFields,
});

export const unitCreateSchema = z.object({
  subjectId: mongoId,
  subjectOfferingId: mongoId,
  unitNumber: z.number().int().min(1).max(999),
  title: z.string().trim().min(1, 'Unit title is required'),
  slug: z.string().trim().min(1, 'Unit slug is required').toLowerCase(),
  description: z.string().trim().optional().nullable(),
  displayOrder: z.number().int().min(0).default(0),
  status: statusAcademic.default('draft'),
  ...baseFields,
});

export const chapterCreateSchema = z.object({
  subjectId: mongoId,
  unitId: mongoId,
  title: z.string().trim().min(1, 'Chapter title is required'),
  slug: z.string().trim().min(1, 'Chapter slug is required').toLowerCase(),
  displayOrder: z.number().int().min(0).default(0),
  status: statusAcademic.default('draft'),
  ...baseFields,
});

export const topicCreateSchema = z.object({
  subjectId: mongoId,
  subjectOfferingId: mongoId.optional().nullable(),
  unitId: mongoId.optional().nullable(),
  chapterId: mongoId,
  title: z.string().trim().min(1, 'Topic title is required'),
  slug: z.string().trim().min(1, 'Topic slug is required').toLowerCase(),
  displayOrder: z.number().int().min(0).default(0),
  learningObjectives: z.array(z.string().trim()).default([]),
  prerequisiteTopicIds: z.array(mongoId).default([]),
  estimatedStudyMinutes: z.number().int().min(0).optional(),
  status: statusAcademic.default('draft'),
  currentContentVersion: z.string().trim().optional().nullable(),
  ...baseFields,
});

// Theory content block types
const blockTypeEnum = z.enum([
  'objectives',
  'concept',
  'definition',
  'formula',
  'derivation',
  'workedExample',
  'figure',
  'mistake',
  'examRelevance',
  'revision',
  'heading',
  'paragraph',
  'richText',
  'table',
  'code',
  'quickRecall',
  'relatedTopic',
  'pyqRef',
]);

// Block content schema with XSS protection
const blockSchema = z.object({
  type: blockTypeEnum,
  content: z.string().trim().min(1, 'Block content is required').refine(
    (val) => !containsUnsafeHtml(val),
    'Content contains unsafe HTML (scripts, event handlers, iframe, object, embed are not allowed)'
  ),
  order: z.number().int().min(0, 'Order must be non-negative'),
});

export const theoryContentCreateSchema = z.object({
  topicId: mongoId,
  blocks: z.array(blockSchema).min(1, 'At least one block is required'),
  changeSummary: z.string().trim().optional().nullable(),
  ...baseFields,
});

export const theoryContentPublishSchema = z.object({
  version: z.number().int().min(1, 'Version is required'),
  changeSummary: z.string().trim().min(1, 'Change summary is required for publishing'),
  ...baseFields,
});

export const theoryContentVersionSchema = z.object({
  changeSummary: z.string().trim().optional().nullable(),
  ...baseFields,
});

export const theoryContentAutosaveSchema = z.object({
  blocks: z.array(blockSchema).min(1, 'At least one block is required'),
  changeSummary: z.string().trim().optional().nullable(),
  expectedVersion: z.number().int().min(0, 'Expected version must be non-negative').optional(),
  ...baseFields,
});

export const theoryContentReviewActionSchema = z.object({
  comment: z.string().trim().optional().nullable(),
  ...baseFields,
});

// PYQ part and option schemas
const pyqPartSchema = z.object({
  text: z.string().trim().min(1, 'Part text is required'),
  marks: z.number().int().min(0, 'Part marks must be non-negative'),
});

const pyqOptionSchema = z.object({
  text: z.string().trim().min(1, 'Option text is required'),
  isCorrect: z.boolean().default(false),
});

export const pyqCreateSchema = z.object({
  subjectId: mongoId.optional().nullable(),
  universityId: mongoId.optional().nullable(),
  departmentId: mongoId.optional().nullable(),
  curriculumVersionId: mongoId.optional().nullable(),
  semesterNumber: z.number().int().min(1).max(16).optional().nullable(),
  unitId: mongoId.optional().nullable(),
  chapterId: mongoId.optional().nullable(),
  questionType: z.enum(['mcq', 'short', 'long', 'numerical', 'derivation', 'programming']).optional().default('short'),
  questionText: z.string().trim().min(1, 'Question text is required'),
  parts: z.array(pyqPartSchema).optional().default([]),
  options: z.array(pyqOptionSchema).optional().default([]),
  marks: z.number().int().min(0, 'Marks must be non-negative'),
  year: z.number().int().min(1900).max(2100).optional().nullable(),
  session: z.string().trim().optional().nullable(),
  sourceLocator: z.string().trim().optional().nullable(),
  figureRefs: z.array(z.string().trim()).default([]),
  solution: z.string().trim().optional().nullable(),
  explanation: z.string().trim().optional().nullable(),
  verificationState: z.enum(['verified', 'pending', 'retired']).default('pending'),
  status: statusAcademic.default('draft'),
  ...baseFields,
}).refine(
  (data) => {
    if (data.verificationState === 'verified' && (!data.year || !data.session)) {
      return false;
    }
    return true;
  },
  {
    message: 'Year and session are required when verification state is verified',
    path: ['year'],
  }
)
.refine((data) => !containsUnsafeHtml(data.questionText), {
  message: 'Question text contains unsafe HTML',
  path: ['questionText'],
})
.refine((data) => (data.parts || []).every((p) => !containsUnsafeHtml(p.text)), {
  message: 'Part text contains unsafe HTML',
  path: ['parts'],
})
.refine((data) => (data.options || []).every((o) => !containsUnsafeHtml(o.text)), {
  message: 'Option text contains unsafe HTML',
  path: ['options'],
})
.refine((data) => !data.solution || !containsUnsafeHtml(data.solution), {
  message: 'Solution contains unsafe HTML',
  path: ['solution'],
});

export const pyqUpdateSchema = z.object({
  subjectId: mongoId.optional().nullable(),
  universityId: mongoId.optional().nullable(),
  departmentId: mongoId.optional().nullable(),
  curriculumVersionId: mongoId.optional().nullable(),
  semesterNumber: z.number().int().min(1).max(16).optional().nullable(),
  unitId: mongoId.optional().nullable(),
  chapterId: mongoId.optional().nullable(),
  questionType: z.enum(['mcq', 'short', 'long', 'numerical', 'derivation', 'programming']).optional(),
  questionText: z.string().trim().min(1).optional(),
  parts: z.array(pyqPartSchema).optional(),
  options: z.array(pyqOptionSchema).optional(),
  marks: z.number().int().min(0).optional(),
  year: z.number().int().min(1900).max(2100).optional().nullable(),
  session: z.string().trim().optional().nullable(),
  sourceLocator: z.string().trim().optional().nullable(),
  figureRefs: z.array(z.string().trim()).optional(),
  solution: z.string().trim().optional().nullable(),
  explanation: z.string().trim().optional().nullable(),
  verificationState: z.enum(['verified', 'pending', 'retired']).optional(),
  status: statusAcademic.optional(),
  ...baseFields,
}).refine(
  (data) => {
    const vs = data.verificationState;
    const year = data.year;
    const session = data.session;
    if (vs === 'verified' && (!year || !session)) {
      return false;
    }
    return true;
  },
  {
    message: 'Year and session are required when verification state is verified',
    path: ['year'],
  }
)
.refine((data) => !data.questionText || !containsUnsafeHtml(data.questionText), {
  message: 'Question text contains unsafe HTML',
  path: ['questionText'],
})
.refine((data) => (data.parts || []).every((p) => !containsUnsafeHtml(p.text)), {
  message: 'Part text contains unsafe HTML',
  path: ['parts'],
})
.refine((data) => (data.options || []).every((o) => !containsUnsafeHtml(o.text)), {
  message: 'Option text contains unsafe HTML',
  path: ['options'],
})
.refine((data) => !data.solution || !containsUnsafeHtml(data.solution), {
  message: 'Solution contains unsafe HTML',
  path: ['solution'],
});

export const pyqMappingSchema = z.object({
  topicId: mongoId,
});

const mappingRelevanceEnum = z.enum(['core', 'supporting', 'revision']);

export const pyqMapTopicBodySchema = z.object({
  weightageMarks: z.number().min(0).max(200).optional().nullable(),
  isPrimary: z.boolean().optional().default(false),
  relevance: mappingRelevanceEnum.optional().default('core'),
  mappingNote: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .refine((v) => !v || !containsUnsafeHtml(v), 'Mapping note contains unsafe HTML'),
});

export const pyqBulkLinkSchema = z.object({
  mappings: z
    .array(
      z.object({
        topicId: mongoId,
        weightageMarks: z.number().min(0).max(200).optional().nullable(),
        isPrimary: z.boolean().optional().default(false),
        relevance: mappingRelevanceEnum.optional().default('core'),
        mappingNote: z
          .string()
          .trim()
          .max(500)
          .optional()
          .nullable()
          .refine((v) => !v || !containsUnsafeHtml(v), 'Mapping note contains unsafe HTML'),
      })
    )
    .max(50, 'Cannot link more than 50 topics to a single PYQ'),
});

export const pyqTopicMappingCreateSchema = z.object({
  pyqId: mongoId,
  topicId: mongoId,
  weightageMarks: z.number().min(0).max(200).optional().nullable(),
  isPrimary: z.boolean().optional().default(false),
  relevance: mappingRelevanceEnum.optional().default('core'),
  mappingNote: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .refine((v) => !v || !containsUnsafeHtml(v), 'Mapping note contains unsafe HTML'),
  status: z.enum(['pending', 'verified', 'archived']).default('pending'),
  reviewComment: z.string().trim().optional().nullable(),
  ...baseFields,
});

export const pyqTopicMappingUpdateSchema = z.object({
  weightageMarks: z.number().min(0).max(200).optional().nullable(),
  isPrimary: z.boolean().optional(),
  relevance: mappingRelevanceEnum.optional(),
  mappingNote: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .refine((v) => !v || !containsUnsafeHtml(v), 'Mapping note contains unsafe HTML'),
  status: z.enum(['pending', 'verified', 'archived']).optional(),
  reviewComment: z.string().trim().optional().nullable(),
  ...baseFields,
});

export const objectIdParamSchema = z.object({
  id: mongoId,
});

export const fileUploadInitiateSchema = z.object({
  originalName: z.string().trim().min(1, 'Original filename is required'),
  mimeType: z.string().trim().min(1, 'MIME type is required'),
  fileSize: z.number().int().min(0, 'File size must be non-negative').max(Number(process.env.MAX_FILE_SIZE_MB || 10) * 1024 * 1024, 'File size exceeds maximum allowed'),
  topicId: mongoId.optional(),
  chapterId: mongoId.optional(),
  subjectId: mongoId.optional(),
  ...baseFields,
});

export const fileUploadCompleteSchema = z.object({
  checksum: z.string().trim().min(1, 'Checksum is required'),
  ...baseFields,
});

export const listQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .optional()
    .default('20'),
  status: statusAcademic.optional(),
  institutionId: mongoId.optional(),
  subjectId: mongoId.optional(),
  pyqId: mongoId.optional(),
  topicId: mongoId.optional(),
  includeMappings: z.enum(['true', 'false']).optional(),
});

const slug = z.string().trim().min(1, 'Slug is required');

export const studentCatalogQuerySchema = z.object({
  subjectOfferingId: mongoId,
});

export const resolveCataloguePathQuerySchema = z.object({
  subjectOfferingId: mongoId,
  unitSlug: slug.optional(),
  chapterSlug: slug.optional(),
  topicSlug: slug.optional(),
});

const progressTopicEntrySchema = z.object({
  topicId: mongoId,
  status: z.enum([
    'not_started',
    'in_progress',
    'completed',
    'learned',
    'practiced',
    'mastered',
    'needs_revision',
  ]).default('not_started'),
  pyqAttempts: z.number().int().min(0).optional(),
  correctCount: z.number().int().min(0).optional(),
  incorrectCount: z.number().int().min(0).optional(),
});

const progressLocationSchema = z.object({
  unitId: mongoId.optional(),
  chapterId: mongoId.optional(),
  topicId: mongoId.optional(),
  unitSlug: z.string().trim().optional(),
  chapterSlug: z.string().trim().optional(),
  topicSlug: z.string().trim().optional(),
});

export const progressBodySchema = z.object({
  lastLocation: progressLocationSchema.optional(),
  topics: z.array(progressTopicEntrySchema).optional(),
});

export const progressQuerySchema = z.object({
  subjectOfferingId: mongoId,
});

export const bookmarkCreateSchema = z.object({
  entityType: z.enum(['topic', 'pyq']),
  entityId: mongoId,
  subjectOfferingId: mongoId.optional().nullable(),
  ...baseFields,
});

export const bookmarkQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .optional()
    .default('20'),
  entityType: z.enum(['topic', 'pyq']).optional(),
});

export const contentReportCreateSchema = z.object({
  entityType: z.enum(['topic', 'pyq', 'chapter']),
  entityId: mongoId,
  reason: z.enum(['error', 'inappropriate', 'inaccurate', 'other']),
  description: z.string().trim().min(1, 'Description is required').max(1000),
  ...baseFields,
});

export const contentReportQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .optional()
    .default('20'),
  status: z.enum(['pending', 'reviewed', 'dismissed']).optional(),
  entityType: z.enum(['topic', 'pyq', 'chapter']).optional(),
  entityId: mongoId.optional(),
});

export const contentReportReviewSchema = z.object({
  status: z.enum(['reviewed', 'dismissed']),
  reviewComment: z.string().trim().optional().nullable(),
  ...baseFields,
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1, 'Search query is required').max(200),
  contentType: z.enum(['topic', 'pyq', 'all']).default('all'),
  subjectOfferingId: mongoId.optional().nullable(),
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .optional()
    .default('20'),
});

/**
 * Strip unsafe HTML from content: scripts, event handlers, iframe/object/embed tags.
 * Allows math notation in $...$ or \[...\] format (rendered client-side with KaTeX).
 */
function containsUnsafeHtml(html) {
  if (!html || typeof html !== 'string') return false;

  if (/<script\b[^>]*>[\s\S]*?<\/script>/gi.test(html) || /<script\b/gi.test(html)) return true;
  if (/<style\b[^>]*>[\s\S]*?<\/style>/gi.test(html) || /<style\b/gi.test(html)) return true;
  if (/<\s*(iframe|object|embed|applet|video|audio|source|track|svg|math|link|meta|base)\b/gi.test(html)) {
    return true;
  }
  if (/(javascript|vbscript)\s*:/gi.test(html) || /data\s*:\s*text\/html/gi.test(html)) {
    return true;
  }
  if (/<[^>]*\bon[a-zA-Z]+\s*=/gi.test(html)) {
    return true;
  }

  return false;
}

export function validate(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    const err = new Error('Validation failed');
    err.statusCode = 400;
    err.details = details;
    throw err;
  }
  return result.data;
}

import mongoose from 'mongoose';
import { baseSchemaFields, statusField } from '../../shared/modelConventions.js';

const commonFields = baseSchemaFields();

const institutionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    status: statusField('academic'),
    ...commonFields,
  },
  { timestamps: false }
);

institutionSchema.index({ code: 1 }, { unique: true });
institutionSchema.index({ slug: 1 }, { unique: true });

const collegeSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    status: statusField('academic'),
    ...commonFields,
  },
  { timestamps: false }
);

collegeSchema.index({ institutionId: 1, code: 1 }, { unique: true });
collegeSchema.index({ institutionId: 1, slug: 1 }, { unique: true });

const programmeSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    status: statusField('academic'),
    ...commonFields,
  },
  { timestamps: false }
);

programmeSchema.index({ institutionId: 1, code: 1 }, { unique: true });
programmeSchema.index({ institutionId: 1, slug: 1 }, { unique: true });

const disciplineSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    scope: {
      type: String,
      enum: ['university_wide', 'selected_colleges'],
      required: true,
    },
    description: { type: String, trim: true },
    status: statusField('academic'),
    ...commonFields,
  },
  { timestamps: false }
);

disciplineSchema.index({ institutionId: 1, code: 1 }, { unique: true });
disciplineSchema.index({ institutionId: 1, slug: 1 }, { unique: true });

const academicBatchSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    year: { type: Number, required: true, min: 1900, max: 2100 },
    status: statusField('academic'),
    ...commonFields,
  },
  { timestamps: false }
);

academicBatchSchema.index({ institutionId: 1, name: 1 }, { unique: true });

const curriculumVersionSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    version: { type: String, required: true, trim: true },
    effectiveFrom: { type: Date },
    effectiveTo: { type: Date },
    status: statusField('academic'),
    ...commonFields,
  },
  { timestamps: false }
);

curriculumVersionSchema.index({ institutionId: 1, version: 1 }, { unique: true });

import { AcademicYear, Semester } from './hierarchyModels.js';
export { AcademicYear, Semester };

const subjectSchema = new mongoose.Schema(
  {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    subjectCode: { type: String, required: true, trim: true, uppercase: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    disciplineScopes: {
      type: [String],
      default: ['COMMON'],
    },
    programmeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Programme',
    },
    disciplineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discipline',
    },
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
    },
    semesterNumber: { type: Number, min: 1, max: 16 },
    curriculumVersionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CurriculumVersion',
    },
    assignedAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    description: { type: String, trim: true },
    status: statusField('academic'),
    ...commonFields,
  },
  { timestamps: false }
);

subjectSchema.index({ institutionId: 1, subjectCode: 1 }, { unique: true });
subjectSchema.index({ institutionId: 1, slug: 1 }, { unique: true });
subjectSchema.index({ subjectCode: 1, status: 1 });

const subjectOfferingSchema = new mongoose.Schema(
  {
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      required: true,
    },
    programmeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Programme',
    },
    disciplineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discipline',
    },
    collegeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'College' }],
    academicBatchIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'AcademicBatch' }],
    curriculumVersionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CurriculumVersion',
    },
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
    },
    semesterNumber: { type: Number, min: 1, max: 16 },
    courseCode: { type: String, trim: true },
    credits: { type: Number, min: 0 },
    availabilityScope: {
      type: String,
      enum: ['university_wide', 'selected_colleges', 'programme_branch_batch'],
      required: true,
    },
    applicabilityStatus: {
      type: String,
      enum: ['verified', 'pending', 'retired'],
      required: true,
    },
    sourceDocumentId: { type: String, trim: true },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
    ...commonFields,
  },
  { timestamps: false }
);

subjectOfferingSchema.index(
  { subjectId: 1, curriculumVersionId: 1, semesterNumber: 1 },
  { unique: true }
);
subjectOfferingSchema.index({ institutionId: 1, applicabilityStatus: 1 });
subjectOfferingSchema.index({ subjectId: 1, applicabilityStatus: 1 });

const unitSchema = new mongoose.Schema(
  {
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    subjectOfferingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubjectOffering',
      required: true,
    },
    unitNumber: { type: Number, required: true, min: 1, max: 999 },
    title: { type: String, required: true, trim: true },
    slug: { type: String, trim: true, lowercase: true },
    description: { type: String, trim: true },
    displayOrder: { type: Number, required: true, min: 0 },
    status: statusField('academic'),
    ...commonFields,
  },
  { timestamps: false }
);

unitSchema.index({ subjectOfferingId: 1, unitNumber: 1 }, { unique: true });
unitSchema.index({ subjectOfferingId: 1, slug: 1 }, { unique: true, sparse: true });
unitSchema.index({ subjectOfferingId: 1, displayOrder: 1 });
unitSchema.index({ subjectId: 1, status: 1 });

const chapterSchema = new mongoose.Schema(
  {
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    unitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Unit',
      required: true,
    },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    displayOrder: { type: Number, required: true, min: 0 },
    status: statusField('academic'),
    ...commonFields,
  },
  { timestamps: false }
);

chapterSchema.index({ unitId: 1, displayOrder: 1 });
chapterSchema.index({ unitId: 1, slug: 1 }, { unique: true });
chapterSchema.index({ subjectId: 1, status: 1 });

const topicSchema = new mongoose.Schema(
  {
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    subjectOfferingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubjectOffering',
    },
    unitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Unit',
    },
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
      required: true,
    },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    displayOrder: { type: Number, required: true, min: 0 },
    learningObjectives: [{ type: String, trim: true }],
    prerequisiteTopicIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Topic' }],
    estimatedStudyMinutes: { type: Number, min: 0 },
    status: statusField('academic'),
    currentContentVersion: { type: String, trim: true },
    publishedAt: { type: Date },
    ...commonFields,
  },
  { timestamps: false }
);

topicSchema.index({ chapterId: 1, slug: 1 }, { unique: true });
topicSchema.index({ subjectOfferingId: 1, status: 1, unitId: 1 });
topicSchema.index({ subjectId: 1, status: 1 });
topicSchema.index({ chapterId: 1, status: 1 });

const theoryContentBlockSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: [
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
      ],
    },
    content: { type: String, required: true },
    order: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const theoryContentSchema = new mongoose.Schema(
  {
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: true,
    },
    version: { type: Number, required: true, min: 1 },
    parentVersionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TheoryContent',
    },
    blocks: [theoryContentBlockSchema],
    status: statusField('content'),
    publishedAt: { type: Date },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    changeSummary: { type: String, trim: true },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: { type: Date },
    reviewComment: { type: String, trim: true },
    __v: { type: Number, default: 0, min: 0 },
    ...commonFields,
  },
  { timestamps: false, versionKey: false }
);

theoryContentSchema.index({ topicId: 1, version: 1 }, { unique: true });
theoryContentSchema.index({ topicId: 1, status: 1 });
theoryContentSchema.index({ parentVersionId: 1 });

// Ensure methods object exists before adding methods
if (!theoryContentSchema.methods) {
  theoryContentSchema.methods = {};
}

theoryContentSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.blocks;
  return obj;
};

const pyqPartSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    marks: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const pyqOptionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    isCorrect: { type: Boolean, default: false },
  },
  { _id: false }
);

const pyqSchema = new mongoose.Schema(
  {
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
    },
    universityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discipline',
    },
    curriculumVersionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CurriculumVersion',
    },
    semesterNumber: { type: Number, min: 1, max: 16 },
    unitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Unit',
    },
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
    },
    questionType: {
      type: String,
      enum: ['mcq', 'short', 'long', 'numerical', 'derivation', 'programming'],
      default: 'short',
    },
    questionText: { type: String, required: true, trim: true },
    parts: [pyqPartSchema],
    options: [pyqOptionSchema],
    marks: { type: Number, required: true, min: 0 },
    year: { type: Number, min: 1900, max: 2100 },
    session: { type: String, trim: true },
    sourceLocator: { type: String, trim: true },
    figureRefs: [{ type: String, trim: true }],
    solution: { type: String, trim: true },
    explanation: { type: String, trim: true },
    verificationState: {
      type: String,
      enum: ['verified', 'pending', 'retired'],
      required: true,
      default: 'pending',
    },
    status: statusField('content'),
    topicMappings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Topic' }],
    ...commonFields,
  },
  { timestamps: false, versionKey: false }
);

pyqSchema.index({ questionText: 1, year: 1, session: 1 }, { unique: true });
pyqSchema.index({ verificationState: 1, status: 1 });
pyqSchema.index({ verificationState: 1, status: 1, subjectId: 1 });
pyqSchema.index({ topicMappings: 1 });

export const PYQ = mongoose.model('PYQ', pyqSchema);

const pyqTopicMappingSchema = new mongoose.Schema(
  {
    pyqId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PYQ',
      required: true,
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
    },
    unitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Unit',
    },
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
    },
    weightageMarks: {
      type: Number,
      min: 0,
      max: 200,
      default: null,
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
    relevance: {
      type: String,
      enum: ['core', 'supporting', 'revision'],
      default: 'core',
    },
    mappingNote: { type: String, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ['pending', 'verified', 'archived'],
      required: true,
      default: 'pending',
    },
    mappedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    mappedAt: { type: Date },
    reviewComment: { type: String, trim: true },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: { type: Date },
    ...commonFields,
  },
  { timestamps: false, versionKey: false }
);

pyqTopicMappingSchema.index({ pyqId: 1, topicId: 1 }, { unique: true });
pyqTopicMappingSchema.index({ topicId: 1, status: 1 });
pyqTopicMappingSchema.index({ pyqId: 1, status: 1 });
pyqTopicMappingSchema.index({ subjectId: 1, unitId: 1, status: 1 });

export const PYQTopicMapping = mongoose.model('PYQTopicMapping', pyqTopicMappingSchema);

const fileUploadSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    fileSize: { type: Number, required: true, min: 0 },
    storageKey: { type: String, required: true, trim: true },
    storageProvider: { type: String, default: 'local', trim: true },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'archived'],
      required: true,
      default: 'pending',
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    uploadedAt: { type: Date },
    expiresAt: { type: Date },
    checksum: { type: String, trim: true },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
    },
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
    },
    ...commonFields,
  },
  { timestamps: false, versionKey: false }
);

fileUploadSchema.index({ status: 1, createdAt: -1 });
fileUploadSchema.index({ uploadedBy: 1, status: 1 });
fileUploadSchema.index({ topicId: 1, status: 1 });
fileUploadSchema.index({ subjectId: 1, status: 1 });

export const FileUpload = mongoose.model('FileUpload', fileUploadSchema);

const progressTopicSchema = new mongoose.Schema(
  {
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: true,
    },
    status: {
      type: String,
      enum: [
        'not_started',
        'in_progress',
        'completed',
        'learned',
        'practiced',
        'mastered',
        'needs_revision',
      ],
      required: true,
      default: 'not_started',
    },
    pyqAttempts: { type: Number, default: 0, min: 0 },
    correctCount: { type: Number, default: 0, min: 0 },
    incorrectCount: { type: Number, default: 0, min: 0 },
    lastAccessedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { _id: false }
);

const progressLocationSchema = new mongoose.Schema(
  {
    unitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', default: null },
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', default: null },
    topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', default: null },
    unitSlug: { type: String, default: null },
    chapterSlug: { type: String, default: null },
    topicSlug: { type: String, default: null },
  },
  { _id: false }
);

const progressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subjectOfferingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubjectOffering',
      required: true,
    },
    lastLocation: { type: progressLocationSchema, default: () => ({}) },
    topics: { type: [progressTopicSchema], default: [] },
  },
  { timestamps: true }
);

progressSchema.index({ userId: 1, subjectOfferingId: 1 }, { unique: true });
progressSchema.index({ userId: 1, updatedAt: -1 });

export const Progress = mongoose.model('Progress', progressSchema);

const bookmarkSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    entityType: {
      type: String,
      enum: ['topic', 'pyq'],
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    subjectOfferingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubjectOffering',
    },
    ...commonFields,
  },
  { timestamps: false }
);

bookmarkSchema.index({ userId: 1, entityType: 1, entityId: 1 }, { unique: true });
bookmarkSchema.index({ userId: 1, createdAt: -1 });
bookmarkSchema.index({ entityType: 1, entityId: 1 });

export const Bookmark = mongoose.model('Bookmark', bookmarkSchema);

const contentReportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    entityType: {
      type: String,
      enum: ['topic', 'pyq', 'chapter'],
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    reason: {
      type: String,
      enum: ['error', 'inappropriate', 'inaccurate', 'other'],
      required: true,
    },
    description: { type: String, trim: true },
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'dismissed'],
      required: true,
      default: 'pending',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: { type: Date },
    reviewComment: { type: String, trim: true },
    ...commonFields,
  },
  { timestamps: false }
);

contentReportSchema.index({ userId: 1, entityType: 1, entityId: 1 }, { unique: true });
contentReportSchema.index({ status: 1, createdAt: -1 });
contentReportSchema.index({ entityType: 1, entityId: 1 });

export const ContentReport = mongoose.model('ContentReport', contentReportSchema);

export const Institution = mongoose.model('Institution', institutionSchema);
export const College = mongoose.model('College', collegeSchema);
export const Programme = mongoose.model('Programme', programmeSchema);
export const Discipline = mongoose.model('Discipline', disciplineSchema);
export const AcademicBatch = mongoose.model('AcademicBatch', academicBatchSchema);
export const CurriculumVersion = mongoose.model('CurriculumVersion', curriculumVersionSchema);
export const Subject = mongoose.model('Subject', subjectSchema);
export const SubjectOffering = mongoose.model('SubjectOffering', subjectOfferingSchema);
export const Unit = mongoose.model('Unit', unitSchema);
export const Chapter = mongoose.model('Chapter', chapterSchema);
export const Topic = mongoose.model('Topic', topicSchema);
export const TheoryContent = mongoose.model('TheoryContent', theoryContentSchema);

export const MODELS = {
  Institution,
  College,
  Programme,
  Discipline,
  AcademicBatch,
  AcademicYear,
  Semester,
  CurriculumVersion,
  Subject,
  SubjectOffering,
  Unit,
  Chapter,
  Topic,
  TheoryContent,
  Progress,
  PYQ,
  PYQTopicMapping,
  FileUpload,
  Bookmark,
  ContentReport,
};

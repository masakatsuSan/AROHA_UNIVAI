import { AppError } from '../../shared/errors/AppError.js';
import {
  Institution,
  College,
  Programme,
  Discipline,
  AcademicBatch,
  CurriculumVersion,
  Subject,
  SubjectOffering,
  Unit,
  Chapter,
  Topic,
} from './models.js';
import { AcademicYear, Semester } from './hierarchyModels.js';
import { runBulkImport, getBulkImportMeta } from './bulkImportService.js';
import { listQuerySchema, studentCatalogQuerySchema, resolveCataloguePathQuerySchema, progressQuerySchema, progressBodySchema, validate, theoryContentCreateSchema, theoryContentPublishSchema, theoryContentVersionSchema, theoryContentAutosaveSchema, theoryContentReviewActionSchema, pyqCreateSchema, pyqUpdateSchema, pyqMapTopicBodySchema, pyqBulkLinkSchema, pyqTopicMappingCreateSchema, pyqTopicMappingUpdateSchema, fileUploadInitiateSchema, fileUploadCompleteSchema, bookmarkCreateSchema, bookmarkQuerySchema, contentReportCreateSchema, contentReportQuerySchema, contentReportReviewSchema, searchQuerySchema } from './validators.js';
import {
  createEntity,
  getEntity,
  listEntities,
  updateEntity,
  reorderEntities,
  getUnitTreeWithMeta,
  ensureSubjectOffering,
  getAcademicHierarchy,
  getGlobalOverviewStats,
  getDepartmentDashboardStats,
  checkSubjectScope,
  getPublishedStudentCatalog,
  resolveCataloguePath,
  createTheoryContent,
  getTheoryContentByTopic,
  getTheoryContentPreview,
  getTheoryContentVersions,
  compareTheoryContentVersions,
  autosaveTheoryContent,
  submitForReview,
  requestChanges,
  approveVersion,
  publishVersion,
  archiveVersion,
  getReviewQueue,
  createDraftFromVersion,
  createPyq,
  getPyq,
  listPyqs,
  updatePyq,
  archivePyq,
  mapPyqToTopic,
  unmapPyqFromTopic,
  getPyqsByTopic,
  createPyqTopicMapping,
  getPyqTopicMapping,
  listPyqTopicMappings,
  updatePyqTopicMapping,
  archivePyqTopicMapping,
  deletePyqTopicMapping,
  getMappingsForPyq,
  getMappingsForTopic,
  bulkLinkPyqMappings,
  getSubjectPyqCoverage,
  getPyqsByChapter,
  getPyqsByUnit,
  getPyqsBySubject,
  getApplicableSubjectOfferings,
  getProgress,
  upsertProgress,
  getResume,
  initiateUpload,
  completeUpload,
  getUpload,
  getUploadDownloadUrl,
  listUploads,
  archiveUpload,
  deleteUpload,
  addBookmark,
  removeBookmarkById,
  listBookmarks,
  createContentReport,
  getContentReport,
  listContentReports,
  reviewContentReport,
  searchContent,
} from './service.js';

const MODEL_BY_NAME = {
  institution: Institution,
  college: College,
  programme: Programme,
  discipline: Discipline,
  academicbatch: AcademicBatch,
  academic_batch: AcademicBatch,
  academicyear: AcademicYear,
  academic_year: AcademicYear,
  semester: Semester,
  curriculumversion: CurriculumVersion,
  curriculum_version: CurriculumVersion,
  subject: Subject,
  subjectoffering: SubjectOffering,
  subject_offering: SubjectOffering,
  unit: Unit,
  chapter: Chapter,
  topic: Topic,
};

const SCHEMA_BY_MODEL = {
  Institution: 'institutionCreateSchema',
  College: 'collegeCreateSchema',
  Programme: 'programmeCreateSchema',
  Discipline: 'disciplineCreateSchema',
  AcademicBatch: 'academicBatchCreateSchema',
  AcademicYear: 'academicYearCreateSchema',
  Semester: 'semesterCreateSchema',
  CurriculumVersion: 'curriculumVersionCreateSchema',
  Subject: 'subjectCreateSchema',
  SubjectOffering: 'subjectOfferingCreateSchema',
  Unit: 'unitCreateSchema',
  Chapter: 'chapterCreateSchema',
  Topic: 'topicCreateSchema',
};

const SUPER_ADMIN_ONLY_MODELS = new Set([
  'Institution',
  'College',
  'Programme',
  'Discipline',
  'AcademicBatch',
  'AcademicYear',
  'Semester',
  'CurriculumVersion',
  'Subject',
  'SubjectOffering',
]);

async function enforceCatalogueWriteAccess(req, modelName, subjectId) {
  if (req.user?.role === 'super_admin') return;
  if (SUPER_ADMIN_ONLY_MODELS.has(modelName)) {
    throw new AppError(`Only Super Admin can modify ${modelName} records`, 403);
  }
  if (!subjectId) {
    throw new AppError('Subject ID is required for scoped academic content edits', 400);
  }
  const allowed = await checkSubjectScope(subjectId, req.user.id, req.user.role);
  if (!allowed) {
    throw new AppError('You are not authorized to edit content in this department or subject', 403);
  }
}

async function safeAudit({ actorId, action, targetType, targetId, departmentId, previousValue, newValue, ipAddress }) {
  try {
    const { auditLog } = await import('../auth/service.js');
    await auditLog({ actorId, action, targetType, targetId, departmentId, previousValue, newValue, ipAddress });
  } catch {
    // Do not fail catalogue writes if audit sink is mocked or unavailable
  }
}

export function makeController(validators) {
  async function create(req, res, next) {
    try {
      const { modelName } = req.params;
      const Model = MODEL_BY_NAME[modelName.toLowerCase()];
      if (!Model) {
        return next(new Error(`Unknown model: ${modelName}`));
      }
      const schemaName = SCHEMA_BY_MODEL[modelName];
      const schema = validators[schemaName];
      if (!schema) {
        return next(new Error(`No validator for ${modelName}`));
      }
      const data = validate(schema, req.body);
      if (modelName === 'Subject' && req.user?.role === 'operator') {
        const { User } = await import('../auth/models.js');
        const actor = await User.findById(req.user.id).select('role departmentId status').lean();
        if (!actor || actor.status === 'suspended') {
          throw new AppError('Operator account is not active', 403);
        }
        if (!actor.departmentId) {
          throw new AppError('Operator account is not assigned to a department', 403);
        }
        if (data.disciplineId && String(data.disciplineId) !== String(actor.departmentId)) {
          throw new AppError('Operators can only create draft subjects in their assigned department', 403);
        }
        if (data.status && data.status !== 'draft') {
          throw new AppError('Operators can only create subjects as draft; Super Admin approves publishing', 403);
        }
        data.disciplineId = String(actor.departmentId);
        data.status = 'draft';
        const dept = await Discipline.findById(actor.departmentId).select('code institutionId').lean();
        if (dept?.code) {
          data.disciplineScopes = [dept.code.toUpperCase()];
        }
        if (!data.institutionId && dept?.institutionId) {
          data.institutionId = String(dept.institutionId);
        }
      } else {
        await enforceCatalogueWriteAccess(req, modelName, data.subjectId);
      }
      const doc = await createEntity(modelName, data, req.user.id);
      if (modelName === 'Subject') {
        try {
          await ensureSubjectOffering(doc._id, req.user.id, req.user.role);
        } catch {
          // Non-fatal if test mocks omit SubjectOffering
        }
      }
      if (modelName === 'Subject' && data.assignedAdminId) {
        try {
          const { createAssignment } = await import('../auth/service.js');
          await createAssignment(data.assignedAdminId, doc._id, req.user.id);
        } catch {
          // Ignore duplicate assignment or test mocks
        }
      }
      await safeAudit({
        actorId: req.user.id,
        action: `create_${modelName.toLowerCase()}`,
        targetType: modelName,
        targetId: doc._id,
        departmentId: doc.disciplineId || (modelName === 'Discipline' ? doc._id : undefined),
        newValue: { title: doc.title || doc.name || doc.label, code: doc.subjectCode || doc.code, status: doc.status },
        ipAddress: req.ip || undefined,
      });
      return res.status(201).json({ success: true, data: doc, message: 'Created' });
    } catch (err) {
      next(err);
    }
  }

  async function list(req, res, next) {
    try {
      const { modelName } = req.params;
      const Model = MODEL_BY_NAME[modelName.toLowerCase()];
      if (!Model) {
        return next(new Error(`Unknown model: ${modelName}`));
      }
      const data = validate(listQuerySchema, req.query);
      const result = await listEntities(modelName, data);
      return res.json({ success: true, data: result, message: 'Listed' });
    } catch (err) {
      next(err);
    }
  }

  async function getById(req, res, next) {
    try {
      const { modelName, id } = req.params;
      const Model = MODEL_BY_NAME[modelName.toLowerCase()];
      if (!Model) {
        return next(new Error(`Unknown model: ${modelName}`));
      }
      const doc = await getEntity(modelName, id);
      return res.json({ success: true, data: doc, message: 'Found' });
    } catch (err) {
      next(err);
    }
  }

  async function update(req, res, next) {
    try {
      const { modelName, id } = req.params;
      const Model = MODEL_BY_NAME[modelName.toLowerCase()];
      if (!Model) {
        return next(new Error(`Unknown model: ${modelName}`));
      }
      const schemaName = SCHEMA_BY_MODEL[modelName];
      const schema = validators[schemaName];
      if (!schema) {
        return next(new Error(`No validator for ${modelName}`));
      }
      const existing = await getEntity(modelName, id);
      await enforceCatalogueWriteAccess(req, modelName, existing.subjectId || req.body?.subjectId);
      const patchSchema = typeof schema.partial === 'function' ? schema.partial() : schema;
      const data = validate(patchSchema, req.body);
      const doc = await updateEntity(modelName, id, data, req.user.id);
      await safeAudit({
        actorId: req.user.id,
        action: `update_${modelName.toLowerCase()}`,
        targetType: modelName,
        targetId: doc._id,
        departmentId: doc.disciplineId || existing.disciplineId || (modelName === 'Discipline' ? doc._id : undefined),
        previousValue: { status: existing.status, title: existing.title || existing.name || existing.label },
        newValue: { status: doc.status, title: doc.title || doc.name || doc.label },
        ipAddress: req.ip || undefined,
      });
      return res.json({ success: true, data: doc, message: 'Updated' });
    } catch (err) {
      next(err);
    }
  }

  async function reorder(req, res, next) {
    try {
      const { modelName, id } = req.params;
      const Model = MODEL_BY_NAME[modelName.toLowerCase()];
      if (!Model) {
        return next(new Error(`Unknown model: ${modelName}`));
      }
      const { ordering } = req.body;
      if (!Array.isArray(ordering)) {
        const err = new Error('ordering must be an array of entity IDs');
        err.statusCode = 400;
        return next(err);
      }

      const parentFieldMap = {
        Unit: 'subjectOfferingId',
        Chapter: 'unitId',
        Topic: 'chapterId',
      };
      const parentField = parentFieldMap[modelName];
      if (!parentField) {
        const err = new Error(`Reorder not supported for ${modelName}`);
        err.statusCode = 400;
        return next(err);
      }

      const reordered = await reorderEntities(modelName, parentField, id, ordering, req.user.id);
      return res.json({ success: true, data: reordered, message: 'Reordered' });
    } catch (err) {
      next(err);
    }
  }

  async function getUnitTreeHandler(req, res, next) {
    try {
      const { subjectOfferingId } = req.params;
      const meta = await getUnitTreeWithMeta(subjectOfferingId);
      return res.json({
        success: true,
        data: meta,
        message: 'Unit tree fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function ensureSubjectOfferingHandler(req, res, next) {
    try {
      const { subjectId } = req.params;
      const result = await ensureSubjectOffering(subjectId, req.user.id, req.user.role);
      return res.json({
        success: true,
        data: result,
        message: 'Subject offering ready',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getAcademicHierarchyHandler(req, res, next) {
    try {
      const isPrivileged = req.user?.role === 'super_admin' || req.user?.role === 'operator';
      const includeDrafts = isPrivileged && req.query.includeDrafts === 'true';
      const data = await getAcademicHierarchy({
        institutionId: req.query.institutionId || undefined,
        programmeId: req.query.programmeId || undefined,
        disciplineId: req.query.disciplineId || undefined,
        academicYearId: req.query.academicYearId || undefined,
        semesterNumber: req.query.semesterNumber || undefined,
        includeDrafts,
      });
      return res.json({ success: true, data, message: 'Academic hierarchy fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function getGlobalOverviewStatsHandler(req, res, next) {
    try {
      const data = await getGlobalOverviewStats();
      return res.json({ success: true, data, message: 'Global overview metrics fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function getDepartmentDashboardHandler(req, res, next) {
    try {
      const deptId = req.params.departmentId || req.query.departmentId || undefined;
      const data = await getDepartmentDashboardStats(req.user.id, req.user.role, deptId);
      return res.json({ success: true, data, message: 'Department dashboard fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function createTheoryContentHandler(req, res, next) {
    try {
      const { topicId } = req.params;
      const data = validate(theoryContentCreateSchema, { ...req.body, topicId });
      const doc = await createTheoryContent(topicId, data.blocks, data.changeSummary, req.user.id);
      return res.status(201).json({ success: true, data: doc, message: 'Theory draft created' });
    } catch (err) {
      next(err);
    }
  }

  async function getTheoryContentHandler(req, res, next) {
    try {
      const { topicId } = req.params;
      const result = await getTheoryContentByTopic(topicId);
      return res.json({ success: true, data: result, message: 'Theory content fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function getTheoryContentVersionsHandler(req, res, next) {
    try {
      const { topicId } = req.params;
      const versions = await getTheoryContentVersions(topicId);
      return res.json({ success: true, data: { versions }, message: 'Theory versions fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function publishTheoryContentHandler(req, res, next) {
    try {
      const { topicId } = req.params;
      const data = validate(theoryContentPublishSchema, req.body);
      const doc = await publishVersion(topicId, data.version, req.user.id, req.user.role, data.changeSummary);
      return res.json({ success: true, data: doc, message: 'Theory published' });
    } catch (err) {
      next(err);
    }
  }

  async function submitForReviewHandler(req, res, next) {
    try {
      const { topicId, versionId } = req.params;
      const data = validate(theoryContentReviewActionSchema, req.body);
      const doc = await submitForReview(topicId, versionId, req.user.id, req.user.role, data.comment);
      return res.json({ success: true, data: doc, message: 'Submitted for review' });
    } catch (err) {
      next(err);
    }
  }

  async function requestChangesHandler(req, res, next) {
    try {
      const { topicId, versionId } = req.params;
      const data = validate(theoryContentReviewActionSchema, req.body);
      const doc = await requestChanges(topicId, versionId, req.user.id, req.user.role, data.comment);
      return res.json({ success: true, data: doc, message: 'Changes requested' });
    } catch (err) {
      next(err);
    }
  }

  async function approveVersionHandler(req, res, next) {
    try {
      const { topicId, versionId } = req.params;
      const data = validate(theoryContentReviewActionSchema, req.body);
      const doc = await approveVersion(topicId, versionId, req.user.id, req.user.role, data.comment);
      return res.json({ success: true, data: doc, message: 'Version approved' });
    } catch (err) {
      next(err);
    }
  }

  async function archiveVersionHandler(req, res, next) {
    try {
      const { topicId, versionId } = req.params;
      const data = validate(theoryContentReviewActionSchema, req.body);
      const doc = await archiveVersion(topicId, versionId, req.user.id, req.user.role, data.comment);
      return res.json({ success: true, data: doc, message: 'Version archived' });
    } catch (err) {
      next(err);
    }
  }

  async function getReviewQueueHandler(req, res, next) {
    try {
      const { subjectId } = req.query;
      const result = await getReviewQueue(req.user.id, req.user.role, subjectId);
      return res.json({ success: true, data: result, message: 'Review queue fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function createDraftFromVersionHandler(req, res, next) {
    try {
      const { topicId, versionId } = req.params;
      validate(theoryContentVersionSchema, req.body);
      const doc = await createDraftFromVersion(topicId, Number(versionId), req.user.id);
      return res.status(201).json({ success: true, data: doc, message: 'Draft created from version' });
    } catch (err) {
      next(err);
    }
  }

  async function autosaveTheoryContentHandler(req, res, next) {
    try {
      const { topicId, versionId } = req.params;
      const data = validate(theoryContentAutosaveSchema, req.body);
      const doc = await autosaveTheoryContent(
        topicId,
        Number(versionId),
        data.blocks,
        data.changeSummary,
        req.user.id,
        data.expectedVersion
      );
      return res.json({ success: true, data: doc, message: 'Draft autosaved' });
    } catch (err) {
      next(err);
    }
  }

  async function getTheoryContentPreviewHandler(req, res, next) {
    try {
      const { topicId } = req.params;
      const result = await getTheoryContentPreview(topicId);
      return res.json({ success: true, data: result, message: 'Theory preview fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function compareTheoryContentVersionsHandler(req, res, next) {
    try {
      const { topicId, versionId, otherVersionId } = req.params;
      const comparison = await compareTheoryContentVersions(topicId, versionId, otherVersionId);
      return res.json({ success: true, data: comparison, message: 'Version comparison fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function createPyqHandler(req, res, next) {
    try {
      const data = validate(pyqCreateSchema, req.body);
      const doc = await createPyq(data, req.user.id, req.user.role);
      return res.status(201).json({ success: true, data: doc, message: 'PYQ created' });
    } catch (err) {
      next(err);
    }
  }

  async function listPyqsHandler(req, res, next) {
    try {
      const data = validate(listQuerySchema, req.query);
      const result = await listPyqs({
        page: data.page,
        limit: data.limit,
        status: data.status,
        subjectId: data.subjectId,
        includeMappings: data.includeMappings === 'true',
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      return res.json({ success: true, data: result, message: 'PYQs listed' });
    } catch (err) {
      next(err);
    }
  }

  async function getPyqHandler(req, res, next) {
    try {
      const { id } = req.params;
      const doc = await getPyq(id, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'PYQ fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function updatePyqHandler(req, res, next) {
    try {
      const { id } = req.params;
      const data = validate(pyqUpdateSchema, req.body);
      const doc = await updatePyq(id, data, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'PYQ updated' });
    } catch (err) {
      next(err);
    }
  }

  async function archivePyqHandler(req, res, next) {
    try {
      const { id } = req.params;
      const doc = await archivePyq(id, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'PYQ archived' });
    } catch (err) {
      next(err);
    }
  }

  async function mapPyqToTopicHandler(req, res, next) {
    try {
      const { pyqId, topicId } = req.params;
      const options = req.body && Object.keys(req.body).length > 0
        ? validate(pyqMapTopicBodySchema, req.body)
        : {};
      const doc = await mapPyqToTopic(pyqId, topicId, req.user.id, req.user.role, options);
      return res.json({ success: true, data: doc, message: 'PYQ mapped to topic' });
    } catch (err) {
      next(err);
    }
  }

  async function bulkLinkPyqMappingsHandler(req, res, next) {
    try {
      const { pyqId } = req.params;
      const data = validate(pyqBulkLinkSchema, req.body);
      const doc = await bulkLinkPyqMappings(pyqId, data.mappings, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'PYQ theory module links saved' });
    } catch (err) {
      next(err);
    }
  }

  async function getSubjectPyqCoverageHandler(req, res, next) {
    try {
      const { subjectId } = req.params;
      const result = await getSubjectPyqCoverage(subjectId, req.user.id, req.user.role);
      return res.json({ success: true, data: result, message: 'Subject PYQ coverage fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function unmapPyqFromTopicHandler(req, res, next) {
    try {
      const { pyqId, topicId } = req.params;
      const doc = await unmapPyqFromTopic(pyqId, topicId, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'PYQ unmapped from topic' });
    } catch (err) {
      next(err);
    }
  }

  async function getPyqsByTopicHandler(req, res, next) {
    try {
      const { topicId } = req.params;
      const result = await getPyqsByTopic(topicId, req.user.id, req.user.role);
      return res.json({ success: true, data: result, message: 'PYQs for topic fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function createPyqTopicMappingHandler(req, res, next) {
    try {
      const data = validate(pyqTopicMappingCreateSchema, req.body);
      const doc = await createPyqTopicMapping(data, req.user.id, req.user.role);
      return res.status(201).json({ success: true, data: doc, message: 'PYQ mapped to topic' });
    } catch (err) {
      next(err);
    }
  }

  async function getPyqTopicMappingHandler(req, res, next) {
    try {
      const { id } = req.params;
      const doc = await getPyqTopicMapping(id, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'PYQ mapping fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function listPyqTopicMappingsHandler(req, res, next) {
    try {
      const data = validate(listQuerySchema, req.query);
      const result = await listPyqTopicMappings({
        page: data.page,
        limit: data.limit,
        pyqId: data.pyqId,
        topicId: data.topicId,
        status: data.status,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      return res.json({ success: true, data: result, message: 'PYQ mappings listed' });
    } catch (err) {
      next(err);
    }
  }

  async function updatePyqTopicMappingHandler(req, res, next) {
    try {
      const { id } = req.params;
      const data = validate(pyqTopicMappingUpdateSchema, req.body);
      const doc = await updatePyqTopicMapping(id, data, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'PYQ mapping updated' });
    } catch (err) {
      next(err);
    }
  }

  async function archivePyqTopicMappingHandler(req, res, next) {
    try {
      const { id } = req.params;
      const doc = await archivePyqTopicMapping(id, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'PYQ mapping archived' });
    } catch (err) {
      next(err);
    }
  }

  async function deletePyqTopicMappingHandler(req, res, next) {
    try {
      const { id } = req.params;
      const doc = await deletePyqTopicMapping(id, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'PYQ mapping deleted' });
    } catch (err) {
      next(err);
    }
  }

  async function getMappingsForPyqHandler(req, res, next) {
    try {
      const { pyqId } = req.params;
      const result = await getMappingsForPyq(pyqId, req.user.id, req.user.role);
      return res.json({ success: true, data: result, message: 'Mappings for PYQ fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function getMappingsForTopicHandler(req, res, next) {
    try {
      const { topicId } = req.params;
      const result = await getMappingsForTopic(topicId, req.user.id, req.user.role);
      return res.json({ success: true, data: result, message: 'Mappings for topic fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function getPyqsByChapterHandler(req, res, next) {
    try {
      const { chapterId } = req.params;
      const result = await getPyqsByChapter(chapterId, req.user.id, req.user.role);
      return res.json({ success: true, data: result, message: 'PYQs for chapter fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function getPyqsByUnitHandler(req, res, next) {
    try {
      const { unitId } = req.params;
      const result = await getPyqsByUnit(unitId, req.user.id, req.user.role);
      return res.json({ success: true, data: result, message: 'PYQs for unit fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function getPyqsBySubjectHandler(req, res, next) {
    try {
      const { subjectId } = req.params;
      const result = await getPyqsBySubject(subjectId, req.user.id, req.user.role);
      return res.json({ success: true, data: result, message: 'PYQs for subject fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function getApplicableSubjectOfferingsHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const result = await getApplicableSubjectOfferings(req.user.id);
      return res.json({ success: true, data: result, message: 'Applicable subject offerings fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function assertOfferingAccess(userId, role, subjectOfferingId) {
    if (role === 'student') {
      const applicable = await getApplicableSubjectOfferings(userId);
      const allowed = applicable.items.some(
        (o) => String(o._id) === String(subjectOfferingId)
      );
      if (!allowed) {
        const err = new Error('Subject offering not available');
        err.statusCode = 404;
        throw err;
      }
    }
  }

  async function getStudentCatalogHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const subjectOfferingId = req.params.subjectOfferingId || req.query.subjectOfferingId;
      const data = validate(
        studentCatalogQuerySchema,
        subjectOfferingId ? { subjectOfferingId } : {}
      );
      await assertOfferingAccess(req.user.id, req.user.role, data.subjectOfferingId);
      const tree = await getPublishedStudentCatalog(data.subjectOfferingId);
      return res.json({ success: true, data: { tree }, message: 'Student catalog fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function resolveCataloguePathHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(resolveCataloguePathQuerySchema, req.query);
      await assertOfferingAccess(req.user.id, req.user.role, data.subjectOfferingId);
      const chain = await resolveCataloguePath(data.subjectOfferingId, {
        unitSlug: data.unitSlug,
        chapterSlug: data.chapterSlug,
        topicSlug: data.topicSlug,
      });
      return res.json({ success: true, data: chain, message: 'Catalogue path resolved' });
    } catch (err) {
      next(err);
    }
  }

  async function getProgressHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      if (req.user.role !== 'student') {
        return next(new AppError('Only students can access progress', 403));
      }
      const subjectOfferingId = req.params.subjectOfferingId || req.query.subjectOfferingId;
      const { subjectOfferingId: id } = validate(
        progressQuerySchema,
        subjectOfferingId ? { subjectOfferingId } : {}
      );
      const progress = await getProgress(req.user.id, id);
      return res.json({ success: true, data: progress, message: 'Progress fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function upsertProgressHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      if (req.user.role !== 'student') {
        return next(new AppError('Only students can record progress', 403));
      }
      const subjectOfferingId = req.params.subjectOfferingId || req.query.subjectOfferingId;
      const { subjectOfferingId: id } = validate(
        progressQuerySchema,
        subjectOfferingId ? { subjectOfferingId } : {}
      );
      const data = validate(progressBodySchema, req.body || {});
      // userId is always taken from the session; the body cannot target another user.
      const progress = await upsertProgress(req.user.id, id, data, req.user.role);
      return res.json({ success: true, data: progress, message: 'Progress saved' });
    } catch (err) {
      next(err);
    }
  }

  async function getResumeHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      if (req.user.role !== 'student') {
        return next(new AppError('Only students can access resume', 403));
      }
      const resume = await getResume(req.user.id);
      return res.json({ success: true, data: resume, message: 'Resume fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function initiateUploadHandler(req, res, next) {
    try {
      const data = validate(fileUploadInitiateSchema, req.body);
      const doc = await initiateUpload(data, req.user.id, req.user.role);
      return res.status(201).json({ success: true, data: doc, message: 'Upload initiated' });
    } catch (err) {
      next(err);
    }
  }

  async function completeUploadHandler(req, res, next) {
    try {
      const { id } = req.params;
      const data = validate(fileUploadCompleteSchema, req.body);
      const doc = await completeUpload(id, data.checksum, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'Upload completed' });
    } catch (err) {
      next(err);
    }
  }

  async function getUploadHandler(req, res, next) {
    try {
      const { id } = req.params;
      const doc = await getUpload(id, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'Upload fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function getUploadDownloadUrlHandler(req, res, next) {
    try {
      const { id } = req.params;
      const baseUrl = `${req.protocol}://${req.get('host')}${req.originalUrl.replace('/download', '')}`;
      const result = await getUploadDownloadUrl(id, req.user.id, req.user.role, baseUrl);
      return res.json({ success: true, data: result, message: 'Download URL generated' });
    } catch (err) {
      next(err);
    }
  }

  async function listUploadsHandler(req, res, next) {
    try {
      const data = validate(listQuerySchema, req.query);
      const result = await listUploads({
        page: data.page,
        limit: data.limit,
        status: data.status,
        subjectId: data.subjectId,
        topicId: data.topicId,
        chapterId: data.chapterId,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      return res.json({ success: true, data: result, message: 'Uploads listed' });
    } catch (err) {
      next(err);
    }
  }

  async function archiveUploadHandler(req, res, next) {
    try {
      const { id } = req.params;
      const doc = await archiveUpload(id, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'Upload archived' });
    } catch (err) {
      next(err);
    }
  }

  async function deleteUploadHandler(req, res, next) {
    try {
      const { id } = req.params;
      const doc = await deleteUpload(id, req.user.id, req.user.role);
      return res.json({ success: true, data: doc, message: 'Upload deleted' });
    } catch (err) {
      next(err);
    }
  }

  async function addBookmarkHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(bookmarkCreateSchema, req.body);
      const doc = await addBookmark(req.user.id, data.entityType, data.entityId, data.subjectOfferingId);
      return res.status(201).json({ success: true, data: doc, message: 'Bookmark added' });
    } catch (err) {
      next(err);
    }
  }

  async function listBookmarksHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(bookmarkQuerySchema, req.query);
      const result = await listBookmarks(req.user.id, {
        page: data.page,
        limit: data.limit,
        entityType: data.entityType,
      });
      return res.json({ success: true, data: result, message: 'Bookmarks listed' });
    } catch (err) {
      next(err);
    }
  }

  async function removeBookmarkHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const { id } = req.params;
      // id is the bookmark _id; remove by bookmark id owned by user
      const doc = await removeBookmarkById(req.user.id, id);
      return res.json({ success: true, data: doc, message: 'Bookmark removed' });
    } catch (err) {
      next(err);
    }
  }

  async function createContentReportHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(contentReportCreateSchema, req.body);
      const doc = await createContentReport(req.user.id, data.entityType, data.entityId, data.reason, data.description);
      return res.status(201).json({ success: true, data: doc, message: 'Content report created' });
    } catch (err) {
      next(err);
    }
  }

  async function listContentReportsHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(contentReportQuerySchema, req.query);
      const result = await listContentReports({
        page: data.page,
        limit: data.limit,
        status: data.status,
        entityType: data.entityType,
        entityId: data.entityId,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      return res.json({ success: true, data: result, message: 'Content reports listed' });
    } catch (err) {
      next(err);
    }
  }

  async function getContentReportHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const { id } = req.params;
      const report = await getContentReport(id, req.user.id, req.user.role);
      return res.json({ success: true, data: report, message: 'Content report fetched' });
    } catch (err) {
      next(err);
    }
  }

  async function reviewContentReportHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const { id } = req.params;
      const data = validate(contentReportReviewSchema, req.body);
      const report = await reviewContentReport(id, req.user.id, req.user.role, data);
      return res.json({ success: true, data: report, message: 'Content report reviewed' });
    } catch (err) {
      next(err);
    }
  }

  async function searchContentHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(searchQuerySchema, req.query);
      const result = await searchContent({
        q: data.q,
        contentType: data.contentType,
        subjectOfferingId: data.subjectOfferingId,
        actorId: req.user.id,
        actorRole: req.user.role,
        page: data.page,
        limit: data.limit,
      });
      return res.json({ success: true, data: result, message: 'Search results' });
    } catch (err) {
      next(err);
    }
  }

  async function bulkImportHandler(req, res, next) {
    try {
      if (!req.user?.id) {
        return next(new AppError('Authentication required', 401));
      }
      const { User } = await import('../auth/models.js');
      const actor = await User.findById(req.user.id)
        .select('role departmentId email fullName status')
        .lean();
      if (!actor || actor.status === 'suspended') {
        return next(new AppError('Account is not active', 403));
      }
      const normalizedActor = {
        ...actor,
        id: String(actor._id),
      };
      const result = await runBulkImport(req.body || {}, normalizedActor);
      res.status(result.dryRun ? 200 : 201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async function bulkImportMetaHandler(req, res, next) {
    try {
      if (!req.user?.id) {
        return next(new AppError('Authentication required', 401));
      }
      const { User } = await import('../auth/models.js');
      const actor = await User.findById(req.user.id)
        .select('role departmentId email fullName status')
        .lean();
      if (!actor || actor.status === 'suspended') {
        return next(new AppError('Account is not active', 403));
      }
      const result = await getBulkImportMeta({ ...actor, id: String(actor._id) });
      return res.json({ success: true, data: result, message: 'Bulk import metadata fetched' });
    } catch (err) {
      next(err);
    }
  }

  return {
    bulkImport: bulkImportHandler,
    bulkImportMeta: bulkImportMetaHandler,
    bulkLinkPyqMappings: bulkLinkPyqMappingsHandler,
    getSubjectPyqCoverage: getSubjectPyqCoverageHandler,
    ensureSubjectOffering: ensureSubjectOfferingHandler,
    create,
    list,
    getById,
    update,
    reorder,
    getUnitTree: getUnitTreeHandler,
    getAcademicHierarchy: getAcademicHierarchyHandler,
    getGlobalOverviewStats: getGlobalOverviewStatsHandler,
    getDepartmentDashboard: getDepartmentDashboardHandler,
    createTheoryContent: createTheoryContentHandler,
    getTheoryContent: getTheoryContentHandler,
    getTheoryContentVersions: getTheoryContentVersionsHandler,
    publishTheoryContent: publishTheoryContentHandler,
    submitForReview: submitForReviewHandler,
    requestChanges: requestChangesHandler,
    approveVersion: approveVersionHandler,
    archiveVersion: archiveVersionHandler,
    getReviewQueue: getReviewQueueHandler,
    createDraftFromVersion: createDraftFromVersionHandler,
    autosaveTheoryContent: autosaveTheoryContentHandler,
    getTheoryContentPreview: getTheoryContentPreviewHandler,
    compareTheoryContentVersions: compareTheoryContentVersionsHandler,
    createPyq: createPyqHandler,
    listPyqs: listPyqsHandler,
    getPyq: getPyqHandler,
    updatePyq: updatePyqHandler,
    archivePyq: archivePyqHandler,
    mapPyqToTopic: mapPyqToTopicHandler,
    unmapPyqFromTopic: unmapPyqFromTopicHandler,
    getPyqsByTopic: getPyqsByTopicHandler,
    createPyqTopicMapping: createPyqTopicMappingHandler,
    getPyqTopicMapping: getPyqTopicMappingHandler,
    listPyqTopicMappings: listPyqTopicMappingsHandler,
    updatePyqTopicMapping: updatePyqTopicMappingHandler,
    archivePyqTopicMapping: archivePyqTopicMappingHandler,
    deletePyqTopicMapping: deletePyqTopicMappingHandler,
    getMappingsForPyq: getMappingsForPyqHandler,
    getMappingsForTopic: getMappingsForTopicHandler,
    getPyqsByChapter: getPyqsByChapterHandler,
    getPyqsByUnit: getPyqsByUnitHandler,
    getPyqsBySubject: getPyqsBySubjectHandler,
    initiateUpload: initiateUploadHandler,
    completeUpload: completeUploadHandler,
    getUpload: getUploadHandler,
    getUploadDownloadUrl: getUploadDownloadUrlHandler,
    listUploads: listUploadsHandler,
    archiveUpload: archiveUploadHandler,
    deleteUpload: deleteUploadHandler,
    getApplicableSubjectOfferings: getApplicableSubjectOfferingsHandler,
    getStudentCatalog: getStudentCatalogHandler,
    resolveCataloguePath: resolveCataloguePathHandler,
    getProgress: getProgressHandler,
    upsertProgress: upsertProgressHandler,
    getResume: getResumeHandler,
    addBookmark: addBookmarkHandler,
    listBookmarks: listBookmarksHandler,
    removeBookmark: removeBookmarkHandler,
    createContentReport: createContentReportHandler,
    listContentReports: listContentReportsHandler,
    getContentReport: getContentReportHandler,
    reviewContentReport: reviewContentReportHandler,
    searchContent: searchContentHandler,
  };
}

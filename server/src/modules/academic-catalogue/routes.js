import express from 'express';
import { AppError } from '../../shared/errors/AppError.js';
import { requireRead, requireWrite, requireRole } from './policies.js';
import { optionalAuth } from '../auth/policies.js';

export function makeRoutes(controller) {
  const router = express.Router();

  const hasOperator = (value) => {
    if (Array.isArray(value)) return value.some(hasOperator);
    if (value && typeof value === 'object') {
      return Object.keys(value).some((key) => key.startsWith('$') || hasOperator(value[key]));
    }
    return false;
  };

  router.use((req, res, next) => {
    const hasNestedOperator = Object.keys(req.query).some(
      (key) => key.startsWith('$') || hasOperator(req.query[key])
    );
    if (hasNestedOperator) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_QUERY', message: 'Invalid query parameter format' },
      });
    }
    next();
  });

  // Public dynamic academic hierarchy (published-only unless privileged & includeDrafts=true)
  router.get('/hierarchy', controller.getAcademicHierarchy);

  // Admin overview and department-scoped dashboard stats
  router.get(
    '/admin/overview',
    requireRole(['super_admin']),
    controller.getGlobalOverviewStats
  );
  router.get(
    '/admin/department-dashboard',
    requireWrite,
    controller.getDepartmentDashboard
  );
  router.get(
    '/admin/departments/:departmentId/stats',
    requireWrite,
    controller.getDepartmentDashboard
  );
  router.get(
    '/admin/import/meta',
    requireWrite,
    controller.bulkImportMeta
  );
  router.post(
    '/admin/import',
    requireWrite,
    controller.bulkImport
  );
  router.post(
    '/subjects/:subjectId/offering',
    requireWrite,
    controller.ensureSubjectOffering
  );

  // Unit tree route (special: no modelName param)
  router.get('/units/tree/:subjectOfferingId', requireRead, controller.getUnitTree);

  router.param('modelName', (req, res, next, modelName) => {
    const allowed = [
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
      'Unit',
      'Chapter',
      'Topic',
    ];
    if (!allowed.includes(modelName)) {
      return next(new AppError(`Unknown model: ${modelName}`, 400));
    }
    next();
  });

  // Theory content routes (must be before generic model routes to avoid :modelName capture)
  router.get('/theory/review-queue', requireRead, controller.getReviewQueue);
  router.post('/theory/:topicId', requireWrite, controller.createTheoryContent);
  router.get('/theory/:topicId', requireRead, controller.getTheoryContent);
  router.get('/theory/:topicId/preview', requireRead, controller.getTheoryContentPreview);
  router.get('/theory/:topicId/versions', requireRead, controller.getTheoryContentVersions);
  router.post('/theory/:topicId/publish', requireWrite, controller.publishTheoryContent);
  router.post(
    '/theory/:topicId/version/:versionId/submit',
    requireWrite,
    controller.submitForReview
  );
  router.post(
    '/theory/:topicId/version/:versionId/request-changes',
    requireWrite,
    controller.requestChanges
  );
  router.post(
    '/theory/:topicId/version/:versionId/approve',
    requireWrite,
    controller.approveVersion
  );
  router.post(
    '/theory/:topicId/version/:versionId/archive',
    requireWrite,
    controller.archiveVersion
  );
  router.patch(
    '/theory/:topicId/version/:versionId',
    requireWrite,
    controller.autosaveTheoryContent
  );
  router.get(
    '/theory/:topicId/version/:versionId/compare/:otherVersionId',
    requireRead,
    controller.compareTheoryContentVersions
  );
  router.post(
    '/theory/:topicId/version/:versionId/reuse',
    requireWrite,
    controller.createDraftFromVersion
  );

  // PYQ mapping routes (must be before generic model routes to avoid :modelName capture)
  router.post('/pyq-mappings', requireWrite, controller.createPyqTopicMapping);
  router.get('/pyq-mappings', requireRead, controller.listPyqTopicMappings);
  router.get('/pyq-mappings/:id', requireRead, controller.getPyqTopicMapping);
  router.patch('/pyq-mappings/:id', requireWrite, controller.updatePyqTopicMapping);
  router.post('/pyq-mappings/:id/archive', requireWrite, controller.archivePyqTopicMapping);
  router.delete('/pyq-mappings/:id', requireWrite, controller.deletePyqTopicMapping);
  router.post('/pyqs/:pyqId/mappings/bulk', requireWrite, controller.bulkLinkPyqMappings);
  router.get('/pyqs/:pyqId/mappings', requireRead, controller.getMappingsForPyq);
  router.get('/topics/:topicId/mappings', requireRead, controller.getMappingsForTopic);

  // PYQ routes (must be before generic model routes to avoid :modelName capture)
  router.post('/pyqs', requireWrite, controller.createPyq);
  router.get('/pyqs', requireRead, controller.listPyqs);
  router.get('/pyqs/:id', requireRead, controller.getPyq);
  router.patch('/pyqs/:id', requireWrite, controller.updatePyq);
  router.post('/pyqs/:id/archive', requireWrite, controller.archivePyq);
  router.post('/pyqs/:pyqId/topics/:topicId', requireWrite, controller.mapPyqToTopic);
  router.delete('/pyqs/:pyqId/topics/:topicId', requireWrite, controller.unmapPyqFromTopic);
  router.get('/topics/:topicId/pyqs', requireRead, controller.getPyqsByTopic);

  // PYQ query engine routes (topic / chapter / unit / subject aggregate views)
  router.get('/chapters/:chapterId/pyqs', requireRead, controller.getPyqsByChapter);
  router.get('/units/:unitId/pyqs', requireRead, controller.getPyqsByUnit);
  router.get('/subjects/:subjectId/pyqs', requireRead, controller.getPyqsBySubject);
  router.get('/subjects/:subjectId/pyq-coverage', requireWrite, controller.getSubjectPyqCoverage);

  // File upload routes (must be before generic model routes to avoid :modelName capture)
  router.post('/uploads/initiate', requireWrite, controller.initiateUpload);
  router.post('/uploads/:id/complete', requireWrite, controller.completeUpload);
  router.get('/uploads/:id', requireRead, controller.getUpload);
  router.get('/uploads/:id/download', optionalAuth, controller.getUploadDownloadUrl);
  router.get('/uploads', requireRead, controller.listUploads);
  router.post('/uploads/:id/archive', requireWrite, controller.archiveUpload);
  router.delete('/uploads/:id', requireWrite, controller.deleteUpload);

  // Student applicable subject offerings (must be before generic :modelName)
  router.get('/subject-offerings/applicable', requireRead, controller.getApplicableSubjectOfferings);

  // Student published catalog + slug path resolution (must be before generic :modelName)
  router.get('/student/catalog/:subjectOfferingId', requireRead, controller.getStudentCatalog);
  router.get('/resolve', requireRead, controller.resolveCataloguePath);

  // Student progress + resume (student-scoped to the authenticated user)
  router.get('/progress/:subjectOfferingId', requireRead, controller.getProgress);
  router.put('/progress/:subjectOfferingId', requireRead, controller.upsertProgress);
  router.get('/resume', requireRead, controller.getResume);

  // Student bookmarks (private to the authenticated user)
  router.post('/bookmarks', requireRead, controller.addBookmark);
  router.get('/bookmarks', requireRead, controller.listBookmarks);
  router.delete('/bookmarks/:id', requireRead, controller.removeBookmark);

  // Student content feedback / reports (operators + super_admin can list/review)
  router.post('/content-reports', requireRead, controller.createContentReport);
  router.get('/content-reports', requireRead, controller.listContentReports);
  router.get('/content-reports/:id', requireRead, controller.getContentReport);
  router.patch('/content-reports/:id/review', requireRead, controller.reviewContentReport);

  // Scoped search across applicable subjects/topics/PYQs
  router.get('/search', requireRead, controller.searchContent);

  router.post('/:modelName', requireWrite, controller.create);
  router.get('/:modelName', requireRead, controller.list);
  router.get('/:modelName/:id', requireRead, controller.getById);
  router.patch('/:modelName/:id', requireWrite, controller.update);
  router.post('/:modelName/:id/reorder', requireWrite, controller.reorder);

  return router;
}

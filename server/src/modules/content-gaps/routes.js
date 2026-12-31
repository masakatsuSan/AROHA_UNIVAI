import express from 'express';
import { requireAuth, requireRole, requireSuperAdmin } from '../auth/policies.js';

export function makeRoutes(controller) {
  const router = express.Router();
  const requireStaff = requireRole('operator', 'super_admin');

  router.get('/summary', requireAuth, requireStaff, controller.getGapSummary);
  router.get('/missing-theory', requireAuth, requireStaff, controller.getMissingTheory);
  router.get('/missing-pyq', requireAuth, requireStaff, controller.getMissingPyq);
  router.get('/unverified-pyq', requireAuth, requireStaff, controller.getUnverifiedPyq);
  router.get('/broken-mapping', requireAuth, requireStaff, controller.getBrokenMapping);
  router.get('/no-result-search', requireAuth, requireSuperAdmin, controller.getNoResultSearch);
  router.get('/content-feedback', requireAuth, requireSuperAdmin, controller.getContentFeedback);
  router.get('/operator-quality', requireAuth, requireSuperAdmin, controller.getOperatorQuality);

  return router;
}

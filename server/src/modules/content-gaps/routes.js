import express from 'express';
import { requireAuth } from '../auth/policies.js';

export function makeRoutes(controller) {
  const router = express.Router();

  // Aggregate content gap summary (super_admin or operator-scoped)
  router.get(
    '/summary',
    requireAuth,
    controller.getGapSummary
  );

  // Topics with no published theory content
  router.get(
    '/missing-theory',
    requireAuth,
    controller.getMissingTheory
  );

  // Published topics with no verified PYQ mapping
  router.get(
    '/missing-pyq',
    requireAuth,
    controller.getMissingPyq
  );

  // Published PYQs not yet verified
  router.get(
    '/unverified-pyq',
    requireAuth,
    controller.getUnverifiedPyq
  );

  // Pending/archived PYQ-to-topic mappings
  router.get(
    '/broken-mapping',
    requireAuth,
    controller.getBrokenMapping
  );

  // Searches that returned no results
  router.get(
    '/no-result-search',
    requireAuth,
    controller.getNoResultSearch
  );

  // Content feedback / reports
  router.get(
    '/content-feedback',
    requireAuth,
    controller.getContentFeedback
  );

  // Operator quality signals (super_admin only)
  router.get(
    '/operator-quality',
    requireAuth,
    controller.getOperatorQuality
  );

  return router;
}

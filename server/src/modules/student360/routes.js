import express from 'express';
import { requireAuth, requireSuperAdmin } from '../auth/policies.js';

export function makeRoutes(controller) {
  const router = express.Router();

  // Record student 360 access and retrieve aggregated student data (super_admin only)
  router.post(
    '/access',
    requireAuth,
    requireSuperAdmin,
    controller.recordAccess
  );

  // List student 360 access logs (super_admin only)
  router.get(
    '/access-logs',
    requireAuth,
    requireSuperAdmin,
    controller.listAccessLogs
  );

  return router;
}

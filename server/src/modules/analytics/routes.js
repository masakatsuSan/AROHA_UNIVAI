import express from 'express';
import { requireAuth } from '../auth/policies.js';

export function makeRoutes(controller) {
  const router = express.Router();

  // Ingest a single analytics event (authenticated; students limited to own userId)
  router.post('/events', requireAuth, controller.createEvent);

  // List analytics events (students see own; operators/super_admin see all)
  router.get('/events', requireAuth, controller.listEvents);

  // Aggregated event summary (operator/super_admin only)
  router.get('/summary', requireAuth, controller.getEventSummary);

  return router;
}

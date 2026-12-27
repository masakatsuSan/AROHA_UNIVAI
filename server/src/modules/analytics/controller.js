import { AppError } from '../../shared/errors/AppError.js';
import {
  analyticsEventCreateSchema,
  analyticsEventQuerySchema,
  analyticsSummaryQuerySchema,
  validate,
} from './validators.js';
import { recordEvent, listEvents, getEventSummary } from './service.js';

export function makeController() {
  async function createEvent(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(analyticsEventCreateSchema, req.body);
      const doc = await recordEvent({
        ...data,
        userId: req.user.id,
        distinctId: data.distinctId || req.user.id,
      });
      return res.status(201).json({ success: true, data: doc, message: 'Event recorded' });
    } catch (err) {
      next(err);
    }
  }

  async function listEventsHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(analyticsEventQuerySchema, req.query);
      // Students can only read their own events; operators/super_admin can read all
      const query = { ...data };
      if (req.user.role === 'student') {
        query.userId = req.user.id;
      }
      const result = await listEvents({
        page: data.page,
        limit: data.limit,
        event: data.event,
        distinctId: data.distinctId,
        sessionId: data.sessionId,
        userId: req.user.role === 'student' ? req.user.id : data.userId,
        from: data.from,
        to: data.to,
      });
      return res.json({ success: true, data: result, message: 'Events listed' });
    } catch (err) {
      next(err);
    }
  }

  async function getEventSummaryHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      if (req.user.role !== 'super_admin' && req.user.role !== 'operator') {
        return next(new AppError('Insufficient permissions for analytics summary', 403));
      }
      const data = validate(analyticsSummaryQuerySchema, req.query);
      const summary = await getEventSummary({ from: data.from, to: data.to });
      return res.json({ success: true, data: summary, message: 'Event summary fetched' });
    } catch (err) {
      next(err);
    }
  }

  return {
    createEvent: createEvent,
    listEvents: listEventsHandler,
    getEventSummary: getEventSummaryHandler,
  };
}

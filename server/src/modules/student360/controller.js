import { AppError } from '../../shared/errors/AppError.js';
import {
  student360AccessSchema,
  student360AccessLogsQuerySchema,
  validate,
} from './validators.js';
import {
  recordStudent360Access,
  listStudent360AccessLogs,
} from './service.js';

export function makeController() {
  async function recordAccess(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      if (req.user.role !== 'super_admin') {
        return next(
          new AppError('Insufficient permissions for student 360 access', 403)
        );
      }
      const data = validate(student360AccessSchema, req.body);
      const result = await recordStudent360Access({
        actorId: req.user.id,
        targetStudentId: data.targetStudentId,
        reason: data.reason,
        ipAddress: req.ip || req.connection.remoteAddress || undefined,
      });
      return res.status(201).json({
        success: true,
        data: result,
        message: 'Student 360 access recorded',
      });
    } catch (err) {
      next(err);
    }
  }

  async function listAccessLogs(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      if (req.user.role !== 'super_admin') {
        return next(
          new AppError('Insufficient permissions for student 360 access logs', 403)
        );
      }
      const data = validate(student360AccessLogsQuerySchema, req.query);
      const result = await listStudent360AccessLogs({
        page: data.page,
        limit: data.limit,
        actorId: data.actorId,
        targetStudentId: data.targetStudentId,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Student 360 access logs listed',
      });
    } catch (err) {
      next(err);
    }
  }

  return {
    recordAccess,
    listAccessLogs,
  };
}

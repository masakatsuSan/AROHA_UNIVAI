import jwt from 'jsonwebtoken';
import { AppError } from '../../shared/errors/AppError.js';
import { checkScope } from './service.js';

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required', 401));
  }

  const token = authHeader.slice(7);
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch (err) {
    return next(new AppError('Invalid or expired access token', 401));
  }

  if (decoded.type !== 'access') {
    return next(new AppError('Invalid token type', 401));
  }

  req.user = { id: decoded.sub, role: decoded.role };
  next();
}

export function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    if (decoded.type === 'access') {
      req.user = { id: decoded.sub, role: decoded.role };
    }
  } catch (_err) {
    // No auth context for optional routes
  }
  next();
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.id) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions for this operation', 403));
    }
    next();
  };
}

export const requireStudent = requireRole('student');
export const requireOperator = requireRole('operator');
export const requireSuperAdmin = requireRole('super_admin');

export function requireSubjectScope(subjectIdParam = 'subjectId') {
  return async (req, res, next) => {
    if (!req.user || !req.user.id) {
      return next(new AppError('Authentication required', 401));
    }

    // Super admin bypasses scope checks
    if (req.user.role === 'super_admin') {
      return next();
    }

    // Students cannot access operator-scoped resources
    if (req.user.role === 'student') {
      return next(new AppError('Insufficient permissions for this operation', 403));
    }

    const subjectId = req.params[subjectIdParam] || req.body.subjectId;
    if (!subjectId) {
      return next(new AppError('Subject ID is required', 400));
    }

    const hasScope = await checkScope(req.user.id, subjectId);
    if (!hasScope) {
      return next(new AppError('You are not assigned to this subject', 403));
    }

    next();
  };
}

export function preventScopeEscalation(req, res, next) {
  if (!req.user || !req.user.id) {
    return next(new AppError('Authentication required', 401));
  }

  // Super admin can set any scope
  if (req.user.role === 'super_admin') {
    return next();
  }

  // Operators and students cannot modify role or scope fields
  const forbiddenFields = ['role', 'scope', 'subjectId'];
  for (const field of forbiddenFields) {
    if (req.body && req.body[field] !== undefined) {
      return next(
        new AppError(`Cannot modify ${field} via this endpoint`, 403)
      );
    }
  }

  next();
}

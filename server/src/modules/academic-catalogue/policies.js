import { AppError } from '../../shared/errors/AppError.js';

const WRITE_ROLES = ['super_admin', 'operator'];
const READ_ROLES = ['super_admin', 'operator', 'student'];

export function requireAuth(req, res, next) {
  if (!req.user || !req.user.id) {
    return next(new AppError('Authentication required', 401));
  }
  next();
}

export function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.id) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('Insufficient permissions for this operation', 403)
      );
    }
    next();
  };
}

export function requireWrite(req, res, next) {
  return requireRole(WRITE_ROLES)(req, res, next);
}

export function requireRead(req, res, next) {
  return requireRole(READ_ROLES)(req, res, next);
}

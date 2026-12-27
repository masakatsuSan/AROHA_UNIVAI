export function roleAwarePolicies() {
  const forbidden = (req, res, next, message = 'Insufficient permissions') => {
    const err = new Error(message);
    err.statusCode = 403;
    return next(err);
  };
  const unauthenticated = (req, res, next) => {
    if (!req.user) {
      const err = new Error('Authentication required');
      err.statusCode = 401;
      return next(err);
    }
    return next();
  };
  const allow = (req, res, next) => next();

  const requireStudent = (req, res, next) => {
    if (!req.user) {
      const err = new Error('Authentication required');
      err.statusCode = 401;
      return next(err);
    }
    if (req.user.role !== 'student') return forbidden(req, res, next);
    return next();
  };
  const requireOperator = (req, res, next) => {
    if (!req.user) {
      const err = new Error('Authentication required');
      err.statusCode = 401;
      return next(err);
    }
    if (req.user.role !== 'operator') return forbidden(req, res, next);
    return next();
  };
  const requireSuperAdmin = (req, res, next) => {
    if (!req.user) {
      const err = new Error('Authentication required');
      err.statusCode = 401;
      return next(err);
    }
    if (req.user.role !== 'super_admin') return forbidden(req, res, next);
    return next();
  };

  return {
    requireAuth: unauthenticated,
    optionalAuth: allow,
    requireRole: (...roles) => (req, res, next) => {
      if (!req.user) {
        const err = new Error('Authentication required');
        err.statusCode = 401;
        return next(err);
      }
      if (!roles.includes(req.user.role)) return forbidden(req, res, next);
      return next();
    },
    requireStudent,
    requireOperator,
    requireSuperAdmin,
    requireSubjectScope: () => allow,
    preventScopeEscalation: allow,
    requireRead: allow,
    requireWrite: allow,
  };
}
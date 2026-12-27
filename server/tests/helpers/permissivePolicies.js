export function permissivePolicies() {
  const allow = (req, res, next) => next();
  return {
    requireAuth: allow,
    optionalAuth: allow,
    requireRole: () => allow,
    requireStudent: allow,
    requireOperator: allow,
    requireSuperAdmin: allow,
    requireSubjectScope: () => allow,
    preventScopeEscalation: allow,
    requireRead: allow,
    requireWrite: allow,
  };
}
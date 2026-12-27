const PERMISSIONS_POLICY = 'sync-xhr=(), camera=(), microphone=(), geolocation=()';

export function permissionsPolicy(req, res, next) {
  res.setHeader('Permissions-Policy', PERMISSIONS_POLICY);
  next();
}
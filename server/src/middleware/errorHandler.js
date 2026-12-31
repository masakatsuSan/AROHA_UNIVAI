export function attachRequestId(req, res, next) {
  req.requestId = req.headers['x-request-id'] || `req_${Math.random().toString(36).slice(2, 12)}`;
  res.setHeader('X-Request-Id', req.requestId);
  next();
}

export function errorHandler(err, req, res, next) {
  const requestId = req.requestId || 'unknown';
  const errMsg = err?.message || '';
  const isDbOffline =
    err?.name === 'MongooseError' ||
    err?.name === 'MongoNetworkError' ||
    err?.name === 'MongoServerSelectionError' ||
    err?.name === 'MongoNotConnectedError' ||
    errMsg.includes('buffering timed out') ||
    errMsg.includes('before initial connection') ||
    errMsg.includes('Client must be connected');

  if (isDbOffline) {
    console.warn('[aroha] Database offline — returning fallback response for', req.method, req.path);
    if (req.path === '/api/v1/auth/me' || req.originalUrl?.startsWith('/api/v1/auth/me')) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Not authenticated',
          requestId,
          details: [],
        },
      });
    }
    if (req.method === 'GET') {
      const isList = req.path.endsWith('s') || req.path.endsWith('s/');
      return res.json({
        success: true,
        data: isList ? [] : {},
        requestId,
      });
    }
    return res.status(503).json({
      success: false,
      error: {
        code: 'DATABASE_OFFLINE',
        message: 'Service temporarily unavailable (database offline)',
        requestId,
        details: [],
      },
    });
  }

  const statusCode = err.statusCode || 500;
  const isOperational =
    err.isOperational !== undefined ? err.isOperational : statusCode < 500;
  const errorCode =
    err.errorCode || err.code || (statusCode === 500 ? 'INTERNAL_SERVER_ERROR' : 'ERROR');

  if (!isOperational || statusCode >= 500) {
    console.error(
      JSON.stringify({
        level: 'error',
        requestId,
        statusCode,
        message: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
      })
    );

    if (process.env.NODE_ENV !== 'production' && !isOperational) {
      console.error(err.stack);
    }
  } else if (errorCode !== 'MISSING_REFRESH_TOKEN') {
    console.warn(
      JSON.stringify({
        level: 'warn',
        requestId,
        method: req.method,
        path: req.originalUrl?.split('?')[0] || req.path,
        statusCode,
        code: errorCode,
        message: err.message,
        ...(Array.isArray(err.details) && err.details.length > 0 ? { details: err.details } : {}),
      })
    );
  }

  const message = isOperational ? err.message : 'Internal server error';

  return res.status(statusCode).json({
    success: false,
    error: {
      code: errorCode,
      message,
      requestId,
      details: err.details || [],
    },
  });
}

export function notFound(req, res, next) {
  return res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found',
      requestId: req.requestId,
      details: [],
    },
  });
}

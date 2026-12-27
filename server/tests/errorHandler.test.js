import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp, notFound, errorHandler } from '../src/app.js';
import { AppError } from '../src/shared/errors/AppError.js';

describe('structured error handler', () => {
  it('returns a shaped error response for an operational AppError', async () => {
    const app = createApp();
    app.get('/test-error', (_req, _res, next) => {
      next(new AppError('The selected topic does not belong to this chapter', 422));
    });
    app.use(notFound);
    app.use(errorHandler);

    const res = await request(app).get('/test-error');
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ERROR');
    expect(res.body.error.message).toBe('The selected topic does not belong to this chapter');
    expect(res.body.error.requestId).toBeTruthy();
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });

  it('masks unexpected 500 errors from the client', async () => {
    const app = createApp();
    app.get('/test-unexpected', (_req, _res, next) => {
      next(new Error('something broke'));
    });
    app.use(notFound);
    app.use(errorHandler);

    const res = await request(app).get('/test-unexpected');
    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    expect(res.body.error.message).toBe('Internal server error');
  });

  it('returns 404 for unknown routes', async () => {
    const app = createApp();
    app.use(notFound);
    app.use(errorHandler);
    const res = await request(app).get('/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error.message).toBe('Route not found');
  });
});

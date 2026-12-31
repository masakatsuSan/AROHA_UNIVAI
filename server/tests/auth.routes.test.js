import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../src/middleware/errorHandler.js';

const store = new Map();

vi.mock('../src/modules/auth/models.js', () => {
  function mockFindOne(query) {
    const found = Array.from(store.values()).find((d) => {
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) return false;
      }
      return true;
    }) || null;
    const promise = Promise.resolve(found);
    promise.lean = () => promise;
    return promise;
  }

  function mockFindById(id) {
    const promise = Promise.resolve(store.get(id) || null);
    promise.lean = () => promise;
    return promise;
  }

  function mockSave() {
    if (!this._id) this._id = `user-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    store.set(this._id, this);
    return this;
  }

  function mockFindOneAndUpdate(query, update) {
    const found = Array.from(store.values()).find((d) => {
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) return false;
      }
      return true;
    }) || null;
    if (found) {
      Object.assign(found, update);
    }
    return Promise.resolve(found);
  }

  function mockUpdateMany(query, update) {
    let count = 0;
    for (const [, d] of store) {
      let match = true;
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) { match = false; break; }
      }
      if (match) {
        Object.assign(d, update);
        count++;
      }
    }
    return Promise.resolve({ modifiedCount: count });
  }

  function MockUser(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `user-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.emailVerified = false;
  }
  MockUser.prototype.comparePassword = async function (candidatePassword) {
    return candidatePassword === 'correct-password';
  };
  MockUser.prototype.toSafeObject = function () {
    const obj = { ...this };
    delete obj.passwordHash;
    delete obj.emailVerificationToken;
    delete obj.passwordResetToken;
    return obj;
  };
  MockUser.findOne = mockFindOne;
  MockUser.findById = mockFindById;
  MockUser.prototype.save = mockSave;

  function MockSession(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  MockSession.findOne = mockFindOne;
  MockSession.findOneAndUpdate = mockFindOneAndUpdate;
  MockSession.updateMany = mockUpdateMany;
  MockSession.prototype.save = mockSave;

  function MockAdminAssignment(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `assignment-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  MockAdminAssignment.findOne = mockFindOne;
  MockAdminAssignment.find = function(query) {
    const found = Array.from(store.values()).filter((d) => {
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) return false;
      }
      return true;
    });
    return {
      sort: () => ({
        lean: () => Promise.resolve(found),
      }),
      lean: () => Promise.resolve(found),
    };
  };
  MockAdminAssignment.findOneAndUpdate = mockFindOneAndUpdate;
  MockAdminAssignment.updateMany = mockUpdateMany;
  MockAdminAssignment.prototype.save = mockSave;
  MockAdminAssignment.prototype.toSafeObject = function () {
    return { ...this };
  };

  function MockAuditLog(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `audit-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  MockAuditLog.prototype.save = mockSave;
  MockAuditLog.prototype.toSafeObject = function () {
    return { ...this };
  };

  return { User: MockUser, Session: MockSession, AdminAssignment: MockAdminAssignment, AuditLog: MockAuditLog };
});

vi.mock('bcrypt', () => ({
  hash: async () => 'hashed-password',
  compare: async () => true,
}));

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: (payload, secret, opts) => `token-${payload.sub}-${opts.expiresIn}`,
    verify: (token, secret) => {
      if (token.startsWith('token-')) {
        const parts = token.split('-');
        const role = parts[1] === 'admin' ? 'super_admin' : parts[1] === 'operator' ? 'operator' : 'student';
        return { sub: parts[2] || parts[1], role, type: 'access' };
      }
      throw new Error('Invalid token');
    },
  },
  sign: (payload, secret, opts) => `token-${payload.sub}-${opts.expiresIn}`,
  verify: (token, secret) => {
    if (token.startsWith('token-')) {
      const parts = token.split('-');
      const role = parts[1] === 'admin' ? 'super_admin' : parts[1] === 'operator' ? 'operator' : 'student';
      return { sub: parts[2] || parts[1], role, type: 'access' };
    }
    throw new Error('Invalid token');
  },
}));

vi.mock('express-rate-limit', () => ({
  rateLimit: () => (req, res, next) => next(),
}));

import { router } from '../src/modules/auth/index.js';

function buildApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use('/api/v1/auth', router);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  store.clear();
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('auth routes', () => {
  it('registers a new user', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'new@example.com', password: 'SecurePass123' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('new@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.verificationToken).toBeDefined();
  });

  it('rejects duplicate registration', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'dup@example.com', password: 'SecurePass123' });
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'dup@example.com', password: 'SecurePass123' });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid registration input', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'bad', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });

  it('logs in with correct credentials', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'login@example.com', password: 'correct-password' });
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'login@example.com', password: 'correct-password' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
  });

  it('rejects wrong password', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'login@example.com', password: 'correct-password' });
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'login@example.com', password: 'wrong-password' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('verifies email with token', async () => {
    const app = buildApp();
    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'verify@example.com', password: 'correct-password' });
    const res = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token: reg.body.data.verificationToken });
    expect(res.status).toBe(200);
    expect(res.body.data.user.emailVerified).toBe(true);
  });

  it('rejects invalid verification token', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token: 'invalid-token' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('resends verification email', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'resend@example.com', password: 'correct-password' });
    const res = await request(app)
      .post('/api/v1/auth/resend-verification')
      .send({ email: 'resend@example.com' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('starts password reset', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'reset@example.com', password: 'correct-password' });
    const res = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'reset@example.com' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.resetToken).toBeDefined();
  });

  it('resets password with token', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'reset2@example.com', password: 'correct-password' });
    const forgot = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'reset2@example.com' });
    const res = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: forgot.body.data.resetToken, password: 'NewPass123!' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('rejects invalid reset token', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: 'invalid-token', password: 'NewPass123!' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  describe('assignment routes', () => {
    const validOperatorId = '000000000000000000000002';
    const validSubjectId = '000000000000000000000001';

    it('super_admin can create an assignment', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/assignments')
        .set('Authorization', 'Bearer token-admin-001-subject-001')
        .send({ operatorId: validOperatorId, subjectId: validSubjectId });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it('operator cannot create assignments (403)', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/assignments')
        .set('Authorization', 'Bearer token-operator-001-subject-001')
        .send({ operatorId: validOperatorId, subjectId: validSubjectId });
      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('student cannot create assignments (403)', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/assignments')
        .set('Authorization', 'Bearer token-student-001-subject-001')
        .send({ operatorId: validOperatorId, subjectId: validSubjectId });
      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('rejects missing subjectId (400)', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/assignments')
        .set('Authorization', 'Bearer token-admin-001-subject-001')
        .send({});
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('super_admin can list own assignments', async () => {
      const app = buildApp();
      await request(app)
        .post('/api/v1/auth/assignments')
        .set('Authorization', 'Bearer token-admin-001-subject-001')
        .send({ operatorId: validOperatorId, subjectId: validSubjectId });
      const res = await request(app)
        .get('/api/v1/auth/assignments')
        .set('Authorization', 'Bearer token-admin-001-subject-001');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.assignments)).toBe(true);
    });

    it('super_admin can revoke an assignment', async () => {
      const app = buildApp();
      await request(app)
        .post('/api/v1/auth/assignments')
        .set('Authorization', 'Bearer token-admin-001-subject-001')
        .send({ operatorId: validOperatorId, subjectId: validSubjectId });
      const res = await request(app)
        .delete(`/api/v1/auth/assignments/${validOperatorId}/${validSubjectId}`)
        .set('Authorization', 'Bearer token-admin-001-subject-001');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('super_admin can list assignments for a subject', async () => {
      const app = buildApp();
      await request(app)
        .post('/api/v1/auth/assignments')
        .set('Authorization', 'Bearer token-admin-001-subject-001')
        .send({ operatorId: validOperatorId, subjectId: validSubjectId });
      const res = await request(app)
        .get(`/api/v1/auth/assignments/subject/${validSubjectId}`)
        .set('Authorization', 'Bearer token-admin-001-subject-001');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('operator cannot revoke assignments (403)', async () => {
      const app = buildApp();
      const res = await request(app)
        .delete('/api/v1/auth/assignments/subject-001')
        .set('Authorization', 'Bearer token-operator-001-subject-001');
      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('unauthenticated request is rejected (401)', async () => {
      const app = buildApp();
      const res = await request(app)
        .get('/api/v1/auth/assignments');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});

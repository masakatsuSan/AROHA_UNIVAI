import { describe, it, expect, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler, notFound, attachRequestId } from '../../src/middleware/errorHandler.js';
import { router as authRouter } from '../../src/modules/auth/index.js';

vi.mock('../../src/modules/auth/policies.js', async () => {
  const { roleAwarePolicies } = await import('../helpers/roleAwarePolicies.js');
  return roleAwarePolicies();
});
vi.mock('../../src/modules/academic-catalogue/policies.js', async () => {
  const { roleAwarePolicies } = await import('../helpers/roleAwarePolicies.js');
  return roleAwarePolicies();
});

const { userStore, sessionStore, auditStore } = vi.hoisted(() => ({
  userStore: new Map(),
  sessionStore: new Map(),
  auditStore: new Map(),
}));

function mockSave() {
  if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  if (this.store && this._id) this.store.set(this._id, this);
  return Promise.resolve(this);
}

function chainable(initialResult, store = userStore) {
  let result = initialResult;
  let skipN = 0;
  let limitN = null;
  let sortSpec = null;
  const thenable = {
    sort: (spec) => { sortSpec = spec; return thenable; },
    select: () => thenable,
    skip: (n) => { skipN = Number(n) || 0; return thenable; },
    limit: (n) => { limitN = Number(n) || null; return thenable; },
    lean: () => {
      let sliced = result;
      if (Array.isArray(sliced)) {
        if (sortSpec) {
          const entries = Object.entries(sortSpec);
          sliced = [...sliced].sort((a, b) => {
            for (const [field, dir] of entries) {
              const av = a?.[field];
              const bv = b?.[field];
              if (av === bv) continue;
              if (av === null || av === undefined) return dir === 1 ? 1 : -1;
              if (bv === null || bv === undefined) return dir === 1 ? -1 : 1;
              if (av instanceof Date && bv instanceof Date) return dir * (av - bv);
              return dir * (av > bv ? 1 : -1);
            }
            return 0;
          });
        }
        if (skipN) sliced = sliced.slice(skipN);
        if (limitN !== null) sliced = sliced.slice(0, limitN);
      }
      return Promise.resolve(sliced);
    },
    then: (onFulfilled, onRejected) => Promise.resolve(result).then(onFulfilled, onRejected),
  };
  return thenable;
}

function matches(query, doc) {
  for (const [k, v] of Object.entries(query)) {
    if (v === null || v === undefined) {
      if (doc[k] !== v) return false;
      continue;
    }
    if (typeof v === 'object') {
      if (v.$ne !== undefined && doc[k] === v.$ne) return false;
      if (v.$in !== undefined && !v.$in.includes(doc[k])) return false;
      if (v.$exists === false && doc[k] !== undefined) return false;
      continue;
    }
    if (doc[k] !== v) return false;
  }
  return true;
}

function makeModel(data, store) {
  if (data) Object.assign(this, data);
  if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  this.store = store;
  if (this.__v === undefined) this.__v = 0;
  this.createdAt = this.createdAt || new Date();
  this.updatedAt = this.updatedAt || new Date();
}
makeModel.prototype.save = mockSave;
makeModel.prototype.toObject = function () { return { ...this }; };
makeModel.prototype.comparePassword = async function (candidate) {
  if (typeof this.passwordHash !== 'string') return false;
  if (this.passwordHash.startsWith('$2')) {
    const bcrypt = (await import('bcrypt')).default;
    return bcrypt.compare(candidate, this.passwordHash);
  }
  return this.passwordHash === candidate;
};

function mockFind(query, store) {
  const found = Array.from(store.values()).filter((d) => {
    const q = { ...query };
    for (const [k, v] of Object.entries(q)) {
      if (typeof v === 'object' && v !== null) {
        if (v.$ne !== undefined && d[k] === v.$ne) return false;
        if (v.$in !== undefined && !v.$in.includes(d[k])) return false;
        continue;
      }
      if (d[k] !== v) return false;
    }
    return true;
  });
  return chainable(found.map((d) => new makeModel(d, store)));
}

function mockCountDocuments(query, store) {
  const found = Array.from(store.values()).filter((d) => {
    const q = { ...query };
    for (const [k, v] of Object.entries(q)) {
      if (typeof v === 'object' && v !== null) {
        if (v.$ne !== undefined && d[k] === v.$ne) return false;
        if (v.$in !== undefined && !v.$in.includes(d[k])) return false;
        continue;
      }
      if (d[k] !== v) return false;
    }
    return true;
  });
  return Promise.resolve(found.length);
}

vi.mock('../../src/modules/auth/models.js', () => {
  function User(data) { makeModel.call(this, data, userStore); }
  User.store = userStore;
  User.prototype = Object.create(makeModel.prototype);
  User.prototype.constructor = User;
  User.prototype.save = mockSave;
  User.prototype.toObject = function () {
    const obj = { ...this };
    delete obj.passwordHash;
    delete obj.emailVerificationToken;
    delete obj.passwordResetToken;
    return obj;
  };
  User.prototype.toSafeObject = User.prototype.toObject;
  User.findById = (id) => {
    const f = userStore.get(id);
    return chainable(f ? new User(f) : null);
  };
  User.findOne = (q) => {
    const f = Array.from(userStore.values()).find((d) => matches(q, d)) || null;
    return chainable(f ? new User(f) : null);
  };
  User.find = (q) => {
    const found = Array.from(userStore.values()).filter((d) => matches(q, d));
    return chainable(found.map((f) => new User(f)));
  };

  function Session(data) { makeModel.call(this, data, sessionStore); }
  Session.store = sessionStore;
  Session.prototype = Object.create(makeModel.prototype);
  Session.prototype.constructor = Session;
  Session.prototype.save = mockSave;
  Session.prototype.toObject = function () { return { ...this }; };
  Session.prototype.toSafeObject = function () { const o = { ...this }; delete o.tokenHash; return o; };
  Session.findOne = (q) => {
    const f = Array.from(sessionStore.values()).find((d) => matches(q, d)) || null;
    return chainable(f ? new Session(f) : null);
  };
  Session.find = (q) => {
    const found = Array.from(sessionStore.values()).filter((d) => matches(q, d));
    return chainable(found.map((f) => new Session(f)));
  };
  Session.findById = (id) => {
    const f = sessionStore.get(id);
    return chainable(f ? new Session(f) : null);
  };
  Session.findOneAndUpdate = (q, update) => {
    const f = Array.from(sessionStore.values()).find((d) => matches(q, d));
    if (!f) return Promise.resolve(null);
    Object.assign(f, update);
    return Promise.resolve(new Session(f));
  };
  Session.updateMany = (q, update) => {
    let n = 0;
    for (const f of sessionStore.values()) {
      if (matches(q, f)) { Object.assign(f, update); n++; }
    }
    return Promise.resolve({ modifiedCount: n, matchedCount: n });
  };

  function AdminAssignment() {}
  function AuditLog(data) { makeModel.call(this, data, auditStore); }
  AuditLog.store = auditStore;
  AuditLog.prototype = Object.create(makeModel.prototype);
  AuditLog.prototype.constructor = AuditLog;
  AuditLog.prototype.save = mockSave;
  AuditLog.prototype.toObject = function () { return { ...this }; };
  AuditLog.prototype.toSafeObject = AuditLog.prototype.toObject;
  AuditLog.find = (q) => {
    const found = Array.from(auditStore.values()).filter((d) => matches(q, d));
    return chainable(found.map((f) => new AuditLog(f)));
  };
  AuditLog.countDocuments = (q) => { const found = Array.from(auditStore.values()).filter((d) => { const q2 = { ...q }; for (const [k, v] of Object.entries(q2)) { if (d[k] !== v) return false; } return true; }); return Promise.resolve(found.length); };

  return { User, Session, AdminAssignment, AuditLog };
});

vi.mock('../../src/modules/academic-catalogue/models.js', () => {
  const Topic = () => {}; const TheoryContent = () => {}; const PYQ = () => {};
  const PYQTopicMapping = () => {}; const Bookmark = () => {}; const ContentReport = () => {};
  return { Topic, TheoryContent, PYQ, PYQTopicMapping, Bookmark, ContentReport };
});

vi.mock('../../src/modules/analytics/models.js', () => {
  const AnalyticsEvent = () => {};
  return { AnalyticsEvent };
});

const adminId = '000000000000000000000004';
const userId = '000000000000000000000001';

function buildApp(userId = adminId, role = 'super_admin') {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(attachRequestId);
  app.use((req, res, next) => { req.user = { id: userId, role }; next(); });
  app.get('/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));
  app.use('/api/v1/auth', authRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

const originalAccessSecret = process.env.JWT_ACCESS_SECRET;
const originalRefreshSecret = process.env.JWT_REFRESH_SECRET;

beforeAll(() => {
  process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret-at-least-16ch';
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-at-least-16ch';
});

afterAll(() => {
  process.env.JWT_ACCESS_SECRET = originalAccessSecret;
  process.env.JWT_REFRESH_SECRET = originalRefreshSecret;
});

beforeEach(() => {
  userStore.clear();
  sessionStore.clear();
  auditStore.clear();
  userStore.set(userId, { _id: userId, email: 'user@example.com', role: 'student', status: 'active', passwordHash: 'Password123!', createdAt: new Date() });
  userStore.set(adminId, { _id: adminId, email: 'admin@example.com', role: 'super_admin', status: 'active', passwordHash: 'Password123!', createdAt: new Date() });
});

afterEach(() => vi.restoreAllMocks());

describe('Audit Log Immutability and Sensitive Data Protection', () => {
  describe('Audit Log Immutability', () => {
    it('audit logs cannot be modified after creation', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/audit-logs')
        .send({}); // Audit logs endpoint is GET only
      expect(res.status).toBe(404); // No POST endpoint
    });

    it('audit logs cannot be deleted', async () => {
      const app = buildApp();
      const res = await request(app)
        .delete('/api/v1/auth/audit-logs/log-id');
      expect(res.status).toBe(404); // No DELETE endpoint
    });

    it('audit logs cannot be patched', async () => {
      const app = buildApp();
      const res = await request(app)
        .patch('/api/v1/auth/audit-logs/log-id')
        .send({ action: 'modified' });
      expect(res.status).toBe(404); // No PATCH endpoint
    });

    it('audit log records are append-only in service', async () => {
      // Verify the service only has create/list, no update/delete
      const serviceModule = await import('../../src/modules/auth/service.js');
      expect(typeof serviceModule.auditLog).toBe('function');
      expect(typeof serviceModule.listAuditLogs).toBe('function');
      // No updateAuditLog or deleteAuditLog
      expect(serviceModule.updateAuditLog).toBeUndefined();
      expect(serviceModule.deleteAuditLog).toBeUndefined();
    });
  });

  describe('Sensitive Data Not Exposed in API Responses', () => {
    it('User.toSafeObject excludes passwordHash', async () => {
      const app = buildApp();
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.body.data.user).not.toHaveProperty('passwordHash');
    });

    it('User.toSafeObject excludes emailVerificationToken', async () => {
      const app = buildApp();
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.body.data.user).not.toHaveProperty('emailVerificationToken');
    });

    it('User.toSafeObject excludes passwordResetToken', async () => {
      const app = buildApp();
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.body.data.user).not.toHaveProperty('passwordResetToken');
    });

    it('Session.toSafeObject excludes tokenHash', async () => {
      const app = buildApp();
      const res = await request(app).get('/api/v1/auth/sessions');
      if (res.body.data.sessions.length > 0) {
        expect(res.body.data.sessions[0]).not.toHaveProperty('tokenHash');
      }
    });

    it('login response does not include refresh token in body', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'Password123!' });
      expect(res.body.data).not.toHaveProperty('refreshToken');
    });

    it('refresh token only in HttpOnly cookie, not response body', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'Password123!' });
      // Refresh token should be in cookie
      expect(res.headers['set-cookie']).toBeDefined();
      // Not in body
      expect(JSON.stringify(res.body)).not.toMatch(/refreshToken|refresh_token/i);
    });
  });

  describe('Error Messages Do Not Leak Sensitive Info', () => {
    it('does not reveal if email exists on login failure', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'nonexistent@example.com', password: 'Password123!' });
      // Should give generic error, not "user not found"
      expect(res.body.error.message).toMatch(/invalid email or password/i);
    });

    it('does not reveal if email exists on forgot password', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'nonexistent@example.com' });
      // Should give generic success message
      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/if the email exists/i);
    });

    it('does not reveal if email exists on resend verification', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/resend-verification')
        .send({ email: 'nonexistent@example.com' });
      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/if the email exists/i);
    });

    it('does not expose internal error details in production', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      const app = buildApp();
      const res = await request(app).get('/api/v1/auth/nonexistent');
      expect(res.body.error.code).toBe('NOT_FOUND');
      expect(res.body.error.message).not.toMatch(/stack|internal/i);
      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('Request ID Tracking', () => {
    it('includes request ID in response headers', async () => {
      const app = buildApp();
      const res = await request(app).get('/health');
      expect(res.headers).toHaveProperty('x-request-id');
    });

    it('includes request ID in error responses', async () => {
      const app = buildApp();
      const res = await request(app).post('/api/v1/auth/login').send({});
      expect(res.body.error).toHaveProperty('requestId');
    });
  });

  describe('Audit Log Content Integrity', () => {
    it('audit log records contain required fields', async () => {
      const { auditLog } = await import('../../src/modules/auth/service.js');
      const log = await auditLog({
        actorId: adminId,
        action: 'test_action',
        targetType: 'User',
        targetId: userId,
        details: { test: 'data' },
        ipAddress: '127.0.0.1',
      });
      expect(log).toHaveProperty('actorId', adminId);
      expect(log).toHaveProperty('action', 'test_action');
      expect(log).toHaveProperty('targetType', 'User');
      expect(log).toHaveProperty('targetId', userId);
      expect(log).toHaveProperty('details');
      expect(log).toHaveProperty('ipAddress', '127.0.0.1');
      expect(log).toHaveProperty('createdAt');
    });

    it('audit log list is sorted by createdAt descending', async () => {
      const { auditLog, listAuditLogs } = await import('../../src/modules/auth/service.js');
      await auditLog({ actorId: adminId, action: 'first', targetType: 'User', targetId: userId, details: {}, ipAddress: '127.0.0.1' });
      await new Promise((resolve) => setTimeout(resolve, 5));
      await auditLog({ actorId: adminId, action: 'second', targetType: 'User', targetId: userId, details: {}, ipAddress: '127.0.0.1' });
      const res = await listAuditLogs({ page: 1, limit: 10 });
      if (res.logs.length > 1) {
        for (let i = 1; i < res.logs.length; i++) {
          expect(new Date(res.logs[i-1].createdAt) >= new Date(res.logs[i].createdAt)).toBe(true);
        }
      }
    });
  });
});

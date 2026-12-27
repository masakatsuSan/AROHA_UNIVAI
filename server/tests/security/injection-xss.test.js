import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import helmet from 'helmet';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { permissionsPolicy } from '../../src/middleware/securityHeaders.js';
import { router as authRouter } from '../../src/modules/auth/index.js';
import { router as catalogueRouter } from '../../src/modules/academic-catalogue/index.js';

vi.mock('../../src/modules/auth/policies.js', async () => {
  const { roleAwarePolicies } = await import('../helpers/roleAwarePolicies.js');
  return roleAwarePolicies();
});
vi.mock('../../src/modules/academic-catalogue/policies.js', async () => {
  const { roleAwarePolicies } = await import('../helpers/roleAwarePolicies.js');
  return roleAwarePolicies();
});

const { userStore, sessionStore } = vi.hoisted(() => ({
  userStore: new Map(),
  sessionStore: new Map(),
}));

function mockSave() {
  if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return Promise.resolve(this);
}

function chainable(initialResult, store = userStore) {
  let result = initialResult;
  let skipN = 0;
  let limitN = null;
  const thenable = {
    sort: () => thenable,
    skip: (n) => { skipN = Number(n) || 0; return thenable; },
    limit: (n) => { limitN = Number(n) || null; return thenable; },
    lean: () => {
      let sliced = result;
      if (skipN) sliced = sliced.slice(skipN);
      if (limitN !== null) sliced = sliced.slice(0, limitN);
      return Promise.resolve(sliced);
    },
  };
  return thenable;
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

function mockFindOne(query, store) {
  const found = Array.from(store.values()).find((d) => {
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
  }) || null;
  if (!found) return chainable(null);
  const doc = new makeModel(found, store);
  return chainable(doc);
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
  User.findById = (id) => { const f = userStore.get(id); if (!f) return chainable(null); const d = new User(f); return chainable(d); };
  User.findOne = (q) => { const found = Array.from(userStore.values()).find((d) => { const q2 = { ...q }; for (const [k, v] of Object.entries(q2)) { if (d[k] !== v) return false; } return true; }) || null; if (!found) return chainable(null); return chainable(new User(found)); };
  User.find = (q) => mockFind(q, userStore);

  function Session(data) { makeModel.call(this, data, sessionStore); }
  Session.store = sessionStore;
  Session.prototype = Object.create(makeModel.prototype);
  Session.prototype.constructor = Session;
  Session.prototype.save = mockSave;
  Session.prototype.toObject = function () { return { ...this }; };
  Session.prototype.toSafeObject = function () { const o = { ...this }; delete o.tokenHash; return o; };
  Session.findOne = (q) => { const found = Array.from(sessionStore.values()).find((d) => { const q2 = { ...q }; for (const [k, v] of Object.entries(q2)) { if (d[k] !== v) return false; } return true; }) || null; if (!found) return chainable(null); return chainable(new Session(found)); };
  Session.find = (q) => mockFind(q, sessionStore);

  function AdminAssignment(data) { makeModel.call(this, data, new Map()); }
  AdminAssignment.prototype = Object.create(makeModel.prototype);
  AdminAssignment.prototype.constructor = AdminAssignment;
  AdminAssignment.prototype.save = mockSave;
  AdminAssignment.prototype.toObject = function () { return { ...this }; };
  AdminAssignment.findOne = () => chainable(null);
  AdminAssignment.find = () => chainable([]);

  function AuditLog(data) { makeModel.call(this, data, new Map()); }
  AuditLog.prototype = Object.create(makeModel.prototype);
  AuditLog.prototype.constructor = AuditLog;
  AuditLog.prototype.save = mockSave;
  AuditLog.prototype.toObject = function () { return { ...this }; };
  AuditLog.find = () => chainable([]);
  AuditLog.countDocuments = () => Promise.resolve(0);

  return { User, Session, AdminAssignment, AuditLog };
});

vi.mock('../../src/modules/academic-catalogue/models.js', async () => {
  const { catalogueModelStubs } = await import('../helpers/catalogueModels.js');
  return catalogueModelStubs();
});

vi.mock('../../src/modules/analytics/models.js', () => {
  const AnalyticsEvent = () => {};
  return { AnalyticsEvent };
});

const userId = '000000000000000000000001';

function buildApp(role = 'super_admin') {
  const app = express();
  app.use(helmet());
  app.use(permissionsPolicy);
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => { req.user = { id: userId, role }; next(); });
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/catalogue', catalogueRouter);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  userStore.clear();
  sessionStore.clear();
  userStore.set(userId, { _id: userId, email: 'admin@example.com', role: 'super_admin', status: 'active', passwordHash: 'h', createdAt: new Date() });
});

afterEach(() => vi.restoreAllMocks());

describe('Injection and XSS Protection', () => {
  describe('NoSQL Injection Prevention', () => {
    it('rejects MongoDB operator injection in register email', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({ email: { $ne: null }, password: 'Password123!' });
      expect(res.status).toBe(400);
    });

    it('rejects MongoDB operator injection in login email', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: { $gt: '' }, password: 'Password123!' });
      expect(res.status).toBe(400);
    });

    it('rejects MongoDB operator injection in catalogue queries', async () => {
      const app = buildApp();
      const res = await request(app)
        .get('/api/v1/catalogue/Subject?title[$ne]=null');
      expect([400, 401, 403, 500]).toContain(res.status);
    });
  });

  describe('XSS Payload Rejection in Content', () => {
    const xssPayloads = [
      '<script>alert(1)</script>',
      '<img src=x onerror=alert(1)>',
      'javascript:alert(1)',
      '<svg onload=alert(1)>',
      '<iframe src="javascript:alert(1)"></iframe>',
      '"><script>alert(1)</script>',
      "'><script>alert(1)</script>",
      '<body onload=alert(1)>',
      '<input autofocus onfocus=alert(1)>',
      '<details open ontoggle=alert(1)>',
    ];

    for (const payload of xssPayloads) {
      it(`rejects XSS payload in theory content blocks: ${payload.slice(0, 30)}...`, async () => {
        const app = buildApp();
        const res = await request(app)
          .post('/api/v1/catalogue/theory/topic-1')
          .send({ blocks: [{ type: 'concept', content: payload, order: 0 }] });
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      });
    }

    it('rejects XSS in PYQ question text', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/catalogue/pyqs')
        .send({ questionText: '<script>alert(1)</script>', parts: [], marks: 5, year: 2024 });
      expect(res.status).toBe(400);
    });

    it('rejects XSS in content report description', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/catalogue/content-reports')
        .send({ entityType: 'topic', entityId: 't1', reason: 'error', description: '<script>alert(1)</script>' });
      expect(res.status).toBe(400);
    });

    it('rejects event handlers in theory content', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/catalogue/theory/topic-1')
        .send({ blocks: [{ type: 'concept', content: '<div onclick="alert(1)">Click</div>', order: 0 }] });
      expect(res.status).toBe(400);
    });
  });

  describe('SQL Injection (not applicable to MongoDB but testing query param sanitization)', () => {
    it('handles SQL-like payloads in query params safely', async () => {
      const app = buildApp();
      const res = await request(app)
        .get('/api/v1/catalogue/Subject?search=test%27%20OR%201%3D1');
      // Should not crash, may return 401/403/empty results
      expect([200, 401, 403, 400]).toContain(res.status);
    });
  });

  describe('Content Security Policy Headers', () => {
    it('helmet sets CSP headers', async () => {
      const app = buildApp();
      const res = await request(app).get('/health');
      expect(res.headers).toHaveProperty('content-security-policy');
    });

    it('helmet sets X-Content-Type-Options', async () => {
      const app = buildApp();
      const res = await request(app).get('/health');
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    });

    it('helmet sets X-Frame-Options', async () => {
      const app = buildApp();
      const res = await request(app).get('/health');
      expect(res.headers['x-frame-options']).toBeDefined();
    });
  });
});

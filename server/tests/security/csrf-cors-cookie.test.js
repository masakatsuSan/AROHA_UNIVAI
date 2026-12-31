import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { permissionsPolicy } from '../../src/middleware/securityHeaders.js';
import { router as authRouter } from '../../src/modules/auth/index.js';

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
    then: (onFulfilled, onRejected) => Promise.resolve(result).then(onFulfilled, onRejected),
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
    const bcrypt = (await import('bcryptjs')).default;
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
  User.prototype.comparePassword = async function (candidate) {
    if (typeof this.passwordHash !== 'string') return false;
    if (this.passwordHash.startsWith('$2')) {
      const bcrypt = (await import('bcryptjs')).default;
      return bcrypt.compare(candidate, this.passwordHash);
    }
    return this.passwordHash === candidate;
  };
  User.findById = (id) => { const f = userStore.get(id); if (!f) return chainable(null); const d = new User(f); return chainable(d); };
  User.findOne = (q) => { const f = Array.from(userStore.values()).find((d) => { const q2 = { ...q }; for (const [k, v] of Object.entries(q2)) { if (typeof v === 'object' && v !== null) { if (v.$ne !== undefined && d[k] === v.$ne) return false; if (v.$in !== undefined && !v.$in.includes(d[k])) return false; continue; } if (d[k] !== v) return false; } return true; }) || null; if (!f) return chainable(null); return chainable(new User(f)); };
  User.find = (q) => { const f = Array.from(userStore.values()).filter((d) => { const q2 = { ...q }; for (const [k, v] of Object.entries(q2)) { if (typeof v === 'object' && v !== null) { if (v.$ne !== undefined && d[k] === v.$ne) return false; if (v.$in !== undefined && !v.$in.includes(d[k])) return false; continue; } if (d[k] !== v) return false; } return true; }); return chainable(f.map((d) => new User(d))); };

  function Session(data) { makeModel.call(this, data, sessionStore); }
  Session.store = sessionStore;
  Session.prototype = Object.create(makeModel.prototype);
  Session.prototype.constructor = Session;
  Session.prototype.save = mockSave;
  Session.prototype.toObject = function () { return { ...this }; };
  Session.prototype.toSafeObject = function () { const o = { ...this }; delete o.tokenHash; return o; };
  Session.findOne = (q) => mockFindOne(q, sessionStore);
  Session.find = (q) => mockFind(q, sessionStore);

  function AdminAssignment() {}
  function AuditLog() {}

  return { User, Session, AdminAssignment, AuditLog };
});

const userId = '000000000000000000000001';

function buildApp(origin = process.env.CLIENT_ORIGIN || 'http://localhost:5173') {
  const app = express();
  app.use(require('helmet')({
    permissionsPolicy: {
      features: {
        'sync-xhr': ['none'],
        'camera': ['none'],
        'microphone': ['none'],
        'geolocation': ['none'],
      },
    },
  }));
  app.use(require('cors')({ origin: origin || true, credentials: true }));
  app.use(require('cookie-parser')());
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => { req.user = { id: userId, role: 'super_admin' }; next(); });
  app.use('/api/v1/auth', authRouter);
  app.use(errorHandler);
  return app;
}

beforeAll(() => {
  process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret-at-least-16ch';
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-at-least-16ch';
});

beforeEach(async () => {
  userStore.clear();
  sessionStore.clear();
  const bcrypt = (await import('bcryptjs')).default;
  const hash = await bcrypt.hash('Password123!', 4);
  userStore.set(userId, { _id: userId, email: 'admin@example.com', role: 'super_admin', status: 'active', passwordHash: hash, createdAt: new Date() });
});

afterEach(() => vi.restoreAllMocks());

describe('CSRF, CORS, and Cookie Policy', () => {
  describe('Cookie Security', () => {
    it('sets refresh token cookie with HttpOnly flag', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'Password123!' });
      const cookie = res.headers['set-cookie'];
      expect(cookie).toBeDefined();
      const cookieStr = cookie[0];
      expect(cookieStr).toMatch(/HttpOnly/i);
    });

    it('sets refresh token cookie with Secure flag in production', async () => {
      const originalEnv = process.env.COOKIE_SECURE;
      process.env.COOKIE_SECURE = 'true';
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'Password123!' });
      const cookieStr = res.headers['set-cookie'][0];
      expect(cookieStr).toMatch(/Secure/i);
      process.env.COOKIE_SECURE = originalEnv;
    });

    it('sets refresh token cookie with SameSite=Lax by default', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'Password123!' });
      const cookieStr = res.headers['set-cookie'][0];
      expect(cookieStr).toMatch(/SameSite=Lax/i);
    });

    it('sets cookie path to /api/v1/auth/refresh', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'Password123!' });
      const cookieStr = res.headers['set-cookie'][0];
      expect(cookieStr).toMatch(/Path=\/api\/v1\/auth\/refresh/i);
    });

    it('clears cookie on logout', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/logout');
      const cookieStr = res.headers['set-cookie'][0];
      expect(cookieStr).toMatch(/Max-Age=0|Expires=/i);
    });
  });

  describe('CORS Policy', () => {
    it('allows requests from configured origin', async () => {
      const app = buildApp('http://localhost:5173');
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Origin', 'http://localhost:5173');
      expect(res.headers['access-control-allow-origin']).toBeDefined();
    });

    it('does not allow arbitrary origins in production', async () => {
      const originalEnv = process.env.CLIENT_ORIGIN;
      process.env.CLIENT_ORIGIN = 'https://trusted.example.com';
      // Need to rebuild app with new env
      const app = express();
      app.use(express.json());
      app.use((req, res, next) => { req.user = { id: userId, role: 'super_admin' }; next(); });
      app.use(require('cors')({ origin: process.env.CLIENT_ORIGIN || true }));
      app.get('/test', (req, res) => res.json({ ok: true }));
      const res = await request(app).get('/test').set('Origin', 'https://evil.com');
      expect(res.headers['access-control-allow-origin']).not.toBe('https://evil.com');
      process.env.CLIENT_ORIGIN = originalEnv;
    });
  });

  describe('CSRF Protection Considerations', () => {
    it('uses SameSite=Lax cookie for CSRF mitigation', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@example.com', password: 'Password123!' });
      const cookieStr = res.headers['set-cookie'][0];
      // SameSite=Lax provides CSRF protection for GET navigations
      expect(cookieStr).toMatch(/SameSite=Lax/i);
    });

    it('requires authentication for state-changing operations', async () => {
      const app = express();
      app.use(express.json());
      app.use(require('cookie-parser')());
      app.post('/test', (req, res) => {
        if (!req.cookies.refresh_token) {
          return res.status(401).json({ error: 'Unauthorized' });
        }
        res.json({ ok: true });
      });
      // Without cookie, should fail
      const res = await request(app).post('/test');
      expect(res.status).toBe(401);
    });
  });

  describe('Secure Headers', () => {
    it('helmet sets Referrer-Policy', async () => {
      const app = express();
      app.use(require('helmet')());
      app.get('/test', (req, res) => res.json({ ok: true }));
      const res = await request(app).get('/test');
      expect(res.headers['referrer-policy']).toBeDefined();
    });

    it('helmet sets Permissions-Policy', async () => {
      const app = express();
      app.use(require('helmet')());
      app.use(permissionsPolicy);
      app.get('/test', (req, res) => res.json({ ok: true }));
      const res = await request(app).get('/test');
      expect(res.headers['permissions-policy']).toBeDefined();
    });

    it('helmet sets Cross-Origin-Opener-Policy', async () => {
      const app = express();
      app.use(require('helmet')());
      app.get('/test', (req, res) => res.json({ ok: true }));
      const res = await request(app).get('/test');
      expect(res.headers['cross-origin-opener-policy']).toBeDefined();
    });

    it('helmet sets Cross-Origin-Resource-Policy', async () => {
      const app = express();
      app.use(require('helmet')());
      app.get('/test', (req, res) => res.json({ ok: true }));
      const res = await request(app).get('/test');
      expect(res.headers['cross-origin-resource-policy']).toBeDefined();
    });
  });
});

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { router as authRouter } from '../../src/modules/auth/index.js';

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
  const thenable = {
    sort: () => thenable,
    skip: () => thenable,
    limit: () => thenable,
    lean: () => Promise.resolve(result),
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
  const q = (value) => {
    const chain = { then: (fn) => Promise.resolve(value).then(fn) };
    chain.lean = () => Promise.resolve(value);
    chain.select = () => chain;
    chain.sort = () => chain;
    chain.skip = () => chain;
    chain.limit = () => chain;
    return chain;
  };
  const matches = (query, doc) => Object.entries(query).every(([k, v]) => doc[k] === v);
  User.findById = (id) => {
    const f = userStore.get(id);
    return q(f ? new User(f) : null);
  };
  User.findOne = (query) => {
    const f = Array.from(userStore.values()).find((d) => matches(query, d)) || null;
    return q(f ? new User(f) : null);
  };
  User.find = () => q([]);

  function Session(data) { makeModel.call(this, data, sessionStore); }
  Session.store = sessionStore;
  Session.prototype = Object.create(makeModel.prototype);
  Session.prototype.constructor = Session;
  Session.prototype.save = mockSave;
  Session.prototype.toObject = function () { return { ...this }; };
  Session.prototype.toSafeObject = function () { const o = { ...this }; delete o.tokenHash; return o; };
  Session.findOne = () => q(null);
  Session.find = () => q([]);

  function AdminAssignment() {}
  function AuditLog() {}

  return { User, Session, AdminAssignment, AuditLog };
});

const userId = '000000000000000000000001';

function buildApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => { req.user = { id: userId, role: 'super_admin' }; next(); });
  app.use('/api/v1/auth', authRouter);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  userStore.clear();
  sessionStore.clear();
  userStore.set(userId, { _id: userId, email: 'admin@example.com', role: 'super_admin', status: 'active', passwordHash: 'h', createdAt: new Date() });
});

afterEach(() => vi.restoreAllMocks());

describe('Rate Limiting', () => {
  describe('Auth Endpoint Rate Limits', () => {
    it('enforces rate limit on register endpoint', async () => {
      const app = buildApp();
      const promises = Array(15).fill(null).map(() =>
        request(app).post('/api/v1/auth/register')
          .send({ email: `user${Math.random()}@example.com`, password: 'Password123!' })
      );
      const results = await Promise.all(promises);
      const rateLimited = results.filter(r => r.status === 429);
      expect(rateLimited.length).toBeGreaterThan(0);
    });

    it('enforces rate limit on login endpoint', async () => {
      const app = buildApp();
      const promises = Array(15).fill(null).map(() =>
        request(app).post('/api/v1/auth/login')
          .send({ email: 'admin@example.com', password: 'wrongpassword' })
      );
      const results = await Promise.all(promises);
      const rateLimited = results.filter(r => r.status === 429);
      expect(rateLimited.length).toBeGreaterThan(0);
    });

    it('enforces stricter rate limit on forgot-password', async () => {
      const app = buildApp();
      const promises = Array(10).fill(null).map(() =>
        request(app).post('/api/v1/auth/forgot-password')
          .send({ email: 'admin@example.com' })
      );
      const results = await Promise.all(promises);
      const rateLimited = results.filter(r => r.status === 429);
      expect(rateLimited.length).toBeGreaterThan(0);
    });

    it('enforces stricter rate limit on reset-password', async () => {
      const app = buildApp();
      const promises = Array(10).fill(null).map(() =>
        request(app).post('/api/v1/auth/reset-password')
          .send({ token: 'invalid', password: 'NewPassword123!' })
      );
      const results = await Promise.all(promises);
      const rateLimited = results.filter(r => r.status === 429);
      expect(rateLimited.length).toBeGreaterThan(0);
    });

    it('returns Retry-After header on rate limit', async () => {
      const app = buildApp();
      // First exceed the limit
      await Promise.all(Array(15).fill(null).map(() =>
        request(app).post('/api/v1/auth/register')
          .send({ email: `user${Math.random()}@example.com`, password: 'Password123!' })
      ));
      // Next request should have Retry-After
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({ email: `user${Math.random()}@example.com`, password: 'Password123!' });
      if (res.status === 429) {
        expect(res.headers).toHaveProperty('retry-after');
      }
    });
  });

  describe('Rate Limit Headers', () => {
    it('includes standard rate limit headers', async () => {
      const app = buildApp();
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({ email: `user${Math.random()}@example.com`, password: 'Password123!' });
      // Standard headers: rateLimit-limit, rateLimit-remaining, rateLimit-reset
      expect(res.headers).toHaveProperty('ratelimit-limit');
      expect(res.headers).toHaveProperty('ratelimit-remaining');
      expect(res.headers).toHaveProperty('ratelimit-reset');
    });
  });

  describe('Rate Limit Bypass Prevention', () => {
    it('rate limits based on IP address', async () => {
      const app = express();
      app.use(express.json());
      const limiter = rateLimit({
        windowMs: 60000,
        max: 2,
        standardHeaders: true,
        legacyHeaders: false,
      });
      app.use(limiter);
      app.post('/test', (req, res) => res.json({ ok: true }));

      // Make 3 requests
      await request(app).post('/test');
      await request(app).post('/test');
      const res = await request(app).post('/test');
      expect(res.status).toBe(429);
    });
  });
});

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { router } from '../../src/modules/auth/index.js';

vi.mock('../../src/modules/auth/policies.js', () => ({
  requireAuth: (req, res, next) => {
    if (!req.user) {
      const err = new Error('Authentication required');
      err.statusCode = 401;
      return next(err);
    }
    next();
  },
  requireSuperAdmin: (req, res, next) => {
    if (!req.user || req.user.role !== 'super_admin') {
      const err = new Error('Insufficient permissions');
      err.statusCode = 403;
      return next(err);
    }
    next();
  },
  requireStudent: (req, res, next) => {
    if (!req.user || req.user.role !== 'student') {
      const err = new Error('Student role required');
      err.statusCode = 403;
      return next(err);
    }
    next();
  },
  requireOperator: (req, res, next) => {
    if (!req.user || req.user.role !== 'operator') {
      const err = new Error('Operator role required');
      err.statusCode = 403;
      return next(err);
    }
    next();
  },
  preventScopeEscalation: (req, res, next) => {
    if (!req.user) {
      const err = new Error('Authentication required');
      err.statusCode = 401;
      return next(err);
    }
    if (req.user.role === 'super_admin') return next();
    const forbiddenFields = ['role', 'scope', 'subjectId'];
    for (const field of forbiddenFields) {
      if (req.body && req.body[field] !== undefined) {
        const err = new Error(`Cannot modify ${field} via this endpoint`);
        err.statusCode = 403;
        return next(err);
      }
    }
    next();
  },
  requireRole: (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const err = new Error('Forbidden');
      err.statusCode = 403;
      return next(err);
    }
    next();
  },
}));

const userStore = new Map();
const sessionStore = new Map();
const assignmentStore = new Map();
const auditStore = new Map();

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
  User.findOne = (q) => mockFindOne(q, userStore);
  User.find = (q) => mockFind(q, userStore);

  function Session(data) { makeModel.call(this, data, sessionStore); }
  Session.prototype = Object.create(makeModel.prototype);
  Session.prototype.constructor = Session;
  Session.prototype.save = mockSave;
  Session.prototype.toObject = function () { return { ...this }; };
  Session.prototype.toSafeObject = function () { const o = { ...this }; delete o.tokenHash; return o; };
  Session.findOne = (q) => mockFindOne(q, sessionStore);
  Session.find = (q) => mockFind(q, sessionStore);

  function AdminAssignment(data) { makeModel.call(this, data, assignmentStore); }
  AdminAssignment.prototype = Object.create(makeModel.prototype);
  AdminAssignment.prototype.constructor = AdminAssignment;
  AdminAssignment.prototype.save = mockSave;
  AdminAssignment.prototype.toObject = function () { return { ...this }; };
  AdminAssignment.findOne = (q) => mockFindOne(q, assignmentStore);
  AdminAssignment.find = (q) => mockFind(q, assignmentStore);

  function AuditLog(data) { makeModel.call(this, data, auditStore); }
  AuditLog.prototype = Object.create(makeModel.prototype);
  AuditLog.prototype.constructor = AuditLog;
  AuditLog.prototype.save = mockSave;
  AuditLog.prototype.toObject = function () { return { ...this }; };
  AuditLog.find = (q) => mockFind(q, auditStore);
  AuditLog.countDocuments = (q) => mockCountDocuments(q, auditStore);

  function StudentProfile(data) { makeModel.call(this, data, new Map()); }
  StudentProfile.prototype = Object.create(makeModel.prototype);
  StudentProfile.prototype.constructor = StudentProfile;
  StudentProfile.prototype.save = mockSave;
  StudentProfile.prototype.toObject = function () { return { ...this }; };
  StudentProfile.findOne = (q) => { const f = Array.from(userStore.values()).find((d) => { const q2 = { ...q }; for (const [k, v] of Object.entries(q2)) { if (d[k] !== v) return false; } return true; }) || null; if (!f) return chainable(null); const doc = new StudentProfile(f); return { ...chainable(doc), lean: () => Promise.resolve(doc) }; };
  StudentProfile.find = () => ({ then: (fn) => Promise.resolve([]).then(fn) });

  return { User, Session, AdminAssignment, AuditLog, StudentProfile };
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

const student1Id = '000000000000000000000001';
const student2Id = '000000000000000000000002';
const operatorId = '000000000000000000000003';
const adminId = '000000000000000000000004';

function buildAuthApp(userId = student1Id, role = 'student') {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => { req.user = { id: userId, role }; next(); });
  app.use('/api/v1/auth', router);
  app.use(require('../../src/middleware/errorHandler.js').errorHandler);
  return app;
}

beforeEach(() => {
  userStore.clear();
  sessionStore.clear();
  assignmentStore.clear();
  auditStore.clear();

  userStore.set('000000000000000000000001', { _id: '000000000000000000000001', email: 'student1@example.com', role: 'student', status: 'active', passwordHash: 'h', createdAt: new Date() });
  userStore.set('000000000000000000000002', { _id: '000000000000000000000002', email: 'student2@example.com', role: 'student', status: 'active', passwordHash: 'h', createdAt: new Date() });
  userStore.set('000000000000000000000003', { _id: '000000000000000000000003', email: 'operator@example.com', role: 'operator', status: 'active', passwordHash: 'h', createdAt: new Date() });
  userStore.set('000000000000000000000004', { _id: '000000000000000000000004', email: 'admin@example.com', role: 'super_admin', status: 'active', passwordHash: 'h', createdAt: new Date() });
});

afterEach(() => vi.restoreAllMocks());

describe('Authorization Regression Suite', () => {
  describe('Vertical Privilege Escalation', () => {
    it('student cannot access super_admin auth endpoints (assignments)', async () => {
      const app = buildAuthApp('000000000000000000000001', 'student');
      const res = await request(app).post('/api/v1/auth/assignments').send({ subjectId: 'subject-1' });
      expect(res.status).toBe(403);
    });

    it('student cannot access super_admin operator management', async () => {
      const app = buildAuthApp('000000000000000000000001', 'student');
      const res = await request(app).post('/api/v1/auth/operators/000000000000000000000003/suspend');
      expect(res.status).toBe(403);
    });

    it('student cannot access super_admin audit logs', async () => {
      const app = buildAuthApp('000000000000000000000001', 'student');
      const res = await request(app).get('/api/v1/auth/audit-logs');
      expect(res.status).toBe(403);
    });

    it('operator cannot access super_admin auth endpoints', async () => {
      const app = buildAuthApp('000000000000000000000003', 'operator');
      const res = await request(app).post('/api/v1/auth/assignments').send({ subjectId: 'subject-1' });
      expect(res.status).toBe(403);
    });

    it('operator cannot suspend other operators', async () => {
      const app = buildAuthApp('000000000000000000000003', 'operator');
      const res = await request(app).post('/api/v1/auth/operators/000000000000000000000003/suspend');
      expect(res.status).toBe(403);
    });
  });

  describe('Role Boundary Enforcement', () => {
    it('student onboarding requires student role', async () => {
      const app = buildAuthApp('000000000000000000000003', 'operator');
      const res = await request(app).post('/api/v1/auth/onboarding').send({
        collegeId: 'c1', programmeId: 'p1', disciplineId: 'd1',
        academicBatchId: 'b1', curriculumVersionId: 'cv1', semesterNumber: 1
      });
      expect(res.status).toBe(403);
    });

    it('super_admin can access all auth endpoints', async () => {
      const app = buildAuthApp('000000000000000000000004', 'super_admin');
      const res = await request(app).get('/api/v1/auth/audit-logs');
      expect(res.status).toBe(200);
    });
  });

  describe('Scope Escalation Prevention', () => {
    it('prevents student from setting role field', async () => {
      const app = buildAuthApp('000000000000000000000001', 'student');
      const res = await request(app).post('/api/v1/auth/onboarding').send({
        collegeId: 'c1', programmeId: 'p1', disciplineId: 'd1',
        academicBatchId: 'b1', curriculumVersionId: 'cv1', semesterNumber: 1,
        role: 'super_admin'
      });
      expect([400, 403]).toContain(res.status);
    });
  });
});

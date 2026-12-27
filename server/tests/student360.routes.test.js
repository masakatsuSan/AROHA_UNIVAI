import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { router } from '../src/modules/student360/index.js';

const student360Store = new Map();
const userStore = new Map();
const profileStore = new Map();
const progressStore = new Map();
const eventStore = new Map();
const bookmarkStore = new Map();
const reportStore = new Map();
const auditStore = new Map();

function getStore(constructor) {
  return constructor.store || student360Store;
}

function mockSave() {
  if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const store = getStore(this.constructor);
  store.set(this._id, this);
  return Promise.resolve(this);
}

function chainable(initialResult, store) {
  const targetStore = store || student360Store;
  let result = initialResult;
  let skipN = 0;
  let limitN = null;
  const thenable = {
    sort: (criteria) => {
      if (Array.isArray(result) && criteria && typeof criteria === 'object') {
        const keys = Object.keys(criteria);
        if (keys.includes('createdAt')) {
          const dir = criteria.createdAt;
          result = [...result].sort((a, b) => (dir === -1 ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
        }
        if (keys.includes('updatedAt')) {
          const dir = criteria.updatedAt;
          result = [...result].sort((a, b) => (dir === -1 ? b.updatedAt - a.updatedAt : a.updatedAt - b.updatedAt));
        }
        if (keys.includes('timestamp')) {
          const dir = criteria.timestamp;
          result = [...result].sort((a, b) => (dir === -1 ? b.timestamp - a.timestamp : a.timestamp - b.timestamp));
        }
      }
      return thenable;
    },
    skip: (n) => {
      skipN = Number(n) || 0;
      return thenable;
    },
    limit: (n) => {
      limitN = Number(n) || null;
      return thenable;
    },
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
makeModel.prototype.toObject = function () {
  return { ...this };
};

function mockFind(query, store) {
  const targetStore = store || student360Store;
  const found = Array.from(targetStore.values()).filter((d) => {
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
  const docs = found.map((d) => new makeModel(d, targetStore));
  return chainable(docs, targetStore);
}

function mockFindOne(query, store) {
  const targetStore = store || student360Store;
  const found = Array.from(targetStore.values()).find((d) => {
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
  if (!found) return chainable(null, targetStore);
  const doc = new makeModel(found, targetStore);
  return chainable(doc, targetStore);
}

function mockCountDocuments(query, store) {
  const targetStore = store || student360Store;
  const found = Array.from(targetStore.values()).filter((d) => {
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

vi.mock('../src/modules/student360/models.js', () => {
  function Student360Access(data) {
    makeModel.call(this, data, student360Store);
  }
  Student360Access.prototype = Object.create(makeModel.prototype);
  Student360Access.prototype.constructor = Student360Access;
  Student360Access.prototype.save = mockSave;
  Student360Access.prototype.toObject = function () {
    return { ...this };
  };
  Student360Access.prototype.toSafeObject = function () {
    return { ...this };
  };
  Student360Access.find = (q) => mockFind(q, student360Store);
  Student360Access.findOne = (q) => mockFindOne(q, student360Store);
  Student360Access.countDocuments = (q) => mockCountDocuments(q, student360Store);
  return { Student360Access };
});

vi.mock('../src/modules/auth/models.js', () => {
  function User(data) {
    makeModel.call(this, data, userStore);
  }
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
    const found = userStore.get(id) || null;
    if (!found) return chainable(null, userStore);
    const doc = new User(found);
    return chainable(doc, userStore);
  };
  User.findOne = (q) => mockFindOne(q, userStore);
  User.find = (q) => mockFind(q, userStore);

  function StudentProfile(data) {
    makeModel.call(this, data, profileStore);
  }
  StudentProfile.prototype = Object.create(makeModel.prototype);
  StudentProfile.prototype.constructor = StudentProfile;
  StudentProfile.prototype.save = mockSave;
  StudentProfile.prototype.toObject = function () {
    return { ...this };
  };
  StudentProfile.prototype.toSafeObject = StudentProfile.prototype.toObject;
  StudentProfile.findOne = (q) => mockFindOne(q, profileStore);
  StudentProfile.find = (q) => mockFind(q, profileStore);

  function AuditLog(data) {
    makeModel.call(this, data, auditStore);
  }
  AuditLog.prototype = Object.create(makeModel.prototype);
  AuditLog.prototype.constructor = AuditLog;
  AuditLog.prototype.save = mockSave;
  AuditLog.prototype.toObject = function () {
    return { ...this };
  };
  AuditLog.prototype.toSafeObject = AuditLog.prototype.toObject;
  AuditLog.find = (q) => mockFind(q, auditStore);
  AuditLog.countDocuments = (q) => mockCountDocuments(q, auditStore);

  return { User, StudentProfile, AuditLog };
});

vi.mock('../src/modules/academic-catalogue/models.js', () => {
  function Progress(data) {
    makeModel.call(this, data, progressStore);
  }
  Progress.prototype = Object.create(makeModel.prototype);
  Progress.prototype.constructor = Progress;
  Progress.prototype.save = mockSave;
  Progress.prototype.toObject = function () {
    return { ...this };
  };
  Progress.prototype.toSafeObject = Progress.prototype.toObject;
  Progress.find = (q) => mockFind(q, progressStore);
  Progress.countDocuments = (q) => mockCountDocuments(q, progressStore);

  function Bookmark(data) {
    makeModel.call(this, data, bookmarkStore);
  }
  Bookmark.prototype = Object.create(makeModel.prototype);
  Bookmark.prototype.constructor = Bookmark;
  Bookmark.prototype.save = mockSave;
  Bookmark.prototype.toObject = function () {
    return { ...this };
  };
  Bookmark.prototype.toSafeObject = Bookmark.prototype.toObject;
  Bookmark.find = (q) => mockFind(q, bookmarkStore);
  Bookmark.countDocuments = (q) => mockCountDocuments(q, bookmarkStore);

  function ContentReport(data) {
    makeModel.call(this, data, reportStore);
  }
  ContentReport.prototype = Object.create(makeModel.prototype);
  ContentReport.prototype.constructor = ContentReport;
  ContentReport.prototype.save = mockSave;
  ContentReport.prototype.toObject = function () {
    return { ...this };
  };
  ContentReport.prototype.toSafeObject = ContentReport.prototype.toObject;
  ContentReport.find = (q) => mockFind(q, reportStore);
  ContentReport.countDocuments = (q) => mockCountDocuments(q, reportStore);

  return { Progress, Bookmark, ContentReport };
});

vi.mock('../src/modules/analytics/models.js', () => {
  function AnalyticsEvent(data) {
    makeModel.call(this, data, eventStore);
  }
  AnalyticsEvent.prototype = Object.create(makeModel.prototype);
  AnalyticsEvent.prototype.constructor = AnalyticsEvent;
  AnalyticsEvent.prototype.save = mockSave;
  AnalyticsEvent.prototype.toObject = function () {
    return { ...this };
  };
  AnalyticsEvent.prototype.toSafeObject = AnalyticsEvent.prototype.toObject;
  AnalyticsEvent.find = (q) => mockFind(q, eventStore);
  AnalyticsEvent.countDocuments = (q) => mockCountDocuments(q, eventStore);
  return { AnalyticsEvent };
});

vi.mock('../src/modules/auth/policies.js', () => ({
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
}));

const actorId = '000000000000000000000001';
const targetStudentId = '000000000000000000000002';

function buildApp(authenticated = true, userRole = 'super_admin') {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  if (authenticated) {
    app.use((req, res, next) => {
      req.user = { id: actorId, role: userRole };
      next();
    });
  }
  app.use('/api/v1/student360', router);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  student360Store.clear();
  userStore.clear();
  profileStore.clear();
  progressStore.clear();
  eventStore.clear();
  bookmarkStore.clear();
  reportStore.clear();
  auditStore.clear();

  userStore.set(targetStudentId, {
    _id: targetStudentId,
    email: 'student@example.com',
    role: 'student',
    status: 'active',
    passwordHash: 'hashed',
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  userStore.set(actorId, {
    _id: actorId,
    email: 'admin@example.com',
    role: 'super_admin',
    status: 'active',
    passwordHash: 'hashed',
    createdAt: new Date(),
    updatedAt: new Date(),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('student360 routes', () => {
  it('records student 360 access as super_admin', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/student360/access')
      .send({ targetStudentId, reason: 'Reviewing student progress for academic support' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.access.actorId).toBe(actorId);
    expect(res.body.data.access.targetStudentId).toBe(targetStudentId);
    expect(res.body.data.access.reason).toBe('Reviewing student progress for academic support');
    expect(res.body.data.student.email).toBe('student@example.com');
    expect(res.body.data.student.passwordHash).toBeUndefined();
  });

  it('rejects invalid targetStudentId', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/student360/access')
      .send({ targetStudentId: 'invalid-id', reason: 'test' });
    expect(res.status).toBe(400);
  });

  it('rejects missing reason', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/student360/access')
      .send({ targetStudentId });
    expect(res.status).toBe(400);
  });

  it('rejects target student not found', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/student360/access')
      .send({ targetStudentId: '000000000000000000000999', reason: 'test' });
    expect(res.status).toBe(404);
  });

  it('denies operator role', async () => {
    const app = buildApp(true, 'operator');
    const res = await request(app)
      .post('/api/v1/student360/access')
      .send({ targetStudentId, reason: 'test' });
    expect(res.status).toBe(403);
  });

  it('rejects unauthenticated access', async () => {
    const app = buildApp(false);
    const res = await request(app)
      .post('/api/v1/student360/access')
      .send({ targetStudentId, reason: 'test' });
    expect(res.status).toBe(401);
  });

  it('lists access logs for super_admin', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/student360/access')
      .send({ targetStudentId, reason: 'First access' });
    const res = await request(app).get('/api/v1/student360/access-logs');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.logs.length).toBeGreaterThanOrEqual(1);
  });

  it('denies operator access to logs', async () => {
    const app = buildApp(true, 'operator');
    const res = await request(app).get('/api/v1/student360/access-logs');
    expect(res.status).toBe(403);
  });

  it('rejects unauthenticated access to logs', async () => {
    const app = buildApp(false);
    const res = await request(app).get('/api/v1/student360/access-logs');
    expect(res.status).toBe(401);
  });
});

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { router } from '../src/modules/content-gaps/index.js';

const topicStore = new Map();
const theoryStore = new Map();
const pyqStore = new Map();
const mappingStore = new Map();
const reportStore = new Map();
const eventStore = new Map();
const userStore = new Map();
const assignmentStore = new Map();
const auditStore = new Map();

function mockSave() {
  if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const store = this.constructor.store || topicStore;
  store.set(this._id, this);
  return Promise.resolve(this);
}

function chainable(initialResult) {
  let result = initialResult;
  let skipN = 0;
  let limitN = null;
  const thenable = {
    sort: () => thenable,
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
  const target = store || topicStore;
  const found = Array.from(target.values()).filter((d) => {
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
  const docs = found.map((d) => new makeModel(d, target));
  return chainable(docs, target);
}

function mockCountDocuments(query, store) {
  const target = store || topicStore;
  const found = Array.from(target.values()).filter((d) => {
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

function mockDistinct(field, query, store) {
  const target = store || topicStore;
  const found = Array.from(target.values()).filter((d) => {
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
  return Promise.resolve([...new Set(found.map((d) => d[field]))]);
}

vi.mock('../src/modules/academic-catalogue/models.js', () => {
  function Topic(data) {
    makeModel.call(this, data, topicStore);
  }
  Topic.prototype = Object.create(makeModel.prototype);
  Topic.prototype.constructor = Topic;
  Topic.prototype.save = mockSave;
  Topic.prototype.toObject = function () {
    return { ...this };
  };
  Topic.find = (q) => mockFind(q, topicStore);
  Topic.countDocuments = (q) => mockCountDocuments(q, topicStore);

  function TheoryContent(data) {
    makeModel.call(this, data, theoryStore);
  }
  TheoryContent.prototype = Object.create(makeModel.prototype);
  TheoryContent.prototype.constructor = TheoryContent;
  TheoryContent.prototype.save = mockSave;
  TheoryContent.prototype.toObject = function () {
    return { ...this };
  };
  TheoryContent.find = (q) => mockFind(q, theoryStore);
  TheoryContent.countDocuments = (q) => mockCountDocuments(q, theoryStore);
  TheoryContent.distinct = (field, q) => mockDistinct(field, q, theoryStore);

  function PYQ(data) {
    makeModel.call(this, data, pyqStore);
  }
  PYQ.prototype = Object.create(makeModel.prototype);
  PYQ.prototype.constructor = PYQ;
  PYQ.prototype.save = mockSave;
  PYQ.prototype.toObject = function () {
    return { ...this };
  };
  PYQ.find = (q) => mockFind(q, pyqStore);
  PYQ.countDocuments = (q) => mockCountDocuments(q, pyqStore);

  function PYQTopicMapping(data) {
    makeModel.call(this, data, mappingStore);
  }
  PYQTopicMapping.prototype = Object.create(makeModel.prototype);
  PYQTopicMapping.prototype.constructor = PYQTopicMapping;
  PYQTopicMapping.prototype.save = mockSave;
  PYQTopicMapping.prototype.toObject = function () {
    return { ...this };
  };
  PYQTopicMapping.find = (q) => mockFind(q, mappingStore);
  PYQTopicMapping.countDocuments = (q) => mockCountDocuments(q, mappingStore);
  PYQTopicMapping.distinct = (field, q) => mockDistinct(field, q, mappingStore);

  function ContentReport(data) {
    makeModel.call(this, data, reportStore);
  }
  ContentReport.prototype = Object.create(makeModel.prototype);
  ContentReport.prototype.constructor = ContentReport;
  ContentReport.prototype.save = mockSave;
  ContentReport.prototype.toObject = function () {
    return { ...this };
  };
  ContentReport.find = (q) => mockFind(q, reportStore);
  ContentReport.countDocuments = (q) => mockCountDocuments(q, reportStore);

  return { Topic, TheoryContent, PYQ, PYQTopicMapping, ContentReport };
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
  AnalyticsEvent.find = (q) => mockFind(q, eventStore);
  AnalyticsEvent.countDocuments = (q) => mockCountDocuments(q, eventStore);
  return { AnalyticsEvent };
});

vi.mock('../src/modules/auth/models.js', () => {
  function User(data) {
    makeModel.call(this, data, userStore);
  }
  User.prototype = Object.create(makeModel.prototype);
  User.prototype.constructor = User;
  User.prototype.save = mockSave;
  User.prototype.toObject = function () {
    return { ...this };
  };
  User.find = (q) => mockFind(q, userStore);
  User.countDocuments = (q) => mockCountDocuments(q, userStore);

  function AdminAssignment(data) {
    makeModel.call(this, data, assignmentStore);
  }
  AdminAssignment.prototype = Object.create(makeModel.prototype);
  AdminAssignment.prototype.constructor = AdminAssignment;
  AdminAssignment.prototype.save = mockSave;
  AdminAssignment.prototype.toObject = function () {
    return { ...this };
  };
  AdminAssignment.find = (q) => mockFind(q, assignmentStore);
  AdminAssignment.countDocuments = (q) => mockCountDocuments(q, assignmentStore);

  function AuditLog(data) {
    makeModel.call(this, data, auditStore);
  }
  AuditLog.prototype = Object.create(makeModel.prototype);
  AuditLog.prototype.constructor = AuditLog;
  AuditLog.prototype.save = mockSave;
  AuditLog.prototype.toObject = function () {
    return { ...this };
  };
  AuditLog.find = (q) => mockFind(q, auditStore);
  AuditLog.countDocuments = (q) => mockCountDocuments(q, auditStore);

  return { User, AdminAssignment, AuditLog };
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
  requireRole: (...allowedRoles) => (req, res, next) => {
    if (!req.user) {
      const err = new Error('Authentication required');
      err.statusCode = 401;
      return next(err);
    }
    if (!allowedRoles.includes(req.user.role)) {
      const err = new Error('Insufficient permissions');
      err.statusCode = 403;
      return next(err);
    }
    next();
  },
  requireSuperAdmin: (req, res, next) => {
    if (!req.user) {
      const err = new Error('Authentication required');
      err.statusCode = 401;
      return next(err);
    }
    if (req.user.role !== 'super_admin') {
      const err = new Error('Insufficient permissions');
      err.statusCode = 403;
      return next(err);
    }
    next();
  },
}));

const actorId = '000000000000000000000001';

function buildApp(authenticated = true, userRole = 'super_admin') {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  if (authenticated) {
    app.use((req, res, next) => {
      req.user = { id: actorId, role: userRole };
      next();
    });
  }
  app.use('/api/v1/content-gaps', router);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  topicStore.clear();
  theoryStore.clear();
  pyqStore.clear();
  mappingStore.clear();
  reportStore.clear();
  eventStore.clear();
  userStore.clear();
  assignmentStore.clear();
  auditStore.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('content-gaps routes', () => {
  it('GET /summary returns 200 for super_admin', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/content-gaps/summary');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /missing-theory returns 200', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/content-gaps/missing-theory');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /missing-pyq returns 200', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/content-gaps/missing-pyq');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /unverified-pyq returns 200', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/content-gaps/unverified-pyq');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /broken-mapping returns 200', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/content-gaps/broken-mapping');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /no-result-search returns 200', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/content-gaps/no-result-search');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /content-feedback returns 200', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/content-gaps/content-feedback');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /operator-quality returns 200', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/content-gaps/operator-quality');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /summary rejects unauthenticated', async () => {
    const app = buildApp(false);
    const res = await request(app).get('/api/v1/content-gaps/summary');
    expect(res.status).toBe(401);
  });

  it('GET /summary rejects student role', async () => {
    const app = buildApp(true, 'student');
    const res = await request(app).get('/api/v1/content-gaps/summary');
    expect(res.status).toBe(403);
  });

  it('GET /summary rejects invalid subjectId', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/content-gaps/summary?subjectId=invalid');
    expect(res.status).toBe(400);
  });
});

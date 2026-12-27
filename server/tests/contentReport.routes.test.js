import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../src/middleware/errorHandler.js';

const store = new Map();

vi.mock('../src/modules/academic-catalogue/models.js', () => {
  function mockSave() {
    if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    store.set(this._id, this);
    return this;
  }

  function chainable(initialResult) {
    let result = initialResult;
    const thenable = {
      then: (onFulfilled) => Promise.resolve(result).then(onFulfilled),
      catch: (onRejected) => Promise.resolve(result).catch(onRejected),
      sort: (criteria) => {
        if (Array.isArray(result) && criteria && typeof criteria === 'object') {
          const keys = Object.keys(criteria);
          if (keys.includes('createdAt')) {
            const dir = criteria.createdAt;
            result = [...result].sort((a, b) => (dir === -1 ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
          }
        }
        return thenable;
      },
      skip: () => thenable,
      limit: () => thenable,
      lean: () => thenable,
    };
    return thenable;
  }

  function mockFindOne(query) {
    const found = Array.from(store.values()).find((d) => {
      if (query._modelType && d._modelType !== query._modelType) return false;
      const q = { ...query };
      delete q._modelType;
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
    const doc = new makeModel(found, found._modelType);
    return chainable(doc);
  }

  function mockFindById(id) {
    const found = store.get(id) || null;
    if (!found) return chainable(null);
    const doc = new makeModel(found, found._modelType);
    return chainable(doc);
  }

  function mockFind(query) {
    const found = Array.from(store.values()).filter((d) => {
      if (query._modelType && d._modelType !== query._modelType) return false;
      const q = { ...query };
      delete q._modelType;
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
    const docs = found.map((d) => new makeModel(d, d._modelType));
    return chainable(docs);
  }

  function makeModel(data, modelName) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `${modelName}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this._modelType = modelName;
    if (this.__v === undefined) this.__v = 0;
  }
  makeModel.prototype.save = mockSave;
  makeModel.prototype.toObject = function () {
    return { ...this };
  };
  makeModel.findOne = mockFindOne;
  makeModel.findById = mockFindById;
  makeModel.find = mockFind;
  makeModel.countDocuments = async (q) => {
    const found = Array.from(store.values()).filter((d) => {
      if (q._modelType && d._modelType !== q._modelType) return false;
      const query = { ...q };
      delete q._modelType;
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) {
          if (v.$ne !== undefined && d[k] === v.$ne) return false;
          if (v.$in !== undefined && !v.$in.includes(d[k])) return false;
          continue;
        }
        if (d[k] !== v) return false;
      }
      return true;
    });
    return found.length;
  };
  makeModel.findOneAndDelete = async (query) => {
    const found = Array.from(store.values()).find((d) => {
      const q = { ...query };
      delete q._modelType;
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) return false;
      }
      return true;
    });
    if (found) store.delete(found._id);
    return found;
  };
  makeModel.findByIdAndDelete = async (id) => {
    const found = store.get(id);
    if (found) store.delete(id);
    return found;
  };

  return {
    Institution: makeModel,
    College: makeModel,
    Programme: makeModel,
    Discipline: makeModel,
    AcademicBatch: makeModel,
    CurriculumVersion: makeModel,
    Subject: makeModel,
    SubjectOffering: makeModel,
    Unit: makeModel,
    Chapter: makeModel,
    Topic: makeModel,
    TheoryContent: makeModel,
    Progress: makeModel,
    PYQ: makeModel,
    PYQTopicMapping: makeModel,
    FileUpload: makeModel,
    Bookmark: makeModel,
    ContentReport: makeModel,
  };
});

vi.mock('../src/modules/auth/service.js', () => ({
  checkScope: async () => true,
}));

import { router } from '../src/modules/academic-catalogue/index.js';

const userId = 'student-001';
const operatorId = 'operator-001';
const topicId = '0123456789abcdef01234564';
const pyqId = '0123456789abcdef01234565';
const chapterId = '0123456789abcdef01234566';

function buildApp(authenticated = true, role = 'student') {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  if (authenticated) {
    app.use((req, res, next) => {
      req.user = { id: role === 'student' ? userId : operatorId, role };
      next();
    });
  }
  app.use('/api/v1/catalogue', router);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  store.clear();
  store.set(topicId, {
    _id: topicId,
    _modelType: 'topic',
    subjectId: 'subj-1',
    title: 'Topic 1',
    slug: 'topic-1',
  });
  store.set(pyqId, {
    _id: pyqId,
    _modelType: 'pyq',
    subjectId: 'subj-1',
    questionText: 'What is the capital?',
  });
  store.set(chapterId, {
    _id: chapterId,
    _modelType: 'chapter',
    subjectId: 'subj-1',
    title: 'Chapter 1',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('content report routes', () => {
  it('creates a content report', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/content-reports')
      .send({ entityType: 'topic', entityId: topicId, reason: 'error', description: 'Typo in heading' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('pending');
  });

  it('rejects empty description', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/content-reports')
      .send({ entityType: 'topic', entityId: topicId, reason: 'error', description: '' });
    expect(res.status).toBe(400);
  });

  it('rejects empty description', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/content-reports')
      .send({ entityType: 'topic', entityId: topicId, reason: 'error', description: '' });
    expect(res.status).toBe(400);
  });

  it('rejects duplicate report', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/content-reports')
      .send({ entityType: 'topic', entityId: topicId, reason: 'error', description: 'Typo' });
    const res = await request(app)
      .post('/api/v1/catalogue/content-reports')
      .send({ entityType: 'topic', entityId: topicId, reason: 'inaccurate', description: 'Wrong' });
    expect(res.status).toBe(409);
  });

  it('lists content reports for the authenticated student (own only)', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/content-reports')
      .send({ entityType: 'topic', entityId: topicId, reason: 'error', description: 'Typo' });
    const res = await request(app).get('/api/v1/catalogue/content-reports');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items.every((r) => r.userId === userId)).toBe(true);
  });

  it('gets a content report by id', async () => {
    const app = buildApp();
    const created = await request(app)
      .post('/api/v1/catalogue/content-reports')
      .send({ entityType: 'topic', entityId: topicId, reason: 'error', description: 'Typo' });
    const reportId = created.body.data._id;
    const res = await request(app).get(`/api/v1/catalogue/content-reports/${reportId}`);
    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe(reportId);
  });

  it('reviews a content report as super_admin', async () => {
    const app = buildApp(true, 'super_admin');
    const created = await request(app)
      .post('/api/v1/catalogue/content-reports')
      .send({ entityType: 'topic', entityId: topicId, reason: 'error', description: 'Typo' });
    const reportId = created.body.data._id;
    const res = await request(app)
      .patch(`/api/v1/catalogue/content-reports/${reportId}/review`)
      .send({ status: 'reviewed', reviewComment: 'Fixed' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('reviewed');
  });

  it('rejects student reviewing a report', async () => {
    const app = buildApp();
    const created = await request(app)
      .post('/api/v1/catalogue/content-reports')
      .send({ entityType: 'topic', entityId: topicId, reason: 'error', description: 'Typo' });
    const reportId = created.body.data._id;
    const res = await request(app)
      .patch(`/api/v1/catalogue/content-reports/${reportId}/review`)
      .send({ status: 'reviewed' });
    expect(res.status).toBe(403);
  });

  it('rejects unauthenticated requests', async () => {
    const app = buildApp(false);
    const res = await request(app)
      .post('/api/v1/catalogue/content-reports')
      .send({ entityType: 'topic', entityId: topicId, reason: 'error', description: 'x' });
    expect(res.status).toBe(401);
  });
});

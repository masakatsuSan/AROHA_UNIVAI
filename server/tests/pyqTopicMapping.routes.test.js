import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';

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
          continue;
        }
        const dv = d[k];
        if (Array.isArray(dv)) {
          if (!dv.includes(v)) return false;
        } else if (dv !== v) {
          return false;
        }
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
          continue;
        }
        const dv = d[k];
        if (Array.isArray(dv)) {
          if (!dv.includes(v)) return false;
        } else if (dv !== v) {
          return false;
        }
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
      delete query._modelType;
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) continue;
        const dv = d[k];
        if (Array.isArray(dv)) {
          if (!dv.includes(v)) return false;
        } else if (dv !== v) {
          return false;
        }
      }
      return true;
    });
    return found.length;
  };

  function MockTopic(data) {
    makeModel.call(this, data, 'topic');
    if (data) Object.assign(this, data);
  }
  MockTopic.prototype = Object.create(makeModel.prototype);
  MockTopic.prototype.constructor = MockTopic;
  MockTopic.findOne = mockFindOne;
  MockTopic.findById = mockFindById;
  MockTopic.find = mockFind;

  function MockPYQ(data) {
    makeModel.call(this, data, 'pyq');
    if (data) Object.assign(this, data);
  }
  MockPYQ.prototype = Object.create(makeModel.prototype);
  MockPYQ.prototype.constructor = MockPYQ;
  MockPYQ.findOne = mockFindOne;
  MockPYQ.findById = mockFindById;
  MockPYQ.find = mockFind;
  MockPYQ.countDocuments = makeModel.countDocuments;

  function MockPYQTopicMapping(data) {
    makeModel.call(this, data, 'pyqtopicmapping');
    if (data) Object.assign(this, data);
  }
  MockPYQTopicMapping.prototype = Object.create(makeModel.prototype);
  MockPYQTopicMapping.prototype.constructor = MockPYQTopicMapping;
  MockPYQTopicMapping.findOne = mockFindOne;
  MockPYQTopicMapping.findById = mockFindById;
  MockPYQTopicMapping.find = mockFind;
  MockPYQTopicMapping.countDocuments = makeModel.countDocuments;
  MockPYQTopicMapping.findByIdAndDelete = async (id) => {
    store.delete(id);
    return { _id: id };
  };

  return {
    Institution: makeModel,
    College: makeModel,
    Programme: makeModel,
    Discipline: makeModel,
    AcademicBatch: makeModel,
    CurriculumVersion: makeModel,
    Subject: MockTopic,
    SubjectOffering: makeModel,
    Unit: makeModel,
    Chapter: makeModel,
    Topic: MockTopic,
    TheoryContent: makeModel,
    PYQ: MockPYQ,
    PYQTopicMapping: MockPYQTopicMapping,
  };
});

vi.mock('../src/modules/auth/service.js', () => ({
  checkScope: async () => true,
}));

import { router } from '../src/modules/academic-catalogue/index.js';

const topicId = '0123456789abcdef01234569';
const pyqId = '0123456789abcdef01234570';

function buildApp(authenticated = true, role = 'super_admin') {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  if (authenticated) {
    app.use((req, res, next) => {
      req.user = { id: 'actor-001', role };
      next();
    });
  }
  app.use('/api/v1/catalogue', router);
  app.use((err, req, res, next) => {
    res.status(err.statusCode || 500).json({ success: false, message: err.message, details: err.details });
  });
  return app;
}

beforeEach(() => {
  store.clear();
  vi.restoreAllMocks();
  store.set(topicId, {
    _id: topicId,
    _modelType: 'topic',
    subjectId: '0123456789abcdef01234568',
    subjectCode: 'CS101',
    title: 'Programming',
    slug: 'programming',
  });
  store.set(pyqId, {
    _id: pyqId,
    _modelType: 'pyq',
    questionText: 'Test question',
    marks: 5,
    verificationState: 'pending',
    status: 'draft',
    topicMappings: [],
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PYQ mapping routes', () => {
  it('creates a PYQ-topic mapping', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ pyqId, topicId, status: 'pending' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.pyqId).toBe(pyqId);
    expect(res.body.data.topicId).toBe(topicId);
  });

  it('rejects mapping creation with missing pyqId', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ topicId, status: 'pending' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects duplicate active mapping pair', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ pyqId, topicId, status: 'pending' });
    const res = await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ pyqId, topicId, status: 'pending' });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('lists PYQ mappings', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ pyqId, topicId, status: 'pending' });
    const res = await request(app).get('/api/v1/catalogue/pyq-mappings');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
  });

  it('gets a mapping by ID', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ pyqId, topicId, status: 'pending' });
    const id = createRes.body.data._id;
    const res = await request(app).get(`/api/v1/catalogue/pyq-mappings/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(id);
  });

  it('returns 404 for nonexistent mapping', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/pyq-mappings/000000000000000000000000');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('updates a mapping status', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ pyqId, topicId, status: 'pending' });
    const id = createRes.body.data._id;
    const res = await request(app)
      .patch(`/api/v1/catalogue/pyq-mappings/${id}`)
      .send({ status: 'verified', reviewComment: 'Looks good' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('verified');
    expect(res.body.data.reviewComment).toBe('Looks good');
  });

  it('archives a mapping', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ pyqId, topicId, status: 'pending' });
    const id = createRes.body.data._id;
    const res = await request(app).post(`/api/v1/catalogue/pyq-mappings/${id}/archive`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('archived');
  });

  it('deletes a mapping', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ pyqId, topicId, status: 'pending' });
    const id = createRes.body.data._id;
    const res = await request(app).delete(`/api/v1/catalogue/pyq-mappings/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('gets mappings for a PYQ', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ pyqId, topicId, status: 'pending' });
    const res = await request(app).get(`/api/v1/catalogue/pyqs/${pyqId}/mappings`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
    expect(res.body.data.items.some((m) => m.pyqId === pyqId)).toBe(true);
  });

  it('gets mappings for a topic', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ pyqId, topicId, status: 'pending' });
    const res = await request(app).get(`/api/v1/catalogue/topics/${topicId}/mappings`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
    expect(res.body.data.items.some((m) => m.topicId === topicId)).toBe(true);
  });

  it('rejects unauthenticated access', async () => {
    const app = buildApp(false);
    const res = await request(app)
      .post('/api/v1/catalogue/pyq-mappings')
      .send({ pyqId, topicId, status: 'pending' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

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
          if (keys.includes('version')) {
            const dir = criteria.version;
            result = [...result].sort((a, b) => (dir === -1 ? b.version - a.version : a.version - b.version));
          } else if (keys.includes('year')) {
            const dir = criteria.year;
            result = [...result].sort((a, b) => (dir === -1 ? b.year - a.year : a.year - b.year));
          } else if (keys.includes('createdAt')) {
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
        if (typeof v === 'object' && v !== null) {
          if (v.$ne !== undefined && d[k] === v.$ne) return false;
          if (v.$in !== undefined && !v.$in.includes(d[k])) return false;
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
  MockPYQTopicMapping.findOneAndDelete = async (query) => {
    const found = Array.from(store.values()).find((d) => {
      if (query._modelType && d._modelType !== query._modelType) return false;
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
  app.use(errorHandler);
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
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PYQ routes', () => {
  it('creates a PYQ', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        questionText: 'What is the capital of France?',
        marks: 5,
        year: 2023,
        session: 'Spring',
        verificationState: 'pending',
        status: 'draft',
        topicMappings: [topicId],
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.questionText).toBe('What is the capital of France?');
    expect(res.body.data.marks).toBe(5);
    expect(res.body.data.year).toBe(2023);
  });

  it('rejects PYQ creation with missing question text', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects verified PYQ without year and session', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        questionText: 'Test question',
        marks: 5,
        verificationState: 'verified',
        status: 'draft',
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('lists PYQs', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        questionText: 'PYQ 1',
        marks: 5,
        verificationState: 'verified',
        status: 'published',
        year: 2023,
        session: 'Fall',
      });
    const res = await request(app).get('/api/v1/catalogue/pyqs');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
  });

  it('gets a PYQ by ID', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        questionText: 'Find me',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      });
    const id = createRes.body.data._id;
    const res = await request(app).get(`/api/v1/catalogue/pyqs/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.questionText).toBe('Find me');
  });

  it('returns 404 for nonexistent PYQ', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/pyqs/000000000000000000000000');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('updates a PYQ', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        questionText: 'Original',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      });
    const id = createRes.body.data._id;
    const res = await request(app)
      .patch(`/api/v1/catalogue/pyqs/${id}`)
      .send({ questionText: 'Updated', marks: 10 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.questionText).toBe('Updated');
    expect(res.body.data.marks).toBe(10);
  });

  it('archives a PYQ', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        questionText: 'To archive',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      });
    const id = createRes.body.data._id;
    const res = await request(app).post(`/api/v1/catalogue/pyqs/${id}/archive`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('archived');
  });

  it('maps PYQ to topic', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        questionText: 'Map me',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      });
    const pyqId = createRes.body.data._id;
    const res = await request(app)
      .post(`/api/v1/catalogue/pyqs/${pyqId}/topics/${topicId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.topicMappings).toContain(topicId);
  });

  it('rejects duplicate topic mapping', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        questionText: 'Map me',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      });
    const pyqId = createRes.body.data._id;
    await request(app).post(`/api/v1/catalogue/pyqs/${pyqId}/topics/${topicId}`);
    const res = await request(app).post(`/api/v1/catalogue/pyqs/${pyqId}/topics/${topicId}`);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('unmaps PYQ from topic', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        questionText: 'Map me',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      });
    const pyqId = createRes.body.data._id;
    await request(app).post(`/api/v1/catalogue/pyqs/${pyqId}/topics/${topicId}`);
    const res = await request(app)
      .delete(`/api/v1/catalogue/pyqs/${pyqId}/topics/${topicId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.topicMappings).not.toContain(topicId);
  });

  it('gets PYQs by topic', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        questionText: 'Topic PYQ',
        marks: 5,
        verificationState: 'verified',
        status: 'published',
        year: 2023,
        session: 'Fall',
      });
    const pyqId = createRes.body.data._id;
    await request(app).post(`/api/v1/catalogue/pyqs/${pyqId}/topics/${topicId}`);
    const res = await request(app).get(`/api/v1/catalogue/topics/${topicId}/pyqs`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
    expect(res.body.data.items.some((p) => p.questionText === 'Topic PYQ')).toBe(true);
  });

  it('student only sees verified published PYQs for topic', async () => {
    const app = buildApp(true, 'student');
    const res = await request(app).get(`/api/v1/catalogue/topics/${topicId}/pyqs`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toEqual([]);
  });

  it('rejects unauthenticated access', async () => {
    const app = buildApp(false);
    const res = await request(app)
      .post('/api/v1/catalogue/pyqs')
      .send({
        questionText: 'Test',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

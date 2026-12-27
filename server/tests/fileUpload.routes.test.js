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
  makeModel.findByIdAndDelete = async (id) => {
    const found = store.get(id);
    if (found) store.delete(id);
    return found;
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

  function MockFileUpload(data) {
    makeModel.call(this, data, 'fileupload');
    if (data) Object.assign(this, data);
  }
  MockFileUpload.prototype = Object.create(makeModel.prototype);
  MockFileUpload.prototype.constructor = MockFileUpload;
  MockFileUpload.findOne = mockFindOne;
  MockFileUpload.findById = mockFindById;
  MockFileUpload.find = mockFind;
  MockFileUpload.countDocuments = makeModel.countDocuments;
  MockFileUpload.findByIdAndDelete = makeModel.findByIdAndDelete;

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
    PYQ: makeModel,
    PYQTopicMapping: makeModel,
    FileUpload: MockFileUpload,
  };
});

vi.mock('../src/modules/auth/service.js', () => ({
  checkScope: async () => true,
}));

vi.mock('../../shared/storage/storage.js', () => {
  const uploadStore = new Map();
  return {
    generateStorageKey: () => `storage-key-${Date.now()}`,
    storeFile: async (key, buffer) => {
      uploadStore.set(key, buffer);
      return `/storage/${key}`;
    },
    deleteFile: async (key) => {
      uploadStore.delete(key);
    },
    generateSignedUrl: (storageKey, baseUrl) => `${baseUrl}?token=signed-token-${storageKey}`,
    validateSignedToken: (token) => {
      if (token && token.startsWith('signed-token-')) return token.replace('signed-token-', '');
      return null;
    },
    getMaxFileSize: () => 10 * 1024 * 1024,
    isAllowedMimeType: (mimeType) => ['application/pdf', 'image/png', 'image/jpeg'].includes(mimeType.toLowerCase()),
    clearSignedUrlStore: () => uploadStore.clear(),
    getStorageDir: () => '/test/storage',
  };
});

import { router } from '../src/modules/academic-catalogue/index.js';

const subjectId = '0123456789abcdef01234561';
const topicId = '0123456789abcdef01234564';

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

  store.set(subjectId, {
    _id: subjectId,
    _modelType: 'subject',
    subjectCode: 'CS101',
    title: 'Computer Science',
    slug: 'computer-science',
  });

  store.set(topicId, {
    _id: topicId,
    _modelType: 'topic',
    subjectId,
    subjectOfferingId: '0123456789abcdef01234567',
    chapterId: '0123456789abcdef01234565',
    title: 'Topic 1',
    slug: 'topic-1',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('File upload routes', () => {
  it('initiates an upload', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/uploads/initiate')
      .send({
        originalName: 'diagram.png',
        mimeType: 'image/png',
        fileSize: 1024,
        topicId,
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.originalName).toBe('diagram.png');
    expect(res.body.data.mimeType).toBe('image/png');
    expect(res.body.data.status).toBe('pending');
    expect(res.body.data.storageKey).toBeDefined();
  });

  it('rejects upload with missing fields', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/uploads/initiate')
      .send({
        mimeType: 'image/png',
        fileSize: 1024,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid MIME type', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/uploads/initiate')
      .send({
        originalName: 'test.exe',
        mimeType: 'application/x-msdownload',
        fileSize: 1024,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('completes an upload', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/uploads/initiate')
      .send({
        originalName: 'test.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024,
        topicId,
      });
    const id = createRes.body.data._id;
    const res = await request(app)
      .post(`/api/v1/catalogue/uploads/${id}/complete`)
      .send({ checksum: 'abc123checksum' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('completed');
    expect(res.body.data.checksum).toBe('abc123checksum');
  });

  it('gets an upload by ID', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/uploads/initiate')
      .send({
        originalName: 'test.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024,
        topicId,
      });
    const id = createRes.body.data._id;
    const res = await request(app).get(`/api/v1/catalogue/uploads/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(id);
  });

  it('returns 404 for nonexistent upload', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/uploads/000000000000000000000000');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('lists uploads', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/uploads/initiate')
      .send({
        originalName: 'test.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024,
        topicId,
      });
    const res = await request(app).get('/api/v1/catalogue/uploads');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
  });

  it('archives an upload', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/uploads/initiate')
      .send({
        originalName: 'test.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024,
        topicId,
      });
    const id = createRes.body.data._id;
    const res = await request(app).post(`/api/v1/catalogue/uploads/${id}/archive`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('archived');
  });

  it('deletes an upload', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/uploads/initiate')
      .send({
        originalName: 'test.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024,
        topicId,
      });
    const id = createRes.body.data._id;
    const res = await request(app).delete(`/api/v1/catalogue/uploads/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('gets signed download URL', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/uploads/initiate')
      .send({
        originalName: 'test.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024,
        topicId,
      });
    const id = createRes.body.data._id;
    // First complete the upload
    await request(app)
      .post(`/api/v1/catalogue/uploads/${id}/complete`)
      .send({ checksum: 'abc123' });
    const res = await request(app).get(`/api/v1/catalogue/uploads/${id}/download`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.downloadUrl).toContain('token=');
  });

  it('rejects unauthenticated upload initiation', async () => {
    const app = buildApp(false);
    const res = await request(app)
      .post('/api/v1/catalogue/uploads/initiate')
      .send({
        originalName: 'test.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024,
      });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('student cannot initiate upload', async () => {
    const app = buildApp(true, 'student');
    const res = await request(app)
      .post('/api/v1/catalogue/uploads/initiate')
      .send({
        originalName: 'test.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024,
      });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });
});

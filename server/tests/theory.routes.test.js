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
        if (typeof v === 'object' && v !== null) continue;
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
        if (typeof v === 'object' && v !== null) continue;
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

  function MockTopic(data) {
    makeModel.call(this, data, 'topic');
    if (data) Object.assign(this, data);
  }
  MockTopic.prototype = Object.create(makeModel.prototype);
  MockTopic.prototype.constructor = MockTopic;
  MockTopic.findOne = mockFindOne;
  MockTopic.findById = mockFindById;
  MockTopic.find = mockFind;

  function MockTheoryContent(data) {
    makeModel.call(this, data, 'theorycontent');
    if (data) Object.assign(this, data);
  }
  MockTheoryContent.prototype = Object.create(makeModel.prototype);
  MockTheoryContent.prototype.constructor = MockTheoryContent;
  MockTheoryContent.findOne = mockFindOne;
  MockTheoryContent.findById = mockFindById;
  MockTheoryContent.find = mockFind;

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
    TheoryContent: MockTheoryContent,
  };
});

vi.mock('../src/modules/auth/service.js', () => ({
  checkScope: async () => true,
  auditLog: async () => ({}),
}));

import { router } from '../src/modules/academic-catalogue/index.js';

const topicId = '0123456789abcdef01234567';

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
    subjectId: '0123456789abcdef01234569',
    subjectCode: 'CS101',
    title: 'Programming',
    slug: 'programming',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('theory routes', () => {
  it('creates a theory draft', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [
          { type: 'objectives', content: 'Learn programming', order: 0 },
          { type: 'concept', content: 'Variables store data', order: 1 },
        ],
        changeSummary: 'Initial draft',
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.topicId).toBe(topicId);
    expect(res.body.data.version).toBe(1);
    expect(res.body.data.status).toBe('draft');
    expect(res.body.data.blocks.length).toBe(2);
  });

  it('rejects invalid block content (XSS)', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [
          { type: 'concept', content: '<script>alert("xss")</script>', order: 0 },
        ],
        changeSummary: 'test',
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects event handlers in content', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [
          { type: 'concept', content: '<div onclick="alert(1)">test</div>', order: 0 },
        ],
        changeSummary: 'test',
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects empty blocks array', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [],
        changeSummary: 'test',
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('gets theory content for topic', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'test', order: 0 }],
        changeSummary: 'initial',
      });
    const res = await request(app).get('/api/v1/catalogue/theory/0123456789abcdef01234567');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.topicId).toBe(topicId);
  });

  it('gets theory versions', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'v1', order: 0 }],
        changeSummary: 'v1',
      });
    const res = await request(app).get('/api/v1/catalogue/theory/0123456789abcdef01234567/versions');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.versions)).toBe(true);
    expect(res.body.data.versions.length).toBe(1);
  });

  it('publishes theory content', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'to publish', order: 0 }],
        changeSummary: 'draft',
      });
    const version = createRes.body.data.version;
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/submit`)
      .send({ comment: 'Ready for review' });
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/approve`)
      .send({ comment: 'Approved' });
    const res = await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/publish`)
      .send({ version, changeSummary: 'publish v1' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('published');
  });

  it('creates draft from published version', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'original', order: 0 }],
        changeSummary: 'v1',
      });
    const version = createRes.body.data.version;
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/submit`)
      .send({ comment: 'submit' });
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/approve`)
      .send({ comment: 'approve' });
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/publish`)
      .send({ version, changeSummary: 'publish' });
    const res = await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/reuse`)
      .send({ changeSummary: 'edit draft' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.version).toBe(2);
    expect(res.body.data.status).toBe('draft');
  });

  it('preview returns published content only', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'draft content', order: 0 }],
        changeSummary: 'initial',
      });
    const version = createRes.body.data.version;
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/submit`)
      .send({ comment: 'submit' });
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/approve`)
      .send({ comment: 'approve' });
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/publish`)
      .send({ version, changeSummary: 'publish' });

    const res = await request(app).get('/api/v1/catalogue/theory/0123456789abcdef01234567/preview');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.published).not.toBeNull();
    expect(res.body.data.published.status).toBe('published');
    expect(res.body.data.published.version).toBe(1);
  });

  it('preview returns the published version, not a newer draft', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({ blocks: [{ type: 'concept', content: 'published text', order: 0 }], changeSummary: 'v1' });
    const v1 = createRes.body.data.version;
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${v1}/submit`)
      .send({ comment: 'submit' });
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${v1}/approve`)
      .send({ comment: 'approve' });
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/publish`)
      .send({ version: v1, changeSummary: 'publish' });

    // Create a newer draft on top of the published version.
    const reuseRes = await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${v1}/reuse`)
      .send({});
    expect(reuseRes.status).toBe(201);
    const v2 = reuseRes.body.data.version;
    expect(v2).toBe(v1 + 1);

    const res = await request(app).get('/api/v1/catalogue/theory/0123456789abcdef01234567/preview');
    expect(res.status).toBe(200);
    expect(res.body.data.published).not.toBeNull();
    expect(res.body.data.published.version).toBe(v1);
    expect(res.body.data.published.blocks[0].content).toBe('published text');
    expect(res.body.data.published.version).not.toBe(v2);
  });

  it('compares two theory versions', async () => {
    const app = buildApp();
    const v1Res = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'version one', order: 0 }],
        changeSummary: 'v1',
      });
    const version = v1Res.body.data.version;
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/submit`)
      .send({ comment: 'submit' });
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/approve`)
      .send({ comment: 'approve' });
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/publish`)
      .send({ version, changeSummary: 'publish' });

    await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'version two', order: 0 }],
        changeSummary: 'v2',
      });

    const res = await request(app)
      .get('/api/v1/catalogue/theory/0123456789abcdef01234567/version/1/compare/2');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.versionA.version).toBe(1);
    expect(res.body.data.versionA.blocks[0].content).toBe('version one');
    expect(res.body.data.versionB.version).toBe(2);
    expect(res.body.data.versionB.blocks[0].content).toBe('version two');
  });

  it('submits draft for review', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'draft', order: 0 }],
        changeSummary: 'initial',
      });
    const version = createRes.body.data.version;
    const res = await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/submit`)
      .send({ comment: 'Ready for review' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('in_review');
  });

  it('requests changes from super_admin', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'draft', order: 0 }],
        changeSummary: 'initial',
      });
    const version = createRes.body.data.version;
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/submit`)
      .send({ comment: 'submit' });
    const res = await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/request-changes`)
      .send({ comment: 'Needs more examples' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('changes_requested');
    expect(res.body.data.reviewComment).toBe('Needs more examples');
  });

  it('rejects request changes without comment', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'draft', order: 0 }],
        changeSummary: 'initial',
      });
    const version = createRes.body.data.version;
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/submit`)
      .send({ comment: 'submit' });
    const res = await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/request-changes`)
      .send({ comment: '' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('approves version from super_admin', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'draft', order: 0 }],
        changeSummary: 'initial',
      });
    const version = createRes.body.data.version;
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/submit`)
      .send({ comment: 'submit' });
    const res = await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/approve`)
      .send({ comment: 'Looks good' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('approved');
  });

  it('archives published version', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'draft', order: 0 }],
        changeSummary: 'initial',
      });
    const version = createRes.body.data.version;
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/submit`)
      .send({ comment: 'submit' });
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/approve`)
      .send({ comment: 'approve' });
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/publish`)
      .send({ version, changeSummary: 'publish' });
    const res = await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/archive`)
      .send({ comment: 'Outdated' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('archived');
  });

  it('gets review queue', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'draft', order: 0 }],
        changeSummary: 'initial',
      });
    const res = await request(app).get('/api/v1/catalogue/theory/review-queue');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
  });

  it('rejects approve by operator role', async () => {
    const app = buildApp(true, 'operator');
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'draft', order: 0 }],
        changeSummary: 'initial',
      });
    const version = createRes.body.data.version;
    await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/submit`)
      .send({ comment: 'submit' });
    const res = await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}/approve`)
      .send({ comment: 'approve' });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid transition', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'draft', order: 0 }],
        changeSummary: 'initial',
      });
    const version = createRes.body.data.version;
    // Try to publish a draft directly (should fail - needs approved state first)
    const res = await request(app)
      .post(`/api/v1/catalogue/theory/0123456789abcdef01234567/publish`)
      .send({ version, changeSummary: 'publish' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects comparison when version not found', async () => {
    const app = buildApp();
    const res = await request(app)
      .get('/api/v1/catalogue/theory/0123456789abcdef01234567/version/999/compare/1');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('rejects unauthenticated access', async () => {
    const app = buildApp(false);
    const res = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'test', order: 0 }],
        changeSummary: 'test',
      });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('autosaves an existing draft', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'original', order: 0 }],
        changeSummary: 'initial',
      });
    const version = createRes.body.data.version;
    const __v = createRes.body.data.__v;

    const res = await request(app)
      .patch(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}`)
      .send({
        blocks: [{ type: 'concept', content: 'autosaved content', order: 0 }],
        changeSummary: 'autosave',
        expectedVersion: __v,
      });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.blocks[0].content).toBe('autosaved content');
    expect(res.body.data.__v).toBe(__v + 1);
  });

  it('rejects autosave on version mismatch (409 conflict)', async () => {
    const app = buildApp();
    const createRes = await request(app)
      .post('/api/v1/catalogue/theory/0123456789abcdef01234567')
      .send({
        blocks: [{ type: 'concept', content: 'v1', order: 0 }],
        changeSummary: 'initial',
      });
    const version = createRes.body.data.version;

    await request(app)
      .patch(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}`)
      .send({
        blocks: [{ type: 'concept', content: 'first update', order: 0 }],
        changeSummary: 'first',
        expectedVersion: createRes.body.data.__v,
      });

    const res = await request(app)
      .patch(`/api/v1/catalogue/theory/0123456789abcdef01234567/version/${version}`)
      .send({
        blocks: [{ type: 'concept', content: 'stale update', order: 0 }],
        changeSummary: 'stale',
        expectedVersion: createRes.body.data.__v,
      });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('preview returns null when no published content', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/theory/0123456789abcdef01234567/preview');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.published).toBeNull();
  });
});

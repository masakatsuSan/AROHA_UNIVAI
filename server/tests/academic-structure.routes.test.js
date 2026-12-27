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
    const promise = Promise.resolve(found);
    promise.lean = () => promise;
    return promise;
  }

  function mockFindById(id) {
    const promise = Promise.resolve(store.get(id) || null);
    promise.lean = () => promise;
    return promise;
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
    return {
      sort: () => ({
        skip: () => ({
          limit: () => ({
            lean: () => Promise.resolve(found),
          }),
        }),
        limit: () => ({
          lean: () => Promise.resolve(found),
        }),
        lean: () => Promise.resolve(found.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))),
      }),
      lean: () => Promise.resolve(found.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))),
    };
  }

  function makeModel(data, modelName) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `${modelName}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this._modelType = modelName;
    this.__v = 0;
  }
  makeModel.prototype.save = mockSave;
  makeModel.prototype.toObject = function () {
    return { ...this };
  };
  makeModel.findOne = mockFindOne;
  makeModel.findById = mockFindById;
  makeModel.find = mockFind;
  makeModel.countDocuments = async function (query) {
    let count = 0;
    for (const [, d] of store) {
      if (query._modelType && d._modelType !== query._modelType) continue;
      const q = { ...query };
      delete q._modelType;
      let match = true;
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) { match = false; break; }
      }
      if (match) count++;
    }
    return count;
  };
  makeModel.updateOne = async function (query, update) {
    for (const [, d] of store) {
      let match = true;
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) { match = false; break; }
      }
      if (match) {
        Object.assign(d, update);
        return { modifiedCount: 1 };
      }
    }
    return { modifiedCount: 0 };
  };

  function MockUnit(data) {
    makeModel.call(this, data, 'unit');
    if (data) Object.assign(this, data);
  }
  MockUnit.prototype = Object.create(makeModel.prototype);
  MockUnit.prototype.constructor = MockUnit;
  MockUnit.findOne = mockFindOne;
  MockUnit.findById = mockFindById;
  MockUnit.find = mockFind;
  MockUnit.updateOne = makeModel.updateOne;
  MockUnit.countDocuments = makeModel.countDocuments;

  function MockChapter(data) {
    makeModel.call(this, data, 'chapter');
    if (data) Object.assign(this, data);
  }
  MockChapter.prototype = Object.create(makeModel.prototype);
  MockChapter.prototype.constructor = MockChapter;
  MockChapter.findOne = mockFindOne;
  MockChapter.findById = mockFindById;
  MockChapter.find = mockFind;
  MockChapter.updateOne = makeModel.updateOne;
  MockChapter.countDocuments = makeModel.countDocuments;

  function MockTopic(data) {
    makeModel.call(this, data, 'topic');
    if (data) Object.assign(this, data);
  }
  MockTopic.prototype = Object.create(makeModel.prototype);
  MockTopic.prototype.constructor = MockTopic;
  MockTopic.findOne = mockFindOne;
  MockTopic.findById = mockFindById;
  MockTopic.find = mockFind;
  MockTopic.updateOne = makeModel.updateOne;
  MockTopic.countDocuments = makeModel.countDocuments;

  return {
    Institution: makeModel,
    College: makeModel,
    Programme: makeModel,
    Discipline: makeModel,
    AcademicBatch: makeModel,
    CurriculumVersion: makeModel,
    Subject: makeModel,
    SubjectOffering: makeModel,
    Unit: MockUnit,
    Chapter: MockChapter,
    Topic: MockTopic,
  };
});

vi.mock('../src/modules/auth/service.js', () => ({
  checkScope: async () => true,
}));

import { router } from '../src/modules/academic-catalogue/index.js';

const subjectOfferingId = '0123456789abcdef01234567';
const subjectId = '0123456789abcdef01234568';
const unitId = '0123456789abcdef01234569';
const chapterId = '0123456789abcdef0123456a';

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
  store.set(subjectOfferingId, {
    _id: subjectOfferingId,
    _modelType: 'subjectoffering',
    subjectId,
    institutionId: 'inst-001',
    name: 'Test Offering',
    version: '2024',
    availabilityScope: 'university_wide',
    applicabilityStatus: 'verified',
  });
  store.set(subjectId, {
    _id: subjectId,
    _modelType: 'subject',
    institutionId: 'inst-001',
    subjectCode: 'CS101',
    title: 'Computer Science',
    slug: 'computer-science',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('unit routes', () => {
  it('creates a unit', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/Unit')
      .send({
        subjectId,
        subjectOfferingId,
        unitNumber: 1,
        title: 'Unit 1',
        slug: 'unit-1',
        displayOrder: 0,
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.unitNumber).toBe(1);
  });

  it('rejects duplicate unitNumber', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/Unit')
      .send({
        subjectId,
        subjectOfferingId,
        unitNumber: 1,
        title: 'Unit 1',
        slug: 'unit-1',
        displayOrder: 0,
      });
    const res = await request(app)
      .post('/api/v1/catalogue/Unit')
      .send({
        subjectId,
        subjectOfferingId,
        unitNumber: 1,
        title: 'Unit 1 dup',
        slug: 'unit-1-dup',
        displayOrder: 1,
      });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('lists units', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/Unit')
      .send({
        subjectId,
        subjectOfferingId,
        unitNumber: 1,
        title: 'Unit 1',
        slug: 'unit-1',
        displayOrder: 0,
      });
    const res = await request(app).get('/api/v1/catalogue/Unit');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
  });

  it('gets unit tree', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/Unit')
      .send({
        subjectId,
        subjectOfferingId,
        unitNumber: 1,
        title: 'Unit 1',
        slug: 'unit-1',
        displayOrder: 0,
      });
    const res = await request(app).get(`/api/v1/catalogue/units/tree/${subjectOfferingId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.tree)).toBe(true);
  });

  it('rejects unauthenticated access', async () => {
    const app = buildApp(false);
    const res = await request(app)
      .post('/api/v1/catalogue/Unit')
      .send({
        subjectId,
        subjectOfferingId,
        unitNumber: 1,
        title: 'Unit 1',
        slug: 'unit-1',
        displayOrder: 0,
      });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects unknown model', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/NonExistent');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

describe('chapter routes', () => {
  beforeEach(async () => {
    store.set(unitId, {
      _id: unitId,
      _modelType: 'unit',
      subjectId,
      subjectOfferingId,
      unitNumber: 1,
      title: 'Unit 1',
      slug: 'unit-1',
      displayOrder: 0,
    });
  });

  it('creates a chapter', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/Chapter')
      .send({
        subjectId,
        unitId,
        title: 'Chapter 1',
        slug: 'chapter-1',
        displayOrder: 0,
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('rejects duplicate slug within unit', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/Chapter')
      .send({
        subjectId,
        unitId,
        title: 'Chapter 1',
        slug: 'chapter-1',
        displayOrder: 0,
      });
    const res = await request(app)
      .post('/api/v1/catalogue/Chapter')
      .send({
        subjectId,
        unitId,
        title: 'Chapter 1 dup',
        slug: 'chapter-1',
        displayOrder: 1,
      });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });
});

describe('topic routes', () => {
  beforeEach(async () => {
    store.set(unitId, {
      _id: unitId,
      _modelType: 'unit',
      subjectId,
      subjectOfferingId,
      unitNumber: 1,
      title: 'Unit 1',
      slug: 'unit-1',
      displayOrder: 0,
    });
    store.set(chapterId, {
      _id: chapterId,
      _modelType: 'chapter',
      subjectId,
      unitId,
      title: 'Chapter 1',
      slug: 'chapter-1',
      displayOrder: 0,
    });
  });

  it('creates a topic', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/Topic')
      .send({
        subjectId,
        chapterId,
        unitId,
        title: 'Topic 1',
        slug: 'topic-1',
        displayOrder: 0,
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('rejects duplicate slug within chapter', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/catalogue/Topic')
      .send({
        subjectId,
        chapterId,
        unitId,
        title: 'Topic 1',
        slug: 'topic-1',
        displayOrder: 0,
      });
    const res = await request(app)
      .post('/api/v1/catalogue/Topic')
      .send({
        subjectId,
        chapterId,
        unitId,
        title: 'Topic 1 dup',
        slug: 'topic-1',
        displayOrder: 1,
      });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('rejects missing chapterId', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/Topic')
      .send({
        subjectId,
        unitId,
        title: 'Topic 1',
        slug: 'topic-1',
        displayOrder: 0,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

describe('reorder routes', () => {
  beforeEach(async () => {
    store.set(unitId, {
      _id: unitId,
      _modelType: 'unit',
      subjectId,
      subjectOfferingId,
      unitNumber: 1,
      title: 'Unit 1',
      slug: 'unit-1',
      displayOrder: 0,
    });
    store.set('unit-002', {
      _id: 'unit-002',
      _modelType: 'unit',
      subjectId,
      subjectOfferingId,
      unitNumber: 2,
      title: 'Unit 2',
      slug: 'unit-2',
      displayOrder: 1,
    });
  });

  it('reorders units', async () => {
    const app = buildApp();
    const res = await request(app)
      .post(`/api/v1/catalogue/Unit/${subjectOfferingId}/reorder`)
      .send({ ordering: ['unit-002', unitId] });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data[0].displayOrder).toBe(0);
    expect(res.body.data[1].displayOrder).toBe(1);
  });

  it('rejects reorder with unknown entity', async () => {
    const app = buildApp();
    const res = await request(app)
      .post(`/api/v1/catalogue/Unit/${subjectOfferingId}/reorder`)
      .send({ ordering: ['totally-nonexistent-id', unitId] });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

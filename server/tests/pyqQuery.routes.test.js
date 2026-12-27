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
          } else if (keys.includes('year')) {
            const dir = criteria.year;
            result = [...result].sort((a, b) => (dir === -1 ? b.year - a.year : a.year - b.year));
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
    return found.length;
  };

  function MockSubject(data) {
    makeModel.call(this, data, 'subject');
    if (data) Object.assign(this, data);
  }
  MockSubject.prototype = Object.create(makeModel.prototype);
  MockSubject.prototype.constructor = MockSubject;
  MockSubject.findOne = mockFindOne;
  MockSubject.findById = mockFindById;
  MockSubject.find = mockFind;

  function MockUnit(data) {
    makeModel.call(this, data, 'unit');
    if (data) Object.assign(this, data);
  }
  MockUnit.prototype = Object.create(makeModel.prototype);
  MockUnit.prototype.constructor = MockUnit;
  MockUnit.findOne = mockFindOne;
  MockUnit.findById = mockFindById;
  MockUnit.find = mockFind;

  function MockChapter(data) {
    makeModel.call(this, data, 'chapter');
    if (data) Object.assign(this, data);
  }
  MockChapter.prototype = Object.create(makeModel.prototype);
  MockChapter.prototype.constructor = MockChapter;
  MockChapter.findOne = mockFindOne;
  MockChapter.findById = mockFindById;
  MockChapter.find = mockFind;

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

  function MockSubjectOffering(data) {
    makeModel.call(this, data, 'subjectoffering');
    if (data) Object.assign(this, data);
  }
  MockSubjectOffering.prototype = Object.create(makeModel.prototype);
  MockSubjectOffering.prototype.constructor = MockSubjectOffering;
  MockSubjectOffering.findOne = mockFindOne;
  MockSubjectOffering.findById = mockFindById;
  MockSubjectOffering.find = mockFind;
  MockSubjectOffering.countDocuments = makeModel.countDocuments;

  return {
    Institution: makeModel,
    College: makeModel,
    Programme: makeModel,
    Discipline: makeModel,
    AcademicBatch: makeModel,
    CurriculumVersion: makeModel,
    Subject: MockSubject,
    SubjectOffering: MockSubjectOffering,
    Unit: MockUnit,
    Chapter: MockChapter,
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

const subjectId = '0123456789abcdef01234561';
const unitId = '0123456789abcdef01234562';
const chapterId = '0123456789abcdef01234563';
const topicId = '0123456789abcdef01234564';
const pyqId1 = '0123456789abcdef01234565';
const pyqId2 = '0123456789abcdef01234566';
const offeringId = '0123456789abcdef01234567';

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

  // Subject
  store.set(subjectId, {
    _id: subjectId,
    _modelType: 'subject',
    subjectCode: 'CS101',
    title: 'Computer Science',
    slug: 'computer-science',
  });

  // Unit
  store.set(unitId, {
    _id: unitId,
    _modelType: 'unit',
    subjectId,
    unitNumber: 1,
    title: 'Unit 1',
    slug: 'unit-1',
  });

  // Chapter
  store.set(chapterId, {
    _id: chapterId,
    _modelType: 'chapter',
    subjectId,
    unitId,
    title: 'Chapter 1',
    slug: 'chapter-1',
  });

  // Topic
  store.set(topicId, {
    _id: topicId,
    _modelType: 'topic',
    subjectId,
    subjectOfferingId: offeringId,
    unitId,
    chapterId,
    title: 'Topic 1',
    slug: 'topic-1',
  });

  // Subject Offering (verified)
  store.set(offeringId, {
    _id: offeringId,
    _modelType: 'subjectoffering',
    subjectId,
    applicabilityStatus: 'verified',
  });

  // PYQs
  store.set(pyqId1, {
    _id: pyqId1,
    _modelType: 'pyq',
    questionText: 'Published PYQ 1',
    marks: 5,
    year: 2023,
    session: 'Spring',
    verificationState: 'verified',
    status: 'published',
    topicMappings: [topicId],
  });

  store.set(pyqId2, {
    _id: pyqId2,
    _modelType: 'pyq',
    questionText: 'Draft PYQ 2',
    marks: 5,
    verificationState: 'pending',
    status: 'draft',
    topicMappings: [topicId],
  });

  // Mappings
  store.set('mapping-1', {
    _id: 'mapping-1',
    _modelType: 'pyqtopicmapping',
    pyqId: pyqId1,
    topicId,
    status: 'pending',
    mappedBy: 'super-admin-001',
  });

  store.set('mapping-2', {
    _id: 'mapping-2',
    _modelType: 'pyqtopicmapping',
    pyqId: pyqId2,
    topicId,
    status: 'pending',
    mappedBy: 'super-admin-001',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PYQ query engine routes', () => {
  it('GET /topics/:topicId/pyqs returns verified published PYQs', async () => {
    const app = buildApp();
    const res = await request(app).get(`/api/v1/catalogue/topics/${topicId}/pyqs`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.items[0].questionText).toBe('Published PYQ 1');
  });

  it('GET /chapters/:chapterId/pyqs returns deduplicated PYQs', async () => {
    const app = buildApp();
    const res = await request(app).get(`/api/v1/catalogue/chapters/${chapterId}/pyqs`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.items[0].questionText).toBe('Published PYQ 1');
  });

  it('GET /units/:unitId/pyqs returns deduplicated PYQs', async () => {
    const app = buildApp();
    const res = await request(app).get(`/api/v1/catalogue/units/${unitId}/pyqs`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.items[0].questionText).toBe('Published PYQ 1');
  });

  it('GET /subjects/:subjectId/pyqs returns deduplicated PYQs', async () => {
    const app = buildApp();
    const res = await request(app).get(`/api/v1/catalogue/subjects/${subjectId}/pyqs`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.items[0].questionText).toBe('Published PYQ 1');
  });

  it('GET /topics/:topicId/pyqs returns 404 for nonexistent topic', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/topics/000000000000000000000000/pyqs');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('GET /chapters/:chapterId/pyqs returns 404 for nonexistent chapter', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/chapters/000000000000000000000000/pyqs');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('GET /units/:unitId/pyqs returns 404 for nonexistent unit', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/units/000000000000000000000000/pyqs');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('GET /subjects/:subjectId/pyqs returns 404 for nonexistent subject', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/subjects/000000000000000000000000/pyqs');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('student only sees verified published PYQs for topic', async () => {
    const app = buildApp(true, 'student');
    const res = await request(app).get(`/api/v1/catalogue/topics/${topicId}/pyqs`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.items[0].questionText).toBe('Published PYQ 1');
    expect(res.body.data.items.some((p) => p.questionText === 'Draft PYQ 2')).toBe(false);
  });

  it('operator with scope can query PYQs for chapter', async () => {
    const app = buildApp(true, 'operator');
    const res = await request(app).get(`/api/v1/catalogue/chapters/${chapterId}/pyqs`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('rejects unauthenticated access', async () => {
    const app = buildApp(false);
    const res = await request(app).get(`/api/v1/catalogue/topics/${topicId}/pyqs`);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('deduplicates PYQ mapped to multiple topics in same chapter', async () => {
    const app = buildApp();
    // Add a second topic in the same chapter mapped to same PYQ
    const topic2Id = '0123456789abcdef01234568';
    store.set(topic2Id, {
      _id: topic2Id,
      _modelType: 'topic',
      subjectId,
      subjectOfferingId: offeringId,
      unitId,
      chapterId,
      title: 'Topic 2',
      slug: 'topic-2',
    });
    store.set('mapping-3', {
      _id: 'mapping-3',
      _modelType: 'pyqtopicmapping',
      pyqId: pyqId1,
      topicId: topic2Id,
      status: 'pending',
      mappedBy: 'super-admin-001',
    });

    const res = await request(app).get(`/api/v1/catalogue/chapters/${chapterId}/pyqs`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.items.filter((p) => p._id === pyqId1).length).toBe(1);
  });
});

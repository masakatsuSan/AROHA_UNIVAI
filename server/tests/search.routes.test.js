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
          if (v.$in !== undefined) {
            const inList = Array.isArray(v.$in) ? v.$in : [v.$in];
            const dVal = d[k];
            const matches = Array.isArray(dVal)
              ? inList.some((x) => dVal.includes(x))
              : inList.includes(dVal);
            if (!matches) return false;
          }
          if (k === '$or') {
            const matchesOr = Array.isArray(v) && v.some((cond) => {
              return Object.entries(cond).every(([fk, fv]) => {
                if (fv instanceof RegExp) return fv.test(String(d[fk] || ''));
                return d[fk] === fv;
              });
            });
            if (!matchesOr) return false;
          }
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
          if (v.$in !== undefined) {
            const inList = Array.isArray(v.$in) ? v.$in : [v.$in];
            const dVal = d[k];
            const matches = Array.isArray(dVal)
              ? inList.some((x) => dVal.includes(x))
              : inList.includes(dVal);
            if (!matches) return false;
          }
          if (k === '$or') {
            const matchesOr = Array.isArray(v) && v.some((cond) => {
              return Object.entries(cond).every(([fk, fv]) => {
                if (fv instanceof RegExp) return fv.test(String(d[fk] || ''));
                return d[fk] === fv;
              });
            });
            if (!matchesOr) return false;
          }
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
vi.mock('../src/modules/auth/models.js', () => ({
  StudentProfile: {
    findOne: () => ({
      lean: async () => ({
        userId: 'student-001',
        semesterNumber: 1,
        curriculumVersionId: 'cv1',
        academicBatchId: 'batch1',
        collegeId: 'college1',
      }),
    }),
  },
}));

import { router } from '../src/modules/academic-catalogue/index.js';

const studentId = 'student-001';
const offeringId = '0123456789abcdef01234567';
const topicId = '0123456789abcdef01234568';
const pyqId = '0123456789abcdef01234569';
const mappingId = '0123456789abcdef0123456a';

function buildApp(authenticated = true, role = 'student') {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  if (authenticated) {
    app.use((req, res, next) => {
      req.user = { id: studentId, role };
      next();
    });
  }
  app.use('/api/v1/catalogue', router);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  store.clear();
  store.set(offeringId, {
    _id: offeringId,
    _modelType: 'subjectoffering',
    status: 'published',
    applicabilityStatus: 'verified',
    semesterNumber: 1,
    curriculumVersionId: 'cv1',
    academicBatchIds: ['batch1'],
    collegeIds: ['college1'],
  });
  store.set(topicId, {
    _id: topicId,
    _modelType: 'topic',
    subjectId: 'subj-1',
    subjectOfferingId: offeringId,
    title: 'Calculus basics',
    slug: 'calculus-basics',
    status: 'published',
    createdAt: new Date('2024-01-01'),
  });
  store.set(pyqId, {
    _id: pyqId,
    _modelType: 'pyq',
    questionText: 'Differentiate x squared',
    verificationState: 'verified',
    status: 'published',
    topicMappings: [topicId],
    createdAt: new Date('2024-01-03'),
  });
  store.set(mappingId, {
    _id: mappingId,
    _modelType: 'pyqtopicmapping',
    pyqId,
    topicId,
    status: 'verified',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('search routes', () => {
  it('searches topics', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/search?q=Calculus');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items.some((i) => i._id === topicId)).toBe(true);
  });

  it('searches pyqs', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/search?q=Differentiate&contentType=pyq');
    expect(res.status).toBe(200);
    expect(res.body.data.items.some((i) => i._id === pyqId)).toBe(true);
  });

  it('returns empty for no matches', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/search?q=zzznomatch');
    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.total).toBe(0);
  });

  it('rejects missing query', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/search');
    expect(res.status).toBe(400);
  });

  it('rejects unauthenticated requests', async () => {
    const app = buildApp(false);
    const res = await request(app).get('/api/v1/catalogue/search?q=Calculus');
    expect(res.status).toBe(401);
  });
});

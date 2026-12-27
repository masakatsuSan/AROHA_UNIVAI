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
    promise.select = () => promise;
    return promise;
  }

  function mockFind(query) {
    const found = Array.from(store.values()).filter((d) => {
      const q = { ...query };
      delete q._modelType;
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) return false;
      }
      return true;
    });
    const sorted = () => found.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
    return {
      sort: () => ({ lean: () => Promise.resolve(sorted()) }),
      lean: () => Promise.resolve(sorted()),
    };
  }

  // Progress.findOneAndUpdate with upsert + new + lean
  function mockFindOneAndUpdate(query, update, options = {}) {
    const existing = Array.from(store.values()).find((d) => {
      const q = { ...query };
      delete q._modelType;
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) return false;
      }
      return true;
    });

    let target = existing;
    if (!target && options.upsert) {
      target = { ...query };
      if (update && update.$set) Object.assign(target, update.$set);
      if (!target._id) target._id = `progress-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      target._modelType = 'progress';
      store.set(target._id, target);
    } else if (target && update && update.$set) {
      Object.assign(target, update.$set);
    }

    const promise = Promise.resolve(target);
    promise.lean = () => promise;
    return promise;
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
  makeModel.findOneAndUpdate = mockFindOneAndUpdate;
  makeModel.updateOne = async function (query, update) {
    const found = Array.from(store.values()).find((d) => {
      const q = { ...query };
      delete q._modelType;
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) return false;
      }
      return true;
    });
    if (found && update && update.$set) Object.assign(found, update.$set);
    return { modifiedCount: found ? 1 : 0 };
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

const subjectOfferingId = '0123456789abcdef01234567';
const subjectId = '0123456789abcdef01234568';
const unitId = '0123456789abcdef01234569';
const chapterId = '0123456789abcdef0123456a';
const topicId = '0123456789abcdef0123456b';
const draftTopicId = '0123456789abcdef0123456c';

function buildApp(authenticated = true, role = 'student') {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  if (authenticated) {
    app.use((req, res, next) => {
      req.user = { id: 'student-001', role };
      next();
    });
  }
  app.use('/api/v1/catalogue', router);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  store.clear();
  store.set(subjectOfferingId, {
    _id: subjectOfferingId,
    _modelType: 'subjectoffering',
    subjectId,
    status: 'published',
    applicabilityStatus: 'verified',
    semesterNumber: 1,
    curriculumVersionId: 'cv1',
    academicBatchIds: ['batch1'],
    collegeIds: ['college1'],
  });
  store.set(unitId, {
    _id: unitId,
    _modelType: 'unit',
    subjectOfferingId,
    subjectId,
    title: 'Unit 1',
    slug: 'unit-1',
    displayOrder: 0,
    status: 'published',
  });
  store.set(chapterId, {
    _id: chapterId,
    _modelType: 'chapter',
    unitId,
    subjectId,
    title: 'Chapter 1',
    slug: 'chapter-1',
    displayOrder: 0,
    status: 'published',
  });
  store.set(topicId, {
    _id: topicId,
    _modelType: 'topic',
    chapterId,
    unitId,
    subjectOfferingId,
    subjectId,
    title: 'Intro',
    slug: 'intro',
    displayOrder: 0,
    status: 'published',
  });
  store.set(draftTopicId, {
    _id: draftTopicId,
    _modelType: 'topic',
    chapterId,
    unitId,
    subjectOfferingId,
    subjectId,
    title: 'Secret Draft',
    slug: 'secret-draft',
    displayOrder: 1,
    status: 'draft',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('student progress and resume', () => {
  it('persists progress and returns it on GET', async () => {
    const app = buildApp();
    const put = await request(app)
      .put(`/api/v1/catalogue/progress/${subjectOfferingId}`)
      .send({
        lastLocation: { topicId, unitId, chapterId, topicSlug: 'intro' },
        topics: [{ topicId, status: 'in_progress' }],
      });
    expect(put.status).toBe(200);
    expect(put.body.success).toBe(true);
    expect(put.body.data.topics).toHaveLength(1);
    expect(put.body.data.topics[0].status).toBe('in_progress');
    expect(put.body.data.lastLocation.topicId).toBe(topicId);

    const get = await request(app).get(`/api/v1/catalogue/progress/${subjectOfferingId}`);
    expect(get.status).toBe(200);
    expect(get.body.data.topics).toHaveLength(1);
  });

  it('records completion with a completedAt timestamp', async () => {
    const app = buildApp();
    const res = await request(app)
      .put(`/api/v1/catalogue/progress/${subjectOfferingId}`)
      .send({ topics: [{ topicId, status: 'completed' }] });
    expect(res.status).toBe(200);
    expect(res.body.data.topics[0].status).toBe('completed');
    expect(res.body.data.topics[0].completedAt).not.toBeNull();
  });

  it('rejects writing another user\'s progress (userId not accepted from body)', async () => {
    const app = buildApp(true, 'student');
    // Body must not be able to set a different userId; service uses session user.
    const res = await request(app)
      .put(`/api/v1/catalogue/progress/${subjectOfferingId}`)
      .send({ userId: 'someone-else', topics: [{ topicId, status: 'completed' }] });
    // progressBodySchema strips unknown keys, so this succeeds but stays owned by student-001.
    expect(res.status).toBe(200);
    const stored = await request(app).get(`/api/v1/catalogue/progress/${subjectOfferingId}`);
    expect(stored.body.data.userId).toBe('student-001');
  });

  it('rejects non-student users (403)', async () => {
    const app = buildApp(true, 'operator');
    const res = await request(app)
      .put(`/api/v1/catalogue/progress/${subjectOfferingId}`)
      .send({ topics: [{ topicId, status: 'completed' }] });
    expect(res.status).toBe(403);
  });

  it('rejects unauthenticated requests (401)', async () => {
    const app = buildApp(false);
    const res = await request(app).get(`/api/v1/catalogue/progress/${subjectOfferingId}`);
    expect(res.status).toBe(401);
  });

  it('rejects invalid topicId (400)', async () => {
    const app = buildApp();
    const res = await request(app)
      .put(`/api/v1/catalogue/progress/${subjectOfferingId}`)
      .send({ topics: [{ topicId: 'not-an-id', status: 'completed' }] });
    expect(res.status).toBe(400);
  });

  it('rejects a draft topic in progress (404)', async () => {
    const app = buildApp();
    const res = await request(app)
      .put(`/api/v1/catalogue/progress/${subjectOfferingId}`)
      .send({ topics: [{ topicId: draftTopicId, status: 'completed' }] });
    expect(res.status).toBe(404);
  });

  it('rejects an offering not applicable to the student (404)', async () => {
    const app = buildApp();
    const res = await request(app).get(
      '/api/v1/catalogue/progress/0123456789abcdef0123456e'
    );
    expect(res.status).toBe(404);
  });

  it('returns hasResume false when no progress exists', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/resume');
    expect(res.status).toBe(200);
    expect(res.body.data.hasResume).toBe(false);
    expect(res.body.data.resume).toBeNull();
  });

  it('resume resolves the last published topic location', async () => {
    const app = buildApp();
    await request(app)
      .put(`/api/v1/catalogue/progress/${subjectOfferingId}`)
      .send({
        lastLocation: { topicId, unitId, chapterId, topicSlug: 'intro' },
        topics: [{ topicId, status: 'in_progress' }],
      });
    const res = await request(app).get('/api/v1/catalogue/resume');
    expect(res.status).toBe(200);
    expect(res.body.data.hasResume).toBe(true);
    expect(res.body.data.resume.topicId).toBe(topicId);
    expect(res.body.data.resume.topicSlug).toBe('intro');
    expect(res.body.data.resume.subjectOfferingId).toBe(subjectOfferingId);
  });

  it('resume falls back when the last topic is no longer published (no draft leak)', async () => {
    const app = buildApp();
    // Point last location at a draft topic (should be rejected on write, but simulate stale record).
    // Write valid progress first, then mutate the stored lastLocation to a draft topic via direct store.
    await request(app)
      .put(`/api/v1/catalogue/progress/${subjectOfferingId}`)
      .send({ topics: [{ topicId, status: 'completed' }] });
    // Simulate the stored lastLocation pointing to a now-draft topic by rewriting the doc.
    const stored = Array.from(store.values()).find((d) => d._modelType === 'progress');
    if (stored) {
      stored.lastLocation = { topicId: draftTopicId, topicSlug: 'secret-draft' };
    }
    const res = await request(app).get('/api/v1/catalogue/resume');
    expect(res.status).toBe(200);
    expect(res.body.data.hasResume).toBe(true);
    // Falls back to the completed published topic, not the draft.
    expect(res.body.data.resume.topicId).toBe(topicId);
    expect(JSON.stringify(res.body.data)).not.toContain('Secret Draft');
  });
});
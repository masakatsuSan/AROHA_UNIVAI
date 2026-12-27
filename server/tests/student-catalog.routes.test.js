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
  makeModel.countDocuments = async function () {
    return Array.from(store.values()).filter((d) => d._modelType === this._modelType).length;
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
const draftUnitId = '0123456789abcdef0123456a';
const chapterId = '0123456789abcdef0123456b';
const publishedTopicId = '0123456789abcdef0123456c';
const draftTopicId = '0123456789abcdef0123456d';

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
  store.set(subjectId, {
    _id: subjectId,
    _modelType: 'subject',
    title: 'Computer Science',
    subjectCode: 'CS101',
    slug: 'computer-science',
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
  store.set(draftUnitId, {
    _id: draftUnitId,
    _modelType: 'unit',
    subjectOfferingId,
    subjectId,
    title: 'Draft Unit',
    slug: 'draft-unit',
    displayOrder: 1,
    status: 'draft',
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
  store.set(publishedTopicId, {
    _id: publishedTopicId,
    _modelType: 'topic',
    chapterId,
    unitId,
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

describe('student catalog browsing', () => {
  it('returns published-only unit tree for a student', async () => {
    const app = buildApp();
    const res = await request(app).get(
      `/api/v1/catalogue/student/catalog/${subjectOfferingId}`
    );
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const tree = res.body.data.tree;
    expect(tree).toHaveLength(1);
    expect(tree[0]._id).toBe(unitId);
    // Draft unit must not appear
    expect(tree.some((u) => u._id === draftUnitId)).toBe(false);
    const chapter = tree[0].chapters[0];
    expect(chapter._id).toBe(chapterId);
    const topicIds = chapter.topics.map((t) => t._id);
    expect(topicIds).toContain(publishedTopicId);
    expect(topicIds).not.toContain(draftTopicId);
  });

  it('returns empty tree when offering has no published content', async () => {
    // A second, applicable offering that contains only draft content.
    const emptyOfferingId = '0123456789abcdef0123456e';
    store.set(emptyOfferingId, {
      _id: emptyOfferingId,
      _modelType: 'subjectoffering',
      subjectId,
      status: 'published',
      applicabilityStatus: 'verified',
      semesterNumber: 1,
      curriculumVersionId: 'cv1',
      academicBatchIds: ['batch1'],
      collegeIds: ['college1'],
    });
    const app = buildApp();
    const res = await request(app).get(
      `/api/v1/catalogue/student/catalog/${emptyOfferingId}`
    );
    expect(res.status).toBe(200);
    expect(res.body.data.tree).toEqual([]);
  });

  it('rejects unauthenticated catalog requests', async () => {
    const app = buildApp(false);
    const res = await request(app).get(
      `/api/v1/catalogue/student/catalog/${subjectOfferingId}`
    );
    expect(res.status).toBe(401);
  });

  it('rejects invalid subjectOfferingId', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/student/catalog/not-an-objectid');
    expect(res.status).toBe(400);
  });
});

describe('slug path resolution', () => {
  it('resolves a published unit/chapter/topic path to ids', async () => {
    const app = buildApp();
    const res = await request(app).get(
      `/api/v1/catalogue/resolve?subjectOfferingId=${subjectOfferingId}&unitSlug=unit-1&chapterSlug=chapter-1&topicSlug=intro`
    );
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.offering._id).toBe(subjectOfferingId);
    expect(res.body.data.unit._id).toBe(unitId);
    expect(res.body.data.chapter._id).toBe(chapterId);
    expect(res.body.data.topic._id).toBe(publishedTopicId);
  });

  it('resolves a unit/chapter path without a topic', async () => {
    const app = buildApp();
    const res = await request(app).get(
      `/api/v1/catalogue/resolve?subjectOfferingId=${subjectOfferingId}&unitSlug=unit-1&chapterSlug=chapter-1`
    );
    expect(res.status).toBe(200);
    expect(res.body.data.topic).toBeNull();
    expect(res.body.data.chapter._id).toBe(chapterId);
  });

  it('returns 404 when resolving a draft topic slug', async () => {
    const app = buildApp();
    const res = await request(app).get(
      `/api/v1/catalogue/resolve?subjectOfferingId=${subjectOfferingId}&unitSlug=unit-1&chapterSlug=chapter-1&topicSlug=secret-draft`
    );
    expect(res.status).toBe(404);
  });

  it('returns 404 when resolving an unknown chapter slug', async () => {
    const app = buildApp();
    const res = await request(app).get(
      `/api/v1/catalogue/resolve?subjectOfferingId=${subjectOfferingId}&unitSlug=unit-1&chapterSlug=missing-chapter`
    );
    expect(res.status).toBe(404);
  });

  it('rejects unauthenticated resolution', async () => {
    const app = buildApp(false);
    const res = await request(app).get(
      `/api/v1/catalogue/resolve?subjectOfferingId=${subjectOfferingId}&unitSlug=unit-1`
    );
    expect(res.status).toBe(401);
  });
});
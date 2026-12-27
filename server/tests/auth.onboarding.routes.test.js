import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../src/middleware/errorHandler.js';

const store = new Map();

vi.mock('../src/modules/auth/models.js', () => {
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
    const found = store.get(id) || null;
    const promise = Promise.resolve(found);
    promise.lean = () => promise;
    return promise;
  }

  function mockSave() {
    if (!this._id) this._id = `profile-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    store.set(this._id, this);
    return this;
  }

  function mockFindOneAndUpdate(query, update) {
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
    if (found) {
      Object.assign(found, update);
    }
    const promise = Promise.resolve(found);
    promise.lean = () => promise;
    return promise;
  }

  function MockUser(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `user-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  MockUser.prototype.toSafeObject = function () {
    const obj = { ...this };
    delete obj.passwordHash;
    return obj;
  };
  MockUser.findOne = mockFindOne;
  MockUser.findById = mockFindById;
  MockUser.prototype.save = mockSave;

  function MockStudentProfile(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `profile-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  MockStudentProfile.prototype.toSafeObject = function () {
    return { ...this };
  };
  MockStudentProfile.prototype.toObject = function () {
    return { ...this };
  };
  MockStudentProfile.findOne = mockFindOne;
  MockStudentProfile.findOneAndUpdate = mockFindOneAndUpdate;
  MockStudentProfile.prototype.save = mockSave;

  return {
    User: MockUser,
    Session: class {},
    AdminAssignment: class {},
    OperatorInvitation: class {},
    AuditLog: class {},
    StudentProfile: MockStudentProfile,
  };
});

vi.mock('../src/modules/academic-catalogue/models.js', () => {
  function mockFindById(id) {
    const found = store.get(id) || null;
    const promise = Promise.resolve(found);
    promise.lean = () => promise;
    return promise;
  }

  function MockModel(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `model-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.status = 'published';
  }
  MockModel.findById = mockFindById;

  return {
    College: MockModel,
    Programme: MockModel,
    Discipline: MockModel,
    AcademicBatch: MockModel,
    CurriculumVersion: MockModel,
  };
});

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: (payload, secret, opts) => `token:${payload.sub}:${payload.role}:${opts.expiresIn}`,
    verify: (token, secret) => {
      if (token.startsWith('token:')) {
        const parts = token.split(':');
        const role = parts[2] === 'admin' ? 'super_admin' : parts[2] === 'operator' ? 'operator' : 'student';
        return { sub: parts[1], role, type: 'access' };
      }
      throw new Error('Invalid token');
    },
  },
  sign: (payload, secret, opts) => `token:${payload.sub}:${payload.role}:${opts.expiresIn}`,
  verify: (token, secret) => {
    if (token.startsWith('token:')) {
      const parts = token.split(':');
      const role = parts[2] === 'admin' ? 'super_admin' : parts[2] === 'operator' ? 'operator' : 'student';
      return { sub: parts[1], role, type: 'access' };
    }
    throw new Error('Invalid token');
  },
}));

import { router } from '../src/modules/auth/index.js';

const userId = '111111111111111111111111';
const collegeId = '222222222222222222222222';
const programmeId = '333333333333333333333333';
const disciplineId = '444444444444444444444444';
const batchId = '555555555555555555555555';
const curriculumId = '666666666666666666666666';

function buildApp(authenticated = true, role = 'student') {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  if (authenticated) {
    app.use((req, res, next) => {
      req.headers.authorization = `Bearer token:${userId}:${role}`;
      next();
    });
  }
  app.use('/api/v1/auth', router);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  store.clear();
  vi.restoreAllMocks();

  store.set(userId, {
    _id: userId,
    _modelType: 'user',
    email: 'student@example.com',
    role: 'student',
    status: 'active',
  });

  store.set(collegeId, {
    _id: collegeId,
    _modelType: 'college',
    name: 'Test College',
    status: 'published',
  });

  store.set(programmeId, {
    _id: programmeId,
    _modelType: 'programme',
    name: 'Test Programme',
    status: 'published',
  });

  store.set(disciplineId, {
    _id: disciplineId,
    _modelType: 'discipline',
    name: 'Computer Science',
    status: 'published',
  });

  store.set(batchId, {
    _id: batchId,
    _modelType: 'academicBatch',
    name: '2024 Batch',
    status: 'published',
  });

  store.set(curriculumId, {
    _id: curriculumId,
    _modelType: 'curriculumVersion',
    name: 'Curriculum v1',
    status: 'published',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Student onboarding routes', () => {
  it('submits onboarding profile', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/auth/onboarding')
      .send({
        collegeId,
        programmeId,
        disciplineId,
        academicBatchId: batchId,
        curriculumVersionId: curriculumId,
        semesterNumber: 3,
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.profile.userId).toBe(userId);
    expect(res.body.data.profile.semesterNumber).toBe(3);
    expect(res.body.data.profile.status).toBe('completed');
  });

  it('rejects onboarding with missing fields', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/auth/onboarding')
      .send({
        collegeId,
        programmeId,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects onboarding with invalid semester number', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/auth/onboarding')
      .send({
        collegeId,
        programmeId,
        disciplineId,
        academicBatchId: batchId,
        curriculumVersionId: curriculumId,
        semesterNumber: 0,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects onboarding with unknown college', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/auth/onboarding')
      .send({
        collegeId: '000000000000000000000000',
        programmeId,
        disciplineId,
        academicBatchId: batchId,
        curriculumVersionId: curriculumId,
        semesterNumber: 3,
      });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('gets onboarding profile', async () => {
    const app = buildApp();
    // First create a profile
    await request(app)
      .post('/api/v1/auth/onboarding')
      .send({
        collegeId,
        programmeId,
        disciplineId,
        academicBatchId: batchId,
        curriculumVersionId: curriculumId,
        semesterNumber: 3,
      });
    const res = await request(app).get('/api/v1/auth/profile');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.profile.userId).toBe(userId);
  });

  it('returns 404 when no profile exists', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/auth/profile');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('updates onboarding profile', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/auth/onboarding')
      .send({
        collegeId,
        programmeId,
        disciplineId,
        academicBatchId: batchId,
        curriculumVersionId: curriculumId,
        semesterNumber: 3,
      });
    const res = await request(app)
      .patch('/api/v1/auth/profile')
      .send({ semesterNumber: 5 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.profile.semesterNumber).toBe(5);
  });

  it('rejects update with no fields', async () => {
    const app = buildApp();
    const res = await request(app).patch('/api/v1/auth/profile').send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects onboarding for non-student role', async () => {
    const app = buildApp(true, 'operator');
    const res = await request(app)
      .post('/api/v1/auth/onboarding')
      .send({
        collegeId,
        programmeId,
        disciplineId,
        academicBatchId: batchId,
        curriculumVersionId: curriculumId,
        semesterNumber: 3,
      });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('rejects unauthenticated access', async () => {
    const app = buildApp(false);
    const res = await request(app)
      .post('/api/v1/auth/onboarding')
      .send({
        collegeId,
        programmeId,
        disciplineId,
        academicBatchId: batchId,
        curriculumVersionId: curriculumId,
        semesterNumber: 3,
      });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

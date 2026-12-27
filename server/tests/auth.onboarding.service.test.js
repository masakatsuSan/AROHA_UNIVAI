import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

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

const userId = 'user-111111111111111111111111';
const collegeId = 'college-111111111111111111111111';
const programmeId = 'programme-111111111111111111111111';
const disciplineId = 'discipline-111111111111111111111111';
const batchId = 'batch-111111111111111111111111';
const curriculumId = 'curriculum-111111111111111111111111';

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

describe('createOrUpdateStudentProfile', () => {
  it('creates a new student profile', async () => {
    const { createOrUpdateStudentProfile } = await import('../src/modules/auth/service.js');
    const profile = await createOrUpdateStudentProfile(
      {
        collegeId,
        programmeId,
        disciplineId,
        academicBatchId: batchId,
        curriculumVersionId: curriculumId,
        semesterNumber: 3,
      },
      userId
    );
    expect(profile.userId).toBe(userId);
    expect(profile.collegeId).toBe(collegeId);
    expect(profile.programmeId).toBe(programmeId);
    expect(profile.disciplineId).toBe(disciplineId);
    expect(profile.semesterNumber).toBe(3);
    expect(profile.status).toBe('completed');
    expect(profile.completedAt).toBeDefined();
  });

  it('updates an existing student profile', async () => {
    const { createOrUpdateStudentProfile } = await import('../src/modules/auth/service.js');
    const first = await createOrUpdateStudentProfile(
      {
        collegeId,
        programmeId,
        disciplineId,
        academicBatchId: batchId,
        curriculumVersionId: curriculumId,
        semesterNumber: 3,
      },
      userId
    );
    const updated = await createOrUpdateStudentProfile(
      {
        collegeId,
        programmeId,
        disciplineId,
        academicBatchId: batchId,
        curriculumVersionId: curriculumId,
        semesterNumber: 5,
      },
      userId
    );
    expect(updated.semesterNumber).toBe(5);
    expect(updated.status).toBe('completed');
  });

  it('rejects non-student role', async () => {
    const { createOrUpdateStudentProfile } = await import('../src/modules/auth/service.js');
    store.set(userId, { ...store.get(userId), role: 'operator' });
    await expect(
      createOrUpdateStudentProfile(
        {
          collegeId,
          programmeId,
          disciplineId,
          academicBatchId: batchId,
          curriculumVersionId: curriculumId,
          semesterNumber: 3,
        },
        userId
      )
    ).rejects.toThrow(/Only students/);
  });

  it('rejects unknown college', async () => {
    const { createOrUpdateStudentProfile } = await import('../src/modules/auth/service.js');
    await expect(
      createOrUpdateStudentProfile(
        {
          collegeId: '000000000000000000000000',
          programmeId,
          disciplineId,
          academicBatchId: batchId,
          curriculumVersionId: curriculumId,
          semesterNumber: 3,
        },
        userId
      )
    ).rejects.toThrow(/collegeId/);
  });

  it('rejects unknown programme', async () => {
    const { createOrUpdateStudentProfile } = await import('../src/modules/auth/service.js');
    await expect(
      createOrUpdateStudentProfile(
        {
          collegeId,
          programmeId: '000000000000000000000000',
          disciplineId,
          academicBatchId: batchId,
          curriculumVersionId: curriculumId,
          semesterNumber: 3,
        },
        userId
      )
    ).rejects.toThrow(/programmeId/);
  });

  it('rejects unknown discipline', async () => {
    const { createOrUpdateStudentProfile } = await import('../src/modules/auth/service.js');
    await expect(
      createOrUpdateStudentProfile(
        {
          collegeId,
          programmeId,
          disciplineId: '000000000000000000000000',
          academicBatchId: batchId,
          curriculumVersionId: curriculumId,
          semesterNumber: 3,
        },
        userId
      )
    ).rejects.toThrow(/disciplineId/);
  });
});

describe('getStudentProfile', () => {
  it('returns the student profile', async () => {
    const { createOrUpdateStudentProfile, getStudentProfile } = await import('../src/modules/auth/service.js');
    await createOrUpdateStudentProfile(
      {
        collegeId,
        programmeId,
        disciplineId,
        academicBatchId: batchId,
        curriculumVersionId: curriculumId,
        semesterNumber: 3,
      },
      userId
    );
    const profile = await getStudentProfile(userId);
    expect(profile.userId).toBe(userId);
    expect(profile.collegeId).toBe(collegeId);
  });

  it('returns 404 when no profile exists', async () => {
    const { getStudentProfile } = await import('../src/modules/auth/service.js');
    await expect(getStudentProfile(userId)).rejects.toThrow(/profile not found/i);
  });
});

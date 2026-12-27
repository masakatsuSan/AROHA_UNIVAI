import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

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

const userId = 'student-001';
const operatorId = 'operator-001';
const topicId = '0123456789abcdef01234564';
const pyqId = '0123456789abcdef01234565';
const chapterId = '0123456789abcdef01234566';

beforeEach(() => {
  store.clear();
  store.set(topicId, {
    _id: topicId,
    _modelType: 'topic',
    subjectId: 'subj-1',
    title: 'Topic 1',
    slug: 'topic-1',
  });
  store.set(pyqId, {
    _id: pyqId,
    _modelType: 'pyq',
    subjectId: 'subj-1',
    questionText: 'What is the capital?',
  });
  store.set(chapterId, {
    _id: chapterId,
    _modelType: 'chapter',
    subjectId: 'subj-1',
    title: 'Chapter 1',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createContentReport', () => {
  it('creates a pending report for a topic', async () => {
    const { createContentReport } = await import('../src/modules/academic-catalogue/service.js');
    const report = await createContentReport(userId, 'topic', topicId, 'error', 'Typo in heading');
    expect(report.userId).toBe(userId);
    expect(report.entityType).toBe('topic');
    expect(report.entityId).toBe(topicId);
    expect(report.reason).toBe('error');
    expect(report.status).toBe('pending');
    expect(report.description).toBe('Typo in heading');
  });

  it('rejects invalid entity type', async () => {
    const { createContentReport } = await import('../src/modules/academic-catalogue/service.js');
    await expect(createContentReport(userId, 'unit', topicId, 'error', 'x')).rejects.toThrow(/Invalid entity type/);
  });

  it('rejects invalid reason', async () => {
    const { createContentReport } = await import('../src/modules/academic-catalogue/service.js');
    await expect(createContentReport(userId, 'topic', topicId, 'spam', 'x')).rejects.toThrow(/Invalid report reason/);
  });

  it('rejects duplicate report for same entity', async () => {
    const { createContentReport } = await import('../src/modules/academic-catalogue/service.js');
    await createContentReport(userId, 'topic', topicId, 'error', 'Typo');
    await expect(createContentReport(userId, 'topic', topicId, 'inaccurate', 'Wrong')).rejects.toThrow(/already reported/);
  });

  it('allows a different user to report the same entity', async () => {
    const { createContentReport } = await import('../src/modules/academic-catalogue/service.js');
    await createContentReport(userId, 'topic', topicId, 'error', 'Typo');
    const report = await createContentReport('student-002', 'topic', topicId, 'inaccurate', 'Wrong');
    expect(report.userId).toBe('student-002');
  });
});

describe('getContentReport', () => {
  it('returns a report to its owner', async () => {
    const { createContentReport, getContentReport } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createContentReport(userId, 'topic', topicId, 'error', 'Typo');
    const fetched = await getContentReport(created._id, userId, 'student');
    expect(fetched._id).toBe(created._id);
  });

  it('returns 404 to a different student', async () => {
    const { createContentReport, getContentReport } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createContentReport(userId, 'topic', topicId, 'error', 'Typo');
    await expect(getContentReport(created._id, 'student-002', 'student')).rejects.toThrow(/Content report not found/);
  });

  it('returns 404 for nonexistent report', async () => {
    const { getContentReport } = await import('../src/modules/academic-catalogue/service.js');
    await expect(getContentReport('000000000000000000000000', userId, 'student')).rejects.toThrow(/Content report not found/);
  });

  it('allows super_admin to view any report', async () => {
    const { createContentReport, getContentReport } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createContentReport(userId, 'topic', topicId, 'error', 'Typo');
    const fetched = await getContentReport(created._id, 'admin-001', 'super_admin');
    expect(fetched._id).toBe(created._id);
  });
});

describe('listContentReports', () => {
  it('students only see their own reports', async () => {
    const { createContentReport, listContentReports } = await import('../src/modules/academic-catalogue/service.js');
    await createContentReport(userId, 'topic', topicId, 'error', 'Typo');
    await createContentReport('student-002', 'pyq', pyqId, 'inaccurate', 'Wrong');
    const result = await listContentReports({ actorId: userId, actorRole: 'student' });
    expect(result.items.every((r) => r.userId === userId)).toBe(true);
  });

  it('filters by status', async () => {
    const { createContentReport, listContentReports } = await import('../src/modules/academic-catalogue/service.js');
    await createContentReport(userId, 'topic', topicId, 'error', 'Typo');
    const result = await listContentReports({ status: 'pending', actorId: userId, actorRole: 'student' });
    expect(result.items.every((r) => r.status === 'pending')).toBe(true);
  });

  it('returns empty when no reports', async () => {
    const { listContentReports } = await import('../src/modules/academic-catalogue/service.js');
    const result = await listContentReports({ actorId: userId, actorRole: 'student' });
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });
});

describe('reviewContentReport', () => {
  it('super_admin reviews a report', async () => {
    const { createContentReport, reviewContentReport } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createContentReport(userId, 'topic', topicId, 'error', 'Typo');
    const reviewed = await reviewContentReport(created._id, 'admin-001', 'super_admin', { status: 'reviewed', reviewComment: 'Fixed' });
    expect(reviewed.status).toBe('reviewed');
    expect(reviewed.reviewedBy).toBe('admin-001');
  });

  it('operator reviews a report in scope', async () => {
    const { createContentReport, reviewContentReport } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createContentReport(userId, 'topic', topicId, 'error', 'Typo');
    const reviewed = await reviewContentReport(created._id, operatorId, 'operator', { status: 'dismissed' });
    expect(reviewed.status).toBe('dismissed');
  });

  it('rejects student reviewing', async () => {
    const { createContentReport, reviewContentReport } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createContentReport(userId, 'topic', topicId, 'error', 'Typo');
    await expect(reviewContentReport(created._id, userId, 'student', { status: 'reviewed' })).rejects.toThrow(/Insufficient permissions/);
  });

  it('returns 404 for nonexistent report', async () => {
    const { reviewContentReport } = await import('../src/modules/academic-catalogue/service.js');
    await expect(reviewContentReport('000000000000000000000000', 'admin-001', 'super_admin', { status: 'reviewed' })).rejects.toThrow(/Content report not found/);
  });
});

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

const studentId = 'student-001';
const offeringId = '0123456789abcdef01234567';
const topicPublishedId = '0123456789abcdef01234568';
const topicDraftId = '0123456789abcdef01234569';
const pyqVerifiedId = '0123456789abcdef0123456a';
const pyqPendingId = '0123456789abcdef0123456b';
const mappingId = '0123456789abcdef0123456c';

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
  store.set(topicPublishedId, {
    _id: topicPublishedId,
    _modelType: 'topic',
    subjectId: 'subj-1',
    subjectOfferingId: offeringId,
    title: 'Calculus basics',
    slug: 'calculus-basics',
    status: 'published',
    createdAt: new Date('2024-01-01'),
  });
  store.set(topicDraftId, {
    _id: topicDraftId,
    _modelType: 'topic',
    subjectId: 'subj-1',
    subjectOfferingId: offeringId,
    title: 'Draft calculus',
    slug: 'draft-calculus',
    status: 'draft',
    createdAt: new Date('2024-01-02'),
  });
  store.set(pyqVerifiedId, {
    _id: pyqVerifiedId,
    _modelType: 'pyq',
    questionText: 'Differentiate x squared',
    verificationState: 'verified',
    status: 'published',
    topicMappings: [topicPublishedId],
    createdAt: new Date('2024-01-03'),
  });
  store.set(pyqPendingId, {
    _id: pyqPendingId,
    _modelType: 'pyq',
    questionText: 'Integrate x',
    verificationState: 'pending',
    status: 'published',
    topicMappings: [topicPublishedId],
    createdAt: new Date('2024-01-04'),
  });
  store.set(mappingId, {
    _id: mappingId,
    _modelType: 'pyqtopicmapping',
    pyqId: pyqVerifiedId,
    topicId: topicPublishedId,
    status: 'verified',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('searchContent', () => {
  it('searches topics by title', async () => {
    const { searchContent } = await import('../src/modules/academic-catalogue/service.js');
    const result = await searchContent({ q: 'Calculus', actorId: studentId, actorRole: 'student' });
    expect(result.items.some((i) => i._id === topicPublishedId)).toBe(true);
    expect(result.items.every((i) => i._contentType === 'topic')).toBe(true);
  });

  it('excludes draft topics for students', async () => {
    const { searchContent } = await import('../src/modules/academic-catalogue/service.js');
    const result = await searchContent({ q: 'calculus', actorId: studentId, actorRole: 'student' });
    expect(result.items.some((i) => i._id === topicDraftId)).toBe(false);
  });

  it('searches pyqs by question text', async () => {
    const { searchContent } = await import('../src/modules/academic-catalogue/service.js');
    const result = await searchContent({ q: 'Differentiate', contentType: 'pyq', actorId: studentId, actorRole: 'student' });
    expect(result.items.some((i) => i._id === pyqVerifiedId)).toBe(true);
  });

  it('excludes pending pyqs for students', async () => {
    const { searchContent } = await import('../src/modules/academic-catalogue/service.js');
    const result = await searchContent({ q: 'Integrate', contentType: 'pyq', actorId: studentId, actorRole: 'student' });
    expect(result.items.some((i) => i._id === pyqPendingId)).toBe(false);
  });

  it('returns empty for no matches', async () => {
    const { searchContent } = await import('../src/modules/academic-catalogue/service.js');
    const result = await searchContent({ q: 'zzznomatch', actorId: studentId, actorRole: 'student' });
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('rejects invalid content type', async () => {
    const { searchContent } = await import('../src/modules/academic-catalogue/service.js');
    await expect(searchContent({ q: 'x', contentType: 'unit', actorId: studentId, actorRole: 'student' })).rejects.toThrow(/Invalid content type/);
  });

  it('supports all content type', async () => {
    const { searchContent } = await import('../src/modules/academic-catalogue/service.js');
    const result = await searchContent({ q: 'calculus', contentType: 'all', actorId: studentId, actorRole: 'student' });
    const types = new Set(result.items.map((i) => i._contentType));
    expect(types.has('topic')).toBe(true);
  });
});

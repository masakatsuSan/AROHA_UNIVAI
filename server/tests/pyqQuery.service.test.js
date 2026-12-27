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

const subjectId = '0123456789abcdef01234561';
const unitId = '0123456789abcdef01234562';
const chapterId = '0123456789abcdef01234563';
const topicId = '0123456789abcdef01234564';
const pyqId1 = '0123456789abcdef01234565';
const pyqId2 = '0123456789abcdef01234566';
const offeringId = '0123456789abcdef01234567';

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

  // PYQs - one verified published, one draft, one verified but not published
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

describe('getPyqsByTopic', () => {
  it('returns verified published PYQs for a topic', async () => {
    const { getPyqsByTopic } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getPyqsByTopic(topicId, 'super-admin-001', 'super_admin');
    expect(result.total).toBe(1);
    expect(result.items[0].questionText).toBe('Published PYQ 1');
    expect(result.items[0].verificationState).toBe('verified');
    expect(result.items[0].status).toBe('published');
  });

  it('excludes draft PYQs', async () => {
    const { getPyqsByTopic } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getPyqsByTopic(topicId, 'super-admin-001', 'super_admin');
    expect(result.items.some((p) => p.questionText === 'Draft PYQ 2')).toBe(false);
  });

  it('returns 404 for nonexistent topic', async () => {
    const { getPyqsByTopic } = await import('../src/modules/academic-catalogue/service.js');
    await expect(getPyqsByTopic('000000000000000000000000', 'super-admin-001', 'super_admin')).rejects.toThrow(
      /Topic not found/
    );
  });

  it('student only sees verified published PYQs', async () => {
    const { getPyqsByTopic } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getPyqsByTopic(topicId, 'student-001', 'student');
    expect(result.total).toBe(1);
    expect(result.items[0].questionText).toBe('Published PYQ 1');
  });

  it('student sees empty when offering not applicable', async () => {
    // Change offering to not applicable
    store.set(offeringId, {
      _id: offeringId,
      _modelType: 'subjectoffering',
      subjectId,
      applicabilityStatus: 'pending',
    });
    const { getPyqsByTopic } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getPyqsByTopic(topicId, 'student-001', 'student');
    expect(result.total).toBe(0);
    expect(result.items).toEqual([]);
  });
});

describe('getPyqsByChapter', () => {
  it('returns deduplicated PYQs for a chapter', async () => {
    const { getPyqsByChapter } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getPyqsByChapter(chapterId, 'super-admin-001', 'super_admin');
    expect(result.total).toBe(1);
    expect(result.items[0].questionText).toBe('Published PYQ 1');
  });

  it('deduplicates PYQs mapped to multiple topics in same chapter', async () => {
    // Add a second topic in the same chapter with same PYQ mapping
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

    const { getPyqsByChapter } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getPyqsByChapter(chapterId, 'super-admin-001', 'super_admin');
    // PYQ 1 should appear only once even though mapped to 2 topics
    expect(result.total).toBe(1);
    expect(result.items.filter((p) => p._id === pyqId1).length).toBe(1);
  });

  it('returns 404 for nonexistent chapter', async () => {
    const { getPyqsByChapter } = await import('../src/modules/academic-catalogue/service.js');
    await expect(getPyqsByChapter('000000000000000000000000', 'super-admin-001', 'super_admin')).rejects.toThrow(
      /Chapter not found/
    );
  });
});

describe('getPyqsByUnit', () => {
  it('returns deduplicated PYQs for a unit', async () => {
    const { getPyqsByUnit } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getPyqsByUnit(unitId, 'super-admin-001', 'super_admin');
    expect(result.total).toBe(1);
    expect(result.items[0].questionText).toBe('Published PYQ 1');
  });

  it('returns 404 for nonexistent unit', async () => {
    const { getPyqsByUnit } = await import('../src/modules/academic-catalogue/service.js');
    await expect(getPyqsByUnit('000000000000000000000000', 'super-admin-001', 'super_admin')).rejects.toThrow(
      /Unit not found/
    );
  });
});

describe('getPyqsBySubject', () => {
  it('returns deduplicated PYQs for a subject', async () => {
    const { getPyqsBySubject } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getPyqsBySubject(subjectId, 'super-admin-001', 'super_admin');
    expect(result.total).toBe(1);
    expect(result.items[0].questionText).toBe('Published PYQ 1');
  });

  it('returns 404 for nonexistent subject', async () => {
    const { getPyqsBySubject } = await import('../src/modules/academic-catalogue/service.js');
    await expect(getPyqsBySubject('000000000000000000000000', 'super-admin-001', 'super_admin')).rejects.toThrow(
      /Subject not found/
    );
  });
});

describe('scope enforcement', () => {
  it('operator with scope can query topic PYQs', async () => {
    const { getPyqsByTopic } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getPyqsByTopic(topicId, 'operator-001', 'operator');
    expect(result.total).toBe(1);
  });

  it('student cannot see draft PYQs', async () => {
    const { getPyqsByTopic } = await import('../src/modules/academic-catalogue/service.js');
    // Add a mapping for draft PYQ
    store.set('mapping-draft', {
      _id: 'mapping-draft',
      _modelType: 'pyqtopicmapping',
      pyqId: pyqId2,
      topicId,
      status: 'pending',
      mappedBy: 'super-admin-001',
    });
    const result = await getPyqsByTopic(topicId, 'student-001', 'student');
    expect(result.total).toBe(1);
    expect(result.items[0].questionText).toBe('Published PYQ 1');
    expect(result.items.some((p) => p.questionText === 'Draft PYQ 2')).toBe(false);
  });
});

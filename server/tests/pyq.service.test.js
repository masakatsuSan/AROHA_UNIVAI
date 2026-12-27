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
          if (keys.includes('version')) {
            const dir = criteria.version;
            result = [...result].sort((a, b) => (dir === -1 ? b.version - a.version : a.version - b.version));
          } else if (keys.includes('year')) {
            const dir = criteria.year;
            result = [...result].sort((a, b) => (dir === -1 ? b.year - a.year : a.year - b.year));
          } else if (keys.includes('createdAt')) {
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

  return {
    Institution: makeModel,
    College: makeModel,
    Programme: makeModel,
    Discipline: makeModel,
    AcademicBatch: makeModel,
    CurriculumVersion: makeModel,
    Subject: MockTopic,
    SubjectOffering: makeModel,
    Unit: makeModel,
    Chapter: makeModel,
    Topic: MockTopic,
    TheoryContent: makeModel,
    PYQ: MockPYQ,
    PYQTopicMapping: MockPYQTopicMapping,
  };
});

vi.mock('../src/modules/auth/service.js', () => ({
  checkScope: async () => true,
}));

const topicId = '0123456789abcdef01234569';

beforeEach(() => {
  store.clear();
  vi.restoreAllMocks();
  store.set(topicId, {
    _id: topicId,
    _modelType: 'topic',
    subjectId: '0123456789abcdef01234568',
    subjectCode: 'CS101',
    title: 'Programming',
    slug: 'programming',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createPyq', () => {
  it('creates a PYQ as super_admin', async () => {
    const { createPyq } = await import('../src/modules/academic-catalogue/service.js');
    const pyq = await createPyq(
      {
        questionText: 'What is the capital of France?',
        marks: 5,
        year: 2023,
        session: 'Spring',
        verificationState: 'pending',
        status: 'draft',
        topicMappings: [topicId],
      },
      'super-admin-001',
      'super_admin'
    );
    expect(pyq.questionText).toBe('What is the capital of France?');
    expect(pyq.marks).toBe(5);
    expect(pyq.year).toBe(2023);
    expect(pyq.session).toBe('Spring');
    expect(pyq.verificationState).toBe('pending');
    expect(pyq.status).toBe('draft');
    expect(pyq.createdBy).toBe('super-admin-001');
  });

  it('creates a PYQ with parts and options', async () => {
    const { createPyq } = await import('../src/modules/academic-catalogue/service.js');
    const pyq = await createPyq(
      {
        questionText: 'Solve for x: 2x + 5 = 15',
        parts: [{ text: 'Part (a)', marks: 3 }, { text: 'Part (b)', marks: 2 }],
        options: [{ text: 'x = 5', isCorrect: true }, { text: 'x = 10', isCorrect: false }],
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      },
      'super-admin-001',
      'super_admin'
    );
    expect(pyq.parts).toHaveLength(2);
    expect(pyq.parts[0].marks).toBe(3);
    expect(pyq.options).toHaveLength(2);
    expect(pyq.options[0].isCorrect).toBe(true);
  });

  it('rejects verified PYQ without year and session', async () => {
    const { createPyq } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      createPyq(
        {
          questionText: 'Test question',
          marks: 5,
          verificationState: 'verified',
          status: 'draft',
        },
        'super-admin-001',
        'super_admin'
      )
    ).rejects.toThrow(/Year and session are required/);
  });

  it('rejects PYQ creation by student', async () => {
    const { createPyq } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      createPyq(
        {
          questionText: 'Test question',
          marks: 5,
          verificationState: 'pending',
          status: 'draft',
        },
        'student-001',
        'student'
      )
    ).rejects.toThrow(/Insufficient permissions/);
  });
});

describe('getPyq', () => {
  it('gets a PYQ by ID', async () => {
    const { createPyq, getPyq } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyq(
      {
        questionText: 'Test question',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      },
      'super-admin-001',
      'super_admin'
    );
    const fetched = await getPyq(created._id, 'super-admin-001', 'super_admin');
    expect(fetched._id).toBe(created._id);
    expect(fetched.questionText).toBe('Test question');
  });

  it('returns 404 for nonexistent PYQ', async () => {
    const { getPyq } = await import('../src/modules/academic-catalogue/service.js');
    await expect(getPyq('000000000000000000000000', 'super-admin-001', 'super_admin')).rejects.toThrow(
      /PYQ not found/
    );
  });

  it('student cannot see unverified PYQ', async () => {
    const { createPyq, getPyq } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyq(
      {
        questionText: 'Draft question',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      },
      'super-admin-001',
      'super_admin'
    );
    await expect(getPyq(created._id, 'student-001', 'student')).rejects.toThrow(/PYQ not found/);
  });

  it('student can see verified published PYQ', async () => {
    const { createPyq, getPyq } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyq(
      {
        questionText: 'Published question',
        marks: 5,
        year: 2023,
        session: 'Fall',
        verificationState: 'verified',
        status: 'published',
      },
      'super-admin-001',
      'super_admin'
    );
    const fetched = await getPyq(created._id, 'student-001', 'student');
    expect(fetched.questionText).toBe('Published question');
  });
});

describe('updatePyq', () => {
  it('updates a PYQ', async () => {
    const { createPyq, updatePyq } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyq(
      {
        questionText: 'Original question',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      },
      'super-admin-001',
      'super_admin'
    );
    const updated = await updatePyq(
      created._id,
      { questionText: 'Updated question', marks: 10 },
      'super-admin-001',
      'super_admin'
    );
    expect(updated.questionText).toBe('Updated question');
    expect(updated.marks).toBe(10);
    expect(updated.__v).toBe(1);
  });

  it('rejects update with version conflict', async () => {
    const { createPyq, updatePyq } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyq(
      {
        questionText: 'Original question',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      },
      'super-admin-001',
      'super_admin'
    );
    // First update bumps __v
    await updatePyq(created._id, { questionText: 'First update' }, 'super-admin-001', 'super_admin');
    // Stale update with old __v should conflict
    await expect(
      updatePyq(created._id, { questionText: 'Stale update', __v: 0 }, 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/Document has been modified/);
  });
});

describe('archivePyq', () => {
  it('archives a PYQ', async () => {
    const { createPyq, archivePyq } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyq(
      {
        questionText: 'To archive',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      },
      'super-admin-001',
      'super_admin'
    );
    const archived = await archivePyq(created._id, 'super-admin-001', 'super_admin');
    expect(archived.status).toBe('archived');
  });
});

describe('mapPyqToTopic', () => {
  it('maps PYQ to topic', async () => {
    const { createPyq, mapPyqToTopic } = await import('../src/modules/academic-catalogue/service.js');
    const pyq = await createPyq(
      {
        questionText: 'Test question',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      },
      'super-admin-001',
      'super_admin'
    );
    const mapped = await mapPyqToTopic(pyq._id, topicId, 'super-admin-001', 'super_admin');
    expect(mapped.topicMappings).toContain(topicId);
  });

  it('rejects duplicate mapping', async () => {
    const { createPyq, mapPyqToTopic } = await import('../src/modules/academic-catalogue/service.js');
    const pyq = await createPyq(
      {
        questionText: 'Test question',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      },
      'super-admin-001',
      'super_admin'
    );
    await mapPyqToTopic(pyq._id, topicId, 'super-admin-001', 'super_admin');
    await expect(
      mapPyqToTopic(pyq._id, topicId, 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/already mapped/);
  });
});

describe('unmapPyqFromTopic', () => {
  it('unmaps PYQ from topic', async () => {
    const { createPyq, mapPyqToTopic, unmapPyqFromTopic } = await import('../src/modules/academic-catalogue/service.js');
    const pyq = await createPyq(
      {
        questionText: 'Test question',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      },
      'super-admin-001',
      'super_admin'
    );
    await mapPyqToTopic(pyq._id, topicId, 'super-admin-001', 'super_admin');
    const unmapped = await unmapPyqFromTopic(pyq._id, topicId, 'super-admin-001', 'super_admin');
    expect(unmapped.topicMappings).not.toContain(topicId);
  });
});

describe('getPyqsByTopic', () => {
  it('returns PYQs for a topic', async () => {
    const { createPyq, mapPyqToTopic, getPyqsByTopic } = await import('../src/modules/academic-catalogue/service.js');
    const pyq = await createPyq(
      {
        questionText: 'Topic question',
        marks: 5,
        verificationState: 'verified',
        status: 'published',
        year: 2023,
        session: 'Fall',
      },
      'super-admin-001',
      'super_admin'
    );
    await mapPyqToTopic(pyq._id, topicId, 'super-admin-001', 'super_admin');
    const result = await getPyqsByTopic(topicId, 'super-admin-001', 'super_admin');
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.items.some((p) => p.questionText === 'Topic question')).toBe(true);
  });

  it('student only sees verified published PYQs for topic', async () => {
    const { createPyq, getPyqsByTopic } = await import('../src/modules/academic-catalogue/service.js');
    await createPyq(
      {
        questionText: 'Draft question',
        marks: 5,
        verificationState: 'pending',
        status: 'draft',
      },
      'super-admin-001',
      'super_admin'
    );
    const result = await getPyqsByTopic(topicId, 'student-001', 'student');
    expect(result.total).toBe(0);
  });
});

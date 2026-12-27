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
        if (typeof v === 'object' && v !== null) continue;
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
  MockPYQTopicMapping.findByIdAndDelete = async (id) => {
    store.delete(id);
    return { _id: id };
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
const pyqId = '0123456789abcdef01234570';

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
  store.set(pyqId, {
    _id: pyqId,
    _modelType: 'pyq',
    questionText: 'Test question',
    marks: 5,
    verificationState: 'pending',
    status: 'draft',
    topicMappings: [],
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createPyqTopicMapping', () => {
  it('creates a mapping as super_admin', async () => {
    const { createPyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    const mapping = await createPyqTopicMapping(
      { pyqId, topicId, status: 'pending' },
      'super-admin-001',
      'super_admin'
    );
    expect(mapping.pyqId).toBe(pyqId);
    expect(mapping.topicId).toBe(topicId);
    expect(mapping.status).toBe('pending');
    expect(mapping.mappedBy).toBe('super-admin-001');
  });

  it('creates a mapping as operator', async () => {
    const { createPyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    const mapping = await createPyqTopicMapping(
      { pyqId, topicId, status: 'pending' },
      'operator-001',
      'operator'
    );
    expect(mapping.pyqId).toBe(pyqId);
    expect(mapping.topicId).toBe(topicId);
  });

  it('rejects mapping creation by student', async () => {
    const { createPyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'student-001', 'student')
    ).rejects.toThrow(/Insufficient permissions/);
  });

  it('rejects duplicate active mapping pair', async () => {
    const { createPyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    await expect(
      createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/already mapped/);
  });

  it('allows mapping when previous mapping is archived', async () => {
    const { createPyqTopicMapping, archivePyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    const mapping = await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    await archivePyqTopicMapping(mapping._id, 'super-admin-001', 'super_admin');
    // Should be able to create a new mapping after archiving the old one
    const newMapping = await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    expect(newMapping.pyqId).toBe(pyqId);
    expect(newMapping.topicId).toBe(topicId);
  });

  it('rejects mapping to nonexistent topic', async () => {
    const { createPyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      createPyqTopicMapping({ pyqId, topicId: '000000000000000000000000', status: 'pending' }, 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/Topic not found/);
  });

  it('rejects mapping for nonexistent PYQ', async () => {
    const { createPyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      createPyqTopicMapping({ pyqId: '000000000000000000000000', topicId, status: 'pending' }, 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/PYQ not found/);
  });
});

describe('getPyqTopicMapping', () => {
  it('gets a mapping by ID', async () => {
    const { createPyqTopicMapping, getPyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    const fetched = await getPyqTopicMapping(created._id, 'super-admin-001', 'super_admin');
    expect(fetched._id).toBe(created._id);
    expect(fetched.pyqId).toBe(pyqId);
    expect(fetched.topicId).toBe(topicId);
  });

  it('returns 404 for nonexistent mapping', async () => {
    const { getPyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    await expect(getPyqTopicMapping('000000000000000000000000', 'super-admin-001', 'super_admin')).rejects.toThrow(
      /PYQ mapping not found/
    );
  });
});

describe('listPyqTopicMappings', () => {
  it('lists all mappings', async () => {
    const { createPyqTopicMapping, listPyqTopicMappings } = await import('../src/modules/academic-catalogue/service.js');
    await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    const result = await listPyqTopicMappings({}, 'super-admin-001', 'super_admin');
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(result.items)).toBe(true);
  });

  it('filters mappings by pyqId', async () => {
    const { createPyqTopicMapping, listPyqTopicMappings } = await import('../src/modules/academic-catalogue/service.js');
    await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    const result = await listPyqTopicMappings({ pyqId }, 'super-admin-001', 'super_admin');
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.items.every((m) => String(m.pyqId) === pyqId)).toBe(true);
  });

  it('filters mappings by topicId', async () => {
    const { createPyqTopicMapping, listPyqTopicMappings } = await import('../src/modules/academic-catalogue/service.js');
    await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    const result = await listPyqTopicMappings({ topicId }, 'super-admin-001', 'super_admin');
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.items.every((m) => String(m.topicId) === topicId)).toBe(true);
  });

  it('filters mappings by status', async () => {
    const { createPyqTopicMapping, listPyqTopicMappings } = await import('../src/modules/academic-catalogue/service.js');
    await createPyqTopicMapping({ pyqId, topicId, status: 'verified' }, 'super-admin-001', 'super_admin');
    const result = await listPyqTopicMappings({ status: 'verified' }, 'super-admin-001', 'super_admin');
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.items.every((m) => m.status === 'verified')).toBe(true);
  });

  it('returns empty when no mappings exist', async () => {
    const { listPyqTopicMappings } = await import('../src/modules/academic-catalogue/service.js');
    const result = await listPyqTopicMappings({}, 'super-admin-001', 'super_admin');
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });
});

describe('updatePyqTopicMapping', () => {
  it('updates a mapping status', async () => {
    const { createPyqTopicMapping, updatePyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    const updated = await updatePyqTopicMapping(
      created._id,
      { status: 'verified', reviewComment: 'Looks good' },
      'super-admin-001',
      'super_admin'
    );
    expect(updated.status).toBe('verified');
    expect(updated.reviewComment).toBe('Looks good');
    expect(updated.reviewedBy).toBe('super-admin-001');
    expect(updated.reviewedAt).toBeDefined();
    expect(updated.__v).toBe(1);
  });

  it('rejects update with version conflict', async () => {
    const { createPyqTopicMapping, updatePyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    await updatePyqTopicMapping(created._id, { status: 'verified' }, 'super-admin-001', 'super_admin');
    await expect(
      updatePyqTopicMapping(created._id, { status: 'pending', __v: 0 }, 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/Document has been modified/);
  });

  it('rejects update by student', async () => {
    const { createPyqTopicMapping, updatePyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    await expect(
      updatePyqTopicMapping(created._id, { status: 'verified' }, 'student-001', 'student')
    ).rejects.toThrow(/Insufficient permissions/);
  });
});

describe('archivePyqTopicMapping', () => {
  it('archives a mapping', async () => {
    const { createPyqTopicMapping, archivePyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    const archived = await archivePyqTopicMapping(created._id, 'super-admin-001', 'super_admin');
    expect(archived.status).toBe('archived');
  });
});

describe('deletePyqTopicMapping', () => {
  it('deletes a mapping', async () => {
    const { createPyqTopicMapping, deletePyqTopicMapping, getPyqTopicMapping } = await import('../src/modules/academic-catalogue/service.js');
    const created = await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    await deletePyqTopicMapping(created._id, 'super-admin-001', 'super_admin');
    await expect(getPyqTopicMapping(created._id, 'super-admin-001', 'super_admin')).rejects.toThrow(
      /PYQ mapping not found/
    );
  });
});

describe('getMappingsForPyq', () => {
  it('returns mappings for a PYQ', async () => {
    const { createPyqTopicMapping, getMappingsForPyq } = await import('../src/modules/academic-catalogue/service.js');
    await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    const result = await getMappingsForPyq(pyqId, 'super-admin-001', 'super_admin');
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.items.some((m) => String(m.pyqId) === pyqId)).toBe(true);
  });

  it('returns 404 for nonexistent PYQ', async () => {
    const { getMappingsForPyq } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      getMappingsForPyq('000000000000000000000000', 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/PYQ not found/);
  });
});

describe('getMappingsForTopic', () => {
  it('returns mappings for a topic', async () => {
    const { createPyqTopicMapping, getMappingsForTopic } = await import('../src/modules/academic-catalogue/service.js');
    await createPyqTopicMapping({ pyqId, topicId, status: 'pending' }, 'super-admin-001', 'super_admin');
    const result = await getMappingsForTopic(topicId, 'super-admin-001', 'super_admin');
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.items.some((m) => String(m.topicId) === topicId)).toBe(true);
  });

  it('returns 404 for nonexistent topic', async () => {
    const { getMappingsForTopic } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      getMappingsForTopic('000000000000000000000000', 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/Topic not found/);
  });
});

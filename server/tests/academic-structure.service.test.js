import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const store = new Map();

vi.mock('../src/modules/academic-catalogue/models.js', () => {
  function mockSave() {
    if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    store.set(this._id, this);
    return this;
  }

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
    const promise = Promise.resolve(store.get(id) || null);
    promise.lean = () => promise;
    return promise;
  }

  function mockFind(query) {
    const found = Array.from(store.values()).filter((d) => {
      if (query._modelType && d._modelType !== query._modelType) return false;
      const q = { ...query };
      delete q._modelType;
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) return false;
      }
      return true;
    });
    return {
      sort: () => ({
        skip: () => ({
          limit: () => ({
            lean: () => Promise.resolve(found),
          }),
        }),
        limit: () => ({
          lean: () => Promise.resolve(found),
        }),
        lean: () => Promise.resolve(found.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))),
      }),
      lean: () => Promise.resolve(found.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))),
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
  makeModel.countDocuments = async function (query) {
    let count = 0;
    for (const [, d] of store) {
      if (query._modelType && d._modelType !== query._modelType) continue;
      const q = { ...query };
      delete q._modelType;
      let match = true;
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) { match = false; break; }
      }
      if (match) count++;
    }
    return count;
  };
  makeModel.updateOne = async function (query, update) {
    for (const [, d] of store) {
      let match = true;
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) { match = false; break; }
      }
      if (match) {
        Object.assign(d, update);
        return { modifiedCount: 1 };
      }
    }
    return { modifiedCount: 0 };
  };

  function MockUnit(data) {
    makeModel.call(this, data, 'unit');
    if (data) Object.assign(this, data);
  }
  MockUnit.prototype = Object.create(makeModel.prototype);
  MockUnit.prototype.constructor = MockUnit;
  MockUnit.findOne = mockFindOne;
  MockUnit.findById = mockFindById;
  MockUnit.find = mockFind;
  MockUnit.updateOne = makeModel.updateOne;

  function MockChapter(data) {
    makeModel.call(this, data, 'chapter');
    if (data) Object.assign(this, data);
  }
  MockChapter.prototype = Object.create(makeModel.prototype);
  MockChapter.prototype.constructor = MockChapter;
  MockChapter.findOne = mockFindOne;
  MockChapter.findById = mockFindById;
  MockChapter.find = mockFind;
  MockChapter.updateOne = makeModel.updateOne;

  function MockTopic(data) {
    makeModel.call(this, data, 'topic');
    if (data) Object.assign(this, data);
  }
  MockTopic.prototype = Object.create(makeModel.prototype);
  MockTopic.prototype.constructor = MockTopic;
  MockTopic.findOne = mockFindOne;
  MockTopic.findById = mockFindById;
  MockTopic.find = mockFind;
  MockTopic.updateOne = makeModel.updateOne;

  return {
    Institution: makeModel,
    College: makeModel,
    Programme: makeModel,
    Discipline: makeModel,
    AcademicBatch: makeModel,
    CurriculumVersion: makeModel,
    Subject: makeModel,
    SubjectOffering: makeModel,
    Unit: MockUnit,
    Chapter: MockChapter,
    Topic: MockTopic,
  };
});

const subjectOfferingId = '0123456789abcdef01234567';
const subjectId = '0123456789abcdef01234568';

beforeEach(() => {
  store.clear();
  vi.restoreAllMocks();
  store.set(subjectOfferingId, {
    _id: subjectOfferingId,
    _modelType: 'subjectoffering',
    subjectId,
    institutionId: 'inst-001',
    name: 'Test Offering',
    version: '2024',
    availabilityScope: 'university_wide',
    applicabilityStatus: 'verified',
  });
  store.set(subjectId, {
    _id: subjectId,
    _modelType: 'subject',
    institutionId: 'inst-001',
    subjectCode: 'CS101',
    title: 'Computer Science',
    slug: 'computer-science',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createUnit', () => {
  it('creates a unit with unique unitNumber', async () => {
    const { createEntity } = await import('../src/modules/academic-catalogue/service.js');
    const unit = await createEntity('Unit', {
      subjectId,
      subjectOfferingId,
      unitNumber: 1,
      title: 'Unit 1',
      slug: 'unit-1',
      displayOrder: 0,
    }, 'actor-001');
    expect(unit.unitNumber).toBe(1);
    expect(unit.title).toBe('Unit 1');
    expect(unit.subjectOfferingId).toBe(subjectOfferingId);
    expect(unit.subjectId).toBe(subjectId);
  });

  it('rejects duplicate unitNumber in same subjectOffering', async () => {
    const { createEntity } = await import('../src/modules/academic-catalogue/service.js');
    await createEntity('Unit', {
      subjectId,
      subjectOfferingId,
      unitNumber: 1,
      title: 'Unit 1',
      slug: 'unit-1',
      displayOrder: 0,
    }, 'actor-001');
    await expect(
      createEntity('Unit', {
        subjectId,
        subjectOfferingId,
        unitNumber: 1,
        title: 'Unit 1 dup',
        slug: 'unit-1-dup',
        displayOrder: 1,
      }, 'actor-001')
    ).rejects.toThrow(/already exists/);
  });

  it('rejects invalid subjectOfferingId', async () => {
    const { createEntity } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      createEntity('Unit', {
        subjectId,
        subjectOfferingId: 'nonexistent',
        unitNumber: 1,
        title: 'Unit 1',
        slug: 'unit-1',
        displayOrder: 0,
      }, 'actor-001')
    ).rejects.toThrow(/does not exist/);
  });
});

describe('createChapter', () => {
  let unitId;

  beforeEach(async () => {
    const { createEntity } = await import('../src/modules/academic-catalogue/service.js');
    const unit = await createEntity('Unit', {
      subjectId,
      subjectOfferingId,
      unitNumber: 1,
      title: 'Unit 1',
      slug: 'unit-1',
      displayOrder: 0,
    }, 'actor-001');
    unitId = unit._id;
    await createEntity('Chapter', {
      subjectId,
      unitId,
      title: 'Chapter 1',
      slug: 'chapter-1',
      displayOrder: 0,
    }, 'actor-001');
  });

  it('creates a chapter with unique slug within unit', async () => {
    const { createEntity } = await import('../src/modules/academic-catalogue/service.js');
    const chapter = await createEntity('Chapter', {
      subjectId,
      unitId,
      title: 'Chapter 2',
      slug: 'chapter-2',
      displayOrder: 1,
    }, 'actor-001');
    expect(chapter.title).toBe('Chapter 2');
    expect(chapter.slug).toBe('chapter-2');
  });

  it('rejects duplicate slug within same unit', async () => {
    const { createEntity } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      createEntity('Chapter', {
        subjectId,
        unitId,
        title: 'Chapter 1 dup',
        slug: 'chapter-1',
        displayOrder: 2,
      }, 'actor-001')
    ).rejects.toThrow(/already exists/);
  });

  it('rejects chapter with mismatched subjectId', async () => {
    const { createEntity } = await import('../src/modules/academic-catalogue/service.js');
    // Create a different institution and subject first
    await createEntity('Institution', {
      _id: 'inst-002',
      code: 'MATH',
      slug: 'math',
      name: 'Math Institution',
      status: 'draft',
    }, 'actor-001');
    await createEntity('Subject', {
      _id: 'different-subject',
      institutionId: 'inst-002',
      subjectCode: 'MATH101',
      title: 'Mathematics',
      slug: 'mathematics',
    }, 'actor-001');
    await expect(
      createEntity('Chapter', {
        subjectId: 'different-subject',
        unitId,
        title: 'Chapter 3',
        slug: 'chapter-3',
        displayOrder: 2,
      }, 'actor-001')
    ).rejects.toThrow(/does not belong/);
  });
});

describe('createTopic', () => {
  let chapterId;
  let unitId;

  beforeEach(async () => {
    const { createEntity } = await import('../src/modules/academic-catalogue/service.js');
    const unit = await createEntity('Unit', {
      subjectId,
      subjectOfferingId,
      unitNumber: 1,
      title: 'Unit 1',
      slug: 'unit-1',
      displayOrder: 0,
    }, 'actor-001');
    unitId = unit._id;
    const chapter = await createEntity('Chapter', {
      subjectId,
      unitId,
      title: 'Chapter 1',
      slug: 'chapter-1',
      displayOrder: 0,
    }, 'actor-001');
    chapterId = chapter._id;
  });

  it('creates a topic with unique slug within chapter', async () => {
    const { createEntity } = await import('../src/modules/academic-catalogue/service.js');
    const topic = await createEntity('Topic', {
      subjectId,
      chapterId,
      unitId,
      title: 'Topic 1',
      slug: 'topic-1',
      displayOrder: 0,
    }, 'actor-001');
    expect(topic.title).toBe('Topic 1');
    expect(topic.chapterId).toBe(chapterId);
  });

  it('rejects duplicate slug within same chapter', async () => {
    const { createEntity } = await import('../src/modules/academic-catalogue/service.js');
    await createEntity('Topic', {
      subjectId,
      chapterId,
      unitId,
      title: 'Topic 1',
      slug: 'topic-1',
      displayOrder: 0,
    }, 'actor-001');
    await expect(
      createEntity('Topic', {
        subjectId,
        chapterId,
        unitId,
        title: 'Topic 1 dup',
        slug: 'topic-1',
        displayOrder: 1,
      }, 'actor-001')
    ).rejects.toThrow(/already exists/);
  });
});

describe('reorderEntities', () => {
  let unitId1;

  beforeEach(async () => {
    const { createEntity } = await import('../src/modules/academic-catalogue/service.js');
    const unit1 = await createEntity('Unit', {
      subjectId,
      subjectOfferingId,
      unitNumber: 1,
      title: 'Unit 1',
      slug: 'unit-1',
      displayOrder: 0,
    }, 'actor-001');
    unitId1 = unit1._id;
  });

  it('rejects ordering with unknown entity', async () => {
    const { reorderEntities } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      reorderEntities('Unit', 'subjectOfferingId', subjectOfferingId, [unitId1, 'nonexistent'], 'actor-001')
    ).rejects.toThrow(/do not exist/);
  });
});

describe('getUnitTree', () => {
  it('returns empty array when no units', async () => {
    const { getUnitTree } = await import('../src/modules/academic-catalogue/service.js');
    const tree = await getUnitTree(subjectOfferingId);
    expect(tree).toEqual([]);
  });

  it('returns unit tree with chapters and topics', async () => {
    const { createEntity, getUnitTree } = await import('../src/modules/academic-catalogue/service.js');
    const unit = await createEntity('Unit', {
      subjectId,
      subjectOfferingId,
      unitNumber: 1,
      title: 'Unit 1',
      slug: 'unit-1',
      displayOrder: 0,
    }, 'actor-001');
    const chapter = await createEntity('Chapter', {
      subjectId,
      unitId: unit._id,
      title: 'Chapter 1',
      slug: 'chapter-1',
      displayOrder: 0,
    }, 'actor-001');
    await createEntity('Topic', {
      subjectId,
      chapterId: chapter._id,
      unitId: unit._id,
      title: 'Topic 1',
      slug: 'topic-1',
      displayOrder: 0,
    }, 'actor-001');

    const tree = await getUnitTree(subjectOfferingId);
    expect(tree.length).toBe(1);
    expect(tree[0].chapters.length).toBeGreaterThan(0);
    expect(tree[0].chapters[0].title).toBe('Chapter 1');
    expect(tree[0].chapters[0].topics.length).toBe(1);
    expect(tree[0].chapters[0].topics[0].title).toBe('Topic 1');
  });
});

describe('optimistic concurrency', () => {
  it('rejects update with stale version', async () => {
    const { createEntity, updateEntity } = await import('../src/modules/academic-catalogue/service.js');
    const unit = await createEntity('Unit', {
      subjectId,
      subjectOfferingId,
      unitNumber: 1,
      title: 'Unit 1',
      slug: 'unit-1',
      displayOrder: 0,
    }, 'actor-001');
    await expect(
      updateEntity('Unit', unit._id, { title: 'Updated', __v: '999' }, 'actor-001')
    ).rejects.toThrow(/Document has been modified/);
  });
});

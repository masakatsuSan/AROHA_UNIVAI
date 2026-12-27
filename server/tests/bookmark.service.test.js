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
const topicId = '0123456789abcdef01234564';
const pyqId = '0123456789abcdef01234565';
const subjectOfferingId = '0123456789abcdef01234567';

beforeEach(() => {
  store.clear();
  store.set(topicId, {
    _id: topicId,
    _modelType: 'topic',
    subjectId: 'subj-1',
    subjectOfferingId,
    title: 'Topic 1',
    slug: 'topic-1',
    status: 'published',
  });
  store.set(pyqId, {
    _id: pyqId,
    _modelType: 'pyq',
    questionText: 'What is the capital?',
    verificationState: 'verified',
    status: 'published',
    topicMappings: [topicId],
  });
  store.set(subjectOfferingId, {
    _id: subjectOfferingId,
    _modelType: 'subjectoffering',
    status: 'published',
    applicabilityStatus: 'verified',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('addBookmark', () => {
  it('adds a bookmark for a topic', async () => {
    const { addBookmark } = await import('../src/modules/academic-catalogue/service.js');
    const bookmark = await addBookmark(userId, 'topic', topicId, subjectOfferingId);
    expect(bookmark.userId).toBe(userId);
    expect(bookmark.entityType).toBe('topic');
    expect(bookmark.entityId).toBe(topicId);
    expect(bookmark.subjectOfferingId).toBe(subjectOfferingId);
  });

  it('adds a bookmark for a pyq', async () => {
    const { addBookmark } = await import('../src/modules/academic-catalogue/service.js');
    const bookmark = await addBookmark(userId, 'pyq', pyqId);
    expect(bookmark.entityType).toBe('pyq');
    expect(bookmark.entityId).toBe(pyqId);
  });

  it('rejects invalid entity type', async () => {
    const { addBookmark } = await import('../src/modules/academic-catalogue/service.js');
    await expect(addBookmark(userId, 'chapter', topicId)).rejects.toThrow(/Invalid entity type/);
  });

  it('rejects nonexistent topic', async () => {
    const { addBookmark } = await import('../src/modules/academic-catalogue/service.js');
    await expect(addBookmark(userId, 'topic', '000000000000000000000000')).rejects.toThrow(/Topic not found/);
  });

  it('rejects duplicate bookmark', async () => {
    const { addBookmark } = await import('../src/modules/academic-catalogue/service.js');
    await addBookmark(userId, 'topic', topicId, subjectOfferingId);
    await expect(addBookmark(userId, 'topic', topicId, subjectOfferingId)).rejects.toThrow(/already bookmarked/);
  });

  it('rejects topic offering mismatch', async () => {
    const { addBookmark } = await import('../src/modules/academic-catalogue/service.js');
    await expect(addBookmark(userId, 'topic', topicId, '000000000000000000000001')).rejects.toMatchObject({
      code: 'ENTITY_OFFERING_MISMATCH',
    });
  });
});

describe('removeBookmark', () => {
  it('removes an existing bookmark by entity', async () => {
    const { addBookmark, removeBookmark } = await import('../src/modules/academic-catalogue/service.js');
    await addBookmark(userId, 'topic', topicId, subjectOfferingId);
    const removed = await removeBookmark(userId, 'topic', topicId);
    expect(removed._id).toBeDefined();
  });

  it('returns 404 when bookmark does not exist', async () => {
    const { removeBookmark } = await import('../src/modules/academic-catalogue/service.js');
    await expect(removeBookmark(userId, 'topic', topicId)).rejects.toThrow(/Bookmark not found/);
  });
});

describe('removeBookmarkById', () => {
  it('removes a bookmark by its own id when owned by the user', async () => {
    const { addBookmark, removeBookmarkById } = await import('../src/modules/academic-catalogue/service.js');
    const created = await addBookmark(userId, 'topic', topicId, subjectOfferingId);
    const removed = await removeBookmarkById(userId, created._id);
    expect(removed._id).toBe(created._id);
  });

  it('returns 404 when the bookmark belongs to another user', async () => {
    const { addBookmark, removeBookmarkById } = await import('../src/modules/academic-catalogue/service.js');
    const created = await addBookmark(userId, 'topic', topicId, subjectOfferingId);
    await expect(removeBookmarkById('other-user', created._id)).rejects.toThrow(/Bookmark not found/);
  });

  it('returns 404 for nonexistent bookmark id', async () => {
    const { removeBookmarkById } = await import('../src/modules/academic-catalogue/service.js');
    await expect(removeBookmarkById(userId, '000000000000000000000000')).rejects.toThrow(/Bookmark not found/);
  });
});

describe('listBookmarks', () => {
  it('lists bookmarks for a user', async () => {
    const { addBookmark, listBookmarks } = await import('../src/modules/academic-catalogue/service.js');
    await addBookmark(userId, 'topic', topicId, subjectOfferingId);
    await addBookmark(userId, 'pyq', pyqId);
    const result = await listBookmarks(userId, {});
    expect(result.total).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(result.items)).toBe(true);
  });

  it('filters by entity type', async () => {
    const { addBookmark, listBookmarks } = await import('../src/modules/academic-catalogue/service.js');
    await addBookmark(userId, 'topic', topicId, subjectOfferingId);
    await addBookmark(userId, 'pyq', pyqId);
    const result = await listBookmarks(userId, { entityType: 'topic' });
    expect(result.items.every((b) => b.entityType === 'topic')).toBe(true);
  });

  it('returns empty when no bookmarks', async () => {
    const { listBookmarks } = await import('../src/modules/academic-catalogue/service.js');
    const result = await listBookmarks(userId, {});
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });
});

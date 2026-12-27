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
  makeModel.findByIdAndDelete = async (id) => {
    const found = store.get(id);
    if (found) store.delete(id);
    return found;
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

  function MockFileUpload(data) {
    makeModel.call(this, data, 'fileupload');
    if (data) Object.assign(this, data);
  }
  MockFileUpload.prototype = Object.create(makeModel.prototype);
  MockFileUpload.prototype.constructor = MockFileUpload;
  MockFileUpload.findOne = mockFindOne;
  MockFileUpload.findById = mockFindById;
  MockFileUpload.find = mockFind;
  MockFileUpload.countDocuments = makeModel.countDocuments;
  MockFileUpload.findByIdAndDelete = makeModel.findByIdAndDelete;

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
    PYQ: makeModel,
    PYQTopicMapping: makeModel,
    FileUpload: MockFileUpload,
  };
});

vi.mock('../src/modules/auth/service.js', () => ({
  checkScope: async () => true,
}));

vi.mock('../../shared/storage/storage.js', () => {
  const uploadStore = new Map();
  return {
    generateStorageKey: () => `storage-key-${Date.now()}`,
    storeFile: async (key, buffer) => {
      uploadStore.set(key, buffer);
      return `/storage/${key}`;
    },
    deleteFile: async (key) => {
      uploadStore.delete(key);
    },
    generateSignedUrl: (storageKey, baseUrl) => `${baseUrl}?token=signed-token-${storageKey}`,
    validateSignedToken: (token) => {
      if (token && token.startsWith('signed-token-')) return token.replace('signed-token-', '');
      return null;
    },
    getMaxFileSize: () => 10 * 1024 * 1024,
    isAllowedMimeType: (mimeType) => ['application/pdf', 'image/png', 'image/jpeg'].includes(mimeType.toLowerCase()),
    clearSignedUrlStore: () => uploadStore.clear(),
    getStorageDir: () => '/test/storage',
  };
});

const subjectId = '0123456789abcdef01234561';
const topicId = '0123456789abcdef01234564';
const chapterId = '0123456789abcdef01234563';

beforeEach(() => {
  store.clear();
  vi.restoreAllMocks();

  store.set(subjectId, {
    _id: subjectId,
    _modelType: 'subject',
    subjectCode: 'CS101',
    title: 'Computer Science',
    slug: 'computer-science',
  });

  store.set(topicId, {
    _id: topicId,
    _modelType: 'topic',
    subjectId,
    subjectOfferingId: '0123456789abcdef01234567',
    chapterId: '0123456789abcdef01234565',
    title: 'Topic 1',
    slug: 'topic-1',
  });

  store.set(chapterId, {
    _id: chapterId,
    _modelType: 'chapter',
    subjectId,
    unitId: '0123456789abcdef01234562',
    title: 'Chapter 1',
    slug: 'chapter-1',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('initiateUpload', () => {
  it('creates an upload record as super_admin', async () => {
    const { initiateUpload } = await import('../src/modules/academic-catalogue/service.js');
    const upload = await initiateUpload(
      {
        originalName: 'diagram.png',
        mimeType: 'image/png',
        fileSize: 1024,
        topicId,
      },
      'super-admin-001',
      'super_admin'
    );
    expect(upload.originalName).toBe('diagram.png');
    expect(upload.mimeType).toBe('image/png');
    expect(upload.fileSize).toBe(1024);
    expect(upload.status).toBe('pending');
    expect(upload.uploadedBy).toBe('super-admin-001');
    expect(upload.storageKey).toBeDefined();
    expect(upload.expiresAt).toBeDefined();
  });

  it('rejects upload by student', async () => {
    const { initiateUpload } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      initiateUpload(
        { originalName: 'test.pdf', mimeType: 'application/pdf', fileSize: 1024 },
        'student-001',
        'student'
      )
    ).rejects.toThrow(/Insufficient permissions/);
  });

  it('rejects invalid MIME type', async () => {
    const { initiateUpload } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      initiateUpload(
        { originalName: 'test.exe', mimeType: 'application/x-msdownload', fileSize: 1024 },
        'super-admin-001',
        'super_admin'
      )
    ).rejects.toThrow(/not allowed/);
  });

  it('rejects file too large', async () => {
    const { initiateUpload } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      initiateUpload(
        { originalName: 'big.pdf', mimeType: 'application/pdf', fileSize: 100 * 1024 * 1024 },
        'super-admin-001',
        'super_admin'
      )
    ).rejects.toThrow(/exceeds maximum/);
  });
});

describe('completeUpload', () => {
  it('completes a pending upload', async () => {
    const { initiateUpload, completeUpload } = await import('../src/modules/academic-catalogue/service.js');
    const upload = await initiateUpload(
      { originalName: 'test.pdf', mimeType: 'application/pdf', fileSize: 1024, topicId },
      'super-admin-001',
      'super_admin'
    );
    const completed = await completeUpload(upload._id, 'abc123checksum', 'super-admin-001', 'super_admin');
    expect(completed.status).toBe('completed');
    expect(completed.checksum).toBe('abc123checksum');
    expect(completed.uploadedAt).toBeDefined();
  });

  it('rejects completing non-pending upload', async () => {
    const { initiateUpload, completeUpload } = await import('../src/modules/academic-catalogue/service.js');
    const upload = await initiateUpload(
      { originalName: 'test.pdf', mimeType: 'application/pdf', fileSize: 1024, topicId },
      'super-admin-001',
      'super_admin'
    );
    await completeUpload(upload._id, 'abc123', 'super-admin-001', 'super_admin');
    await expect(
      completeUpload(upload._id, 'abc123', 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/Cannot complete upload in 'completed' state/);
  });

  it('returns 404 for nonexistent upload', async () => {
    const { completeUpload } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      completeUpload('000000000000000000000000', 'abc123', 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/Upload not found/);
  });
});

describe('getUpload', () => {
  it('gets an upload by ID', async () => {
    const { initiateUpload, getUpload } = await import('../src/modules/academic-catalogue/service.js');
    const created = await initiateUpload(
      { originalName: 'test.pdf', mimeType: 'application/pdf', fileSize: 1024 },
      'super-admin-001',
      'super_admin'
    );
    const fetched = await getUpload(created._id, 'super-admin-001', 'super_admin');
    expect(fetched._id).toBe(created._id);
    expect(fetched.originalName).toBe('test.pdf');
  });

  it('returns 404 for nonexistent upload', async () => {
    const { getUpload } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      getUpload('000000000000000000000000', 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/Upload not found/);
  });
});

describe('listUploads', () => {
  it('lists uploads', async () => {
    const { initiateUpload, listUploads } = await import('../src/modules/academic-catalogue/service.js');
    await initiateUpload(
      { originalName: 'test1.pdf', mimeType: 'application/pdf', fileSize: 1024, topicId },
      'super-admin-001',
      'super_admin'
    );
    const result = await listUploads({}, 'super-admin-001', 'super_admin');
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(result.items)).toBe(true);
  });

  it('filters uploads by status', async () => {
    const { initiateUpload, completeUpload, listUploads } = await import('../src/modules/academic-catalogue/service.js');
    const created = await initiateUpload(
      { originalName: 'test.pdf', mimeType: 'application/pdf', fileSize: 1024, topicId },
      'super-admin-001',
      'super_admin'
    );
    await completeUpload(created._id, 'abc123', 'super-admin-001', 'super_admin');
    const result = await listUploads({ status: 'completed' }, 'super-admin-001', 'super_admin');
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.items.every((u) => u.status === 'completed')).toBe(true);
  });

  it('returns empty when no uploads', async () => {
    const { listUploads } = await import('../src/modules/academic-catalogue/service.js');
    const result = await listUploads({}, 'super-admin-001', 'super_admin');
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });
});

describe('archiveUpload', () => {
  it('archives an upload', async () => {
    const { initiateUpload, archiveUpload } = await import('../src/modules/academic-catalogue/service.js');
    const created = await initiateUpload(
      { originalName: 'test.pdf', mimeType: 'application/pdf', fileSize: 1024 },
      'super-admin-001',
      'super_admin'
    );
    const archived = await archiveUpload(created._id, 'super-admin-001', 'super_admin');
    expect(archived.status).toBe('archived');
  });
});

describe('deleteUpload', () => {
  it('deletes an upload', async () => {
    const { initiateUpload, deleteUpload, getUpload } = await import('../src/modules/academic-catalogue/service.js');
    const created = await initiateUpload(
      { originalName: 'test.pdf', mimeType: 'application/pdf', fileSize: 1024 },
      'super-admin-001',
      'super_admin'
    );
    await deleteUpload(created._id, 'super-admin-001', 'super_admin');
    await expect(
      getUpload(created._id, 'super-admin-001', 'super_admin')
    ).rejects.toThrow(/Upload not found/);
  });
});

describe('scope enforcement', () => {
  it('operator with scope can initiate upload', async () => {
    const { initiateUpload } = await import('../src/modules/academic-catalogue/service.js');
    const upload = await initiateUpload(
      { originalName: 'test.pdf', mimeType: 'application/pdf', fileSize: 1024, topicId },
      'operator-001',
      'operator'
    );
    expect(upload.status).toBe('pending');
  });
});

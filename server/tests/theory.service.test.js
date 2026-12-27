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
        if (typeof v === 'object' && v !== null) continue;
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
        if (typeof v === 'object' && v !== null) continue;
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

  function MockTopic(data) {
    makeModel.call(this, data, 'topic');
    if (data) Object.assign(this, data);
  }
  MockTopic.prototype = Object.create(makeModel.prototype);
  MockTopic.prototype.constructor = MockTopic;
  MockTopic.findOne = mockFindOne;
  MockTopic.findById = mockFindById;
  MockTopic.find = mockFind;

  function MockTheoryContent(data) {
    makeModel.call(this, data, 'theorycontent');
    if (data) Object.assign(this, data);
  }
  MockTheoryContent.prototype = Object.create(makeModel.prototype);
  MockTheoryContent.prototype.constructor = MockTheoryContent;
  MockTheoryContent.findOne = mockFindOne;
  MockTheoryContent.findById = mockFindById;
  MockTheoryContent.find = mockFind;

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
    TheoryContent: MockTheoryContent,
  };
});

vi.mock('../src/modules/auth/service.js', () => ({
  checkScope: async () => true,
  auditLog: async () => ({}),
}));

const topicId = '0123456789abcdef01234567';
const topicId2 = '0123456789abcdef01234568';

beforeEach(() => {
  store.clear();
  vi.restoreAllMocks();
  store.set(topicId, {
    _id: topicId,
    _modelType: 'topic',
    subjectId: '0123456789abcdef01234569',
    subjectCode: 'CS101',
    title: 'Programming',
    slug: 'programming',
  });
  store.set(topicId2, {
    _id: topicId2,
    _modelType: 'topic',
    subjectId: '0123456789abcdef01234569',
    subjectCode: 'CS101',
    title: 'Data Structures',
    slug: 'data-structures',
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createTheoryContent', () => {
  it('creates a draft theory content with version 1', async () => {
    const { createTheoryContent } = await import('../src/modules/academic-catalogue/service.js');
    const blocks = [
      { type: 'objectives', content: 'Understand basics', order: 0 },
      { type: 'concept', content: 'This is a concept', order: 1 },
    ];
    const result = await createTheoryContent(topicId, blocks, 'Initial draft', 'actor-001');
    expect(result.topicId).toBe(topicId);
    expect(result.version).toBe(1);
    expect(result.status).toBe('draft');
    expect(result.blocks.length).toBe(2);
    expect(result.blocks[0].type).toBe('objectives');
    expect(result.blocks[0].content).toBe('Understand basics');
    expect(result.blocks[0].order).toBe(0);
  });

  it('creates version 2 for same topic', async () => {
    const { createTheoryContent } = await import('../src/modules/academic-catalogue/service.js');
    await createTheoryContent(topicId, [{ type: 'concept', content: 'v1', order: 0 }], 'v1', 'actor-001');
    const result = await createTheoryContent(topicId, [{ type: 'concept', content: 'v2', order: 0 }], 'v2', 'actor-001');
    expect(result.version).toBe(2);
    expect(result.parentVersionId).toBeDefined();
  });

  it('rejects topic not found', async () => {
    const { createTheoryContent } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      createTheoryContent('nonexistent-topic', [{ type: 'concept', content: 'test', order: 0 }], 'test', 'actor-001')
    ).rejects.toThrow(/Topic not found/);
  });
});

describe('getTheoryContentByTopic', () => {
  it('returns empty when no theory content', async () => {
    const { getTheoryContentByTopic } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getTheoryContentByTopic(topicId2);
    expect(result.topicId).toBe(topicId2);
    expect(result.published).toBeNull();
    expect(result.draft).toBeNull();
  });

  it('returns published and draft content', async () => {
    const { createTheoryContent, submitForReview, approveVersion, publishVersion, getTheoryContentByTopic } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'draft', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    await approveVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    await publishVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    const result = await getTheoryContentByTopic(topicId);
    expect(result.published.version).toBe(1);
    expect(result.published.status).toBe('published');
    expect(result.draft).toBeNull();
  });
});

describe('getTheoryContentVersions', () => {
  it('returns version history', async () => {
    const { createTheoryContent, submitForReview, approveVersion, publishVersion, getTheoryContentVersions } = await import('../src/modules/academic-catalogue/service.js');
    const v1 = await createTheoryContent(topicId, [{ type: 'concept', content: 'v1', order: 0 }], 'v1', 'actor-001');
    await submitForReview(topicId, v1.version, 'actor-001', 'operator', undefined);
    await approveVersion(topicId, v1.version, 'super-admin-001', 'super_admin', undefined);
    await publishVersion(topicId, v1.version, 'super-admin-001', 'super_admin', undefined);
    await createTheoryContent(topicId, [{ type: 'concept', content: 'v2', order: 0 }], 'v2', 'actor-001');
    const versions = await getTheoryContentVersions(topicId);
    expect(versions.length).toBe(2);
    expect(versions[0].version).toBe(2);
    expect(versions[1].version).toBe(1);
  });
});

describe('publishTheoryContent', () => {
  it('publishes an approved draft', async () => {
    const { createTheoryContent, submitForReview, approveVersion, publishVersion } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    await approveVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    const published = await publishVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    expect(published.status).toBe('published');
    expect(published.publishedAt).toBeDefined();
    expect(published.publishedBy).toBe('super-admin-001');
  });

  it('rejects publishing non-approved version', async () => {
    const { createTheoryContent, submitForReview, approveVersion, publishVersion } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    await approveVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    await publishVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    await expect(
      publishVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined)
    ).rejects.toThrow(/version is in 'published' state, expected 'approved'/);
  });

  it('rejects publishing nonexistent version', async () => {
    const { publishVersion } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      publishVersion(topicId, 999, 'super-admin-001', 'super_admin', undefined)
    ).rejects.toThrow(/Theory content version not found/);
  });

  it('rejects publish by non-super-admin', async () => {
    const { createTheoryContent, submitForReview, approveVersion, publishVersion } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    await approveVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    await expect(
      publishVersion(topicId, draft.version, 'actor-001', 'operator', undefined)
    ).rejects.toThrow(/publish requires super_admin role/);
  });
});

describe('createDraftFromVersion', () => {
  it('creates a new draft from a published version', async () => {
    const { createTheoryContent, submitForReview, approveVersion, publishVersion, createDraftFromVersion } = await import('../src/modules/academic-catalogue/service.js');
    const v1 = await createTheoryContent(topicId, [{ type: 'concept', content: 'original', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, v1.version, 'actor-001', 'operator', undefined);
    await approveVersion(topicId, v1.version, 'super-admin-001', 'super_admin', undefined);
    await publishVersion(topicId, v1.version, 'super-admin-001', 'super_admin', undefined);
    const draft = await createDraftFromVersion(topicId, v1.version, 'actor-001');
    expect(draft.version).toBe(2);
    expect(draft.status).toBe('draft');
    expect(draft.blocks[0].content).toBe('original');
    expect(draft.parentVersionId).toBe(v1._id);
  });

  it('rejects creating draft from non-published version', async () => {
    const { createTheoryContent, createDraftFromVersion } = await import('../src/modules/academic-catalogue/service.js');
    await createTheoryContent(topicId, [{ type: 'concept', content: 'draft only', order: 0 }], 'initial', 'actor-001');
    await expect(
      createDraftFromVersion(topicId, 1, 'actor-001')
    ).rejects.toThrow(/Published version not found/);
  });
});

describe('submitForReview', () => {
  it('transitions draft to in_review', async () => {
    const { createTheoryContent, submitForReview } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    const submitted = await submitForReview(topicId, draft.version, 'actor-001', 'operator', 'Ready for review');
    expect(submitted.status).toBe('in_review');
    expect(submitted.reviewComment).toBe('Ready for review');
    expect(submitted.reviewedBy).toBe('actor-001');
  });

  it('rejects submitting non-draft version', async () => {
    const { createTheoryContent, submitForReview, approveVersion, publishVersion } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    await approveVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    await publishVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    await expect(
      submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined)
    ).rejects.toThrow(/version is in 'published' state, expected 'draft'/);
  });
});

describe('requestChanges', () => {
  it('transitions in_review to changes_requested', async () => {
    const { createTheoryContent, submitForReview, requestChanges } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    const result = await requestChanges(topicId, draft.version, 'super-admin-001', 'super_admin', 'Needs more examples');
    expect(result.status).toBe('changes_requested');
    expect(result.reviewComment).toBe('Needs more examples');
  });

  it('rejects request changes without comment', async () => {
    const { createTheoryContent, submitForReview, requestChanges } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    await expect(
      requestChanges(topicId, draft.version, 'super-admin-001', 'super_admin', '')
    ).rejects.toThrow(/Comment is required/);
  });

  it('rejects request changes by non-super-admin', async () => {
    const { createTheoryContent, submitForReview, requestChanges } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    await expect(
      requestChanges(topicId, draft.version, 'actor-001', 'operator', 'Needs work')
    ).rejects.toThrow(/request_changes requires super_admin role/);
  });
});

describe('approveVersion', () => {
  it('transitions in_review to approved', async () => {
    const { createTheoryContent, submitForReview, approveVersion } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    const result = await approveVersion(topicId, draft.version, 'super-admin-001', 'super_admin', 'Looks good');
    expect(result.status).toBe('approved');
    expect(result.reviewComment).toBe('Looks good');
  });

  it('rejects approve by non-super-admin', async () => {
    const { createTheoryContent, submitForReview, approveVersion } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    await expect(
      approveVersion(topicId, draft.version, 'actor-001', 'operator', undefined)
    ).rejects.toThrow(/approve requires super_admin role/);
  });
});

describe('archiveVersion', () => {
  it('transitions published to archived', async () => {
    const { createTheoryContent, submitForReview, approveVersion, publishVersion, archiveVersion } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    await approveVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    await publishVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    const result = await archiveVersion(topicId, draft.version, 'super-admin-001', 'super_admin', 'Outdated content');
    expect(result.status).toBe('archived');
    expect(result.reviewComment).toBe('Outdated content');
  });

  it('rejects archive by non-super-admin', async () => {
    const { createTheoryContent, submitForReview, approveVersion, publishVersion, archiveVersion } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    await approveVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    await publishVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    await expect(
      archiveVersion(topicId, draft.version, 'actor-001', 'operator', undefined)
    ).rejects.toThrow(/archive requires super_admin role/);
  });
});

describe('getReviewQueue', () => {
  it('returns items in review queue', async () => {
    const { createTheoryContent, submitForReview, getReviewQueue } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'test', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    const result = await getReviewQueue('super-admin-001', 'super_admin');
    expect(result.items.length).toBeGreaterThanOrEqual(1);
    expect(result.total).toBeGreaterThanOrEqual(1);
  });

  it('returns empty when no items in review', async () => {
    const { getReviewQueue } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getReviewQueue('super-admin-001', 'super_admin');
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });
});

describe('autosaveTheoryContent', () => {
  it('updates an existing draft with new blocks and increments __v', async () => {
    const { createTheoryContent, autosaveTheoryContent } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'original', order: 0 }], 'initial', 'actor-001');
    expect(draft.__v).toBe(0);

    const updated = await autosaveTheoryContent(
      topicId,
      draft.version,
      [{ type: 'concept', content: 'updated content', order: 0 }],
      'autosave update',
      'actor-001',
      draft.__v
    );
    expect(updated.status).toBe('draft');
    expect(updated.version).toBe(draft.version);
    expect(updated.blocks[0].content).toBe('updated content');
    expect(updated.__v).toBe(1);
    expect(updated.changeSummary).toBe('autosave update');
  });

  it('rejects autosaving nonexistent draft', async () => {
    const { autosaveTheoryContent } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      autosaveTheoryContent(topicId, 999, [{ type: 'concept', content: 'test', order: 0 }], 'test', 'actor-001', 0)
    ).rejects.toThrow(/Draft version not found/);
  });

  it('rejects autosave on version mismatch (concurrency conflict)', async () => {
    const { createTheoryContent, autosaveTheoryContent } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'v1', order: 0 }], 'initial', 'actor-001');
    // Simulate another user updated the draft (__v is now 1)
    await autosaveTheoryContent(
      topicId,
      draft.version,
      [{ type: 'concept', content: 'other user edit', order: 0 }],
      'other edit',
      'actor-002',
      draft.__v
    );
    // This request expects __v=0 but it's now 1
    await expect(
      autosaveTheoryContent(
        topicId,
        draft.version,
        [{ type: 'concept', content: 'stale edit', order: 0 }],
        'stale edit',
        'actor-001',
        0
      )
    ).rejects.toThrow(/Document has been modified by another user/);
  });

  it('succeeds when expectedVersion matches current __v', async () => {
    const { createTheoryContent, autosaveTheoryContent } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'v1', order: 0 }], 'initial', 'actor-001');
    const updated = await autosaveTheoryContent(
      topicId,
      draft.version,
      [{ type: 'concept', content: 'v1 updated', order: 0 }],
      'update',
      'actor-001',
      draft.__v
    );
    expect(updated.__v).toBe(1);
  });
});

describe('getTheoryContentPreview', () => {
  it('returns published content only (not draft)', async () => {
    const { createTheoryContent, submitForReview, approveVersion, publishVersion, getTheoryContentPreview } = await import('../src/modules/academic-catalogue/service.js');
    const draft = await createTheoryContent(topicId, [{ type: 'concept', content: 'draft only', order: 0 }], 'initial', 'actor-001');
    await submitForReview(topicId, draft.version, 'actor-001', 'operator', undefined);
    await approveVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    await publishVersion(topicId, draft.version, 'super-admin-001', 'super_admin', undefined);
    const result = await getTheoryContentPreview(topicId);
    expect(result.topicId).toBe(topicId);
    expect(result.published).not.toBeNull();
    expect(result.published.status).toBe('published');
    expect(result.published.version).toBe(1);
  });

  it('returns null when no published content exists', async () => {
    const { getTheoryContentPreview } = await import('../src/modules/academic-catalogue/service.js');
    const result = await getTheoryContentPreview(topicId2);
    expect(result.topicId).toBe(topicId2);
    expect(result.published).toBeNull();
  });
});

describe('compareTheoryContentVersions', () => {
  it('returns both versions for comparison', async () => {
    const { createTheoryContent, submitForReview, approveVersion, publishVersion, compareTheoryContentVersions } = await import('../src/modules/academic-catalogue/service.js');
    const v1 = await createTheoryContent(topicId, [{ type: 'concept', content: 'v1 content', order: 0 }], 'v1', 'actor-001');
    await submitForReview(topicId, v1.version, 'actor-001', 'operator', undefined);
    await approveVersion(topicId, v1.version, 'super-admin-001', 'super_admin', undefined);
    await publishVersion(topicId, v1.version, 'super-admin-001', 'super_admin', undefined);
    await createTheoryContent(topicId, [{ type: 'concept', content: 'v2 content', order: 0 }], 'v2', 'actor-001');

    const comparison = await compareTheoryContentVersions(topicId, 1, 2);
    expect(comparison.topicId).toBe(topicId);
    expect(comparison.versionA.version).toBe(1);
    expect(comparison.versionA.blocks[0].content).toBe('v1 content');
    expect(comparison.versionB.version).toBe(2);
    expect(comparison.versionB.blocks[0].content).toBe('v2 content');
  });

  it('rejects when version A not found', async () => {
    const { compareTheoryContentVersions } = await import('../src/modules/academic-catalogue/service.js');
    await expect(
      compareTheoryContentVersions(topicId, 999, 1)
    ).rejects.toThrow(/Version 999 not found/);
  });

  it('rejects when version B not found', async () => {
    const { createTheoryContent, compareTheoryContentVersions } = await import('../src/modules/academic-catalogue/service.js');
    await createTheoryContent(topicId, [{ type: 'concept', content: 'only version', order: 0 }], 'v1', 'actor-001');
    await expect(
      compareTheoryContentVersions(topicId, 1, 999)
    ).rejects.toThrow(/Version 999 not found/);
  });
});

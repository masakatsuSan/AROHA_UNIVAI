import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const topicStore = new Map();
const theoryStore = new Map();
const pyqStore = new Map();
const mappingStore = new Map();
const reportStore = new Map();
const eventStore = new Map();
const userStore = new Map();
const assignmentStore = new Map();
const auditStore = new Map();

function mockSave() {
  if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const store = this.constructor.store || topicStore;
  store.set(this._id, this);
  return Promise.resolve(this);
}

function chainable(initialResult, store) {
  const target = store || topicStore;
  let result = initialResult;
  let skipN = 0;
  let limitN = null;
  const thenable = {
    sort: (criteria) => {
      if (Array.isArray(result) && criteria && typeof criteria === 'object') {
        const keys = Object.keys(criteria);
        for (const k of keys) {
          const dir = criteria[k];
          result = [...result].sort((a, b) => (dir === -1 ? b[k] - a[k] : a[k] - b[k]));
        }
      }
      return thenable;
    },
    skip: (n) => {
      skipN = Number(n) || 0;
      return thenable;
    },
    limit: (n) => {
      limitN = Number(n) || null;
      return thenable;
    },
    lean: () => {
      let sliced = result;
      if (skipN) sliced = sliced.slice(skipN);
      if (limitN !== null) sliced = sliced.slice(0, limitN);
      return Promise.resolve(sliced);
    },
  };
  return thenable;
}

function makeModel(data, store) {
  if (data) Object.assign(this, data);
  if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  this.store = store;
  if (this.__v === undefined) this.__v = 0;
  this.createdAt = this.createdAt || new Date();
  this.updatedAt = this.updatedAt || new Date();
}
makeModel.prototype.save = mockSave;
makeModel.prototype.toObject = function () {
  return { ...this };
};

function mockFind(query, store) {
  const target = store || topicStore;
  const found = Array.from(target.values()).filter((d) => {
    const q = { ...query };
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
  const docs = found.map((d) => new makeModel(d, target));
  return chainable(docs, target);
}

function mockCountDocuments(query, store) {
  const target = store || topicStore;
  const found = Array.from(target.values()).filter((d) => {
    const q = { ...query };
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
  return Promise.resolve(found.length);
}

function mockDistinct(field, query, store) {
  const target = store || topicStore;
  const found = Array.from(target.values()).filter((d) => {
    const q = { ...query };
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
  return Promise.resolve([...new Set(found.map((d) => d[field]))]);
}

vi.mock('../src/modules/academic-catalogue/models.js', () => {
  function Topic(data) {
    makeModel.call(this, data, topicStore);
  }
  Topic.store = topicStore;
  Topic.prototype = Object.create(makeModel.prototype);
  Topic.prototype.constructor = Topic;
  Topic.prototype.save = mockSave;
  Topic.prototype.toObject = function () {
    return { ...this };
  };
  Topic.find = (q) => mockFind(q, topicStore);
  Topic.countDocuments = (q) => mockCountDocuments(q, topicStore);

  function TheoryContent(data) {
    makeModel.call(this, data, theoryStore);
  }
  TheoryContent.store = theoryStore;
  TheoryContent.prototype = Object.create(makeModel.prototype);
  TheoryContent.prototype.constructor = TheoryContent;
  TheoryContent.prototype.save = mockSave;
  TheoryContent.prototype.toObject = function () {
    return { ...this };
  };
  TheoryContent.find = (q) => mockFind(q, theoryStore);
  TheoryContent.countDocuments = (q) => mockCountDocuments(q, theoryStore);
  TheoryContent.distinct = (field, q) => mockDistinct(field, q, theoryStore);

  function PYQ(data) {
    makeModel.call(this, data, pyqStore);
  }
  PYQ.store = pyqStore;
  PYQ.prototype = Object.create(makeModel.prototype);
  PYQ.prototype.constructor = PYQ;
  PYQ.prototype.save = mockSave;
  PYQ.prototype.toObject = function () {
    return { ...this };
  };
  PYQ.find = (q) => mockFind(q, pyqStore);
  PYQ.countDocuments = (q) => mockCountDocuments(q, pyqStore);

  function PYQTopicMapping(data) {
    makeModel.call(this, data, mappingStore);
  }
  PYQTopicMapping.store = mappingStore;
  PYQTopicMapping.prototype = Object.create(makeModel.prototype);
  PYQTopicMapping.prototype.constructor = PYQTopicMapping;
  PYQTopicMapping.prototype.save = mockSave;
  PYQTopicMapping.prototype.toObject = function () {
    return { ...this };
  };
  PYQTopicMapping.find = (q) => mockFind(q, mappingStore);
  PYQTopicMapping.countDocuments = (q) => mockCountDocuments(q, mappingStore);
  PYQTopicMapping.distinct = (field, q) => mockDistinct(field, q, mappingStore);

  function ContentReport(data) {
    makeModel.call(this, data, reportStore);
  }
  ContentReport.store = reportStore;
  ContentReport.prototype = Object.create(makeModel.prototype);
  ContentReport.prototype.constructor = ContentReport;
  ContentReport.prototype.save = mockSave;
  ContentReport.prototype.toObject = function () {
    return { ...this };
  };
  ContentReport.find = (q) => mockFind(q, reportStore);
  ContentReport.countDocuments = (q) => mockCountDocuments(q, reportStore);

  return { Topic, TheoryContent, PYQ, PYQTopicMapping, ContentReport };
});

vi.mock('../src/modules/analytics/models.js', () => {
  function AnalyticsEvent(data) {
    makeModel.call(this, data, eventStore);
  }
  AnalyticsEvent.store = eventStore;
  AnalyticsEvent.prototype = Object.create(makeModel.prototype);
  AnalyticsEvent.prototype.constructor = AnalyticsEvent;
  AnalyticsEvent.prototype.save = mockSave;
  AnalyticsEvent.prototype.toObject = function () {
    return { ...this };
  };
  AnalyticsEvent.find = (q) => mockFind(q, eventStore);
  AnalyticsEvent.countDocuments = (q) => mockCountDocuments(q, eventStore);
  return { AnalyticsEvent };
});

vi.mock('../src/modules/auth/models.js', () => {
  function User(data) {
    makeModel.call(this, data, userStore);
  }
  User.store = userStore;
  User.prototype = Object.create(makeModel.prototype);
  User.prototype.constructor = User;
  User.prototype.save = mockSave;
  User.prototype.toObject = function () {
    return { ...this };
  };
  User.find = (q) => mockFind(q, userStore);
  User.countDocuments = (q) => mockCountDocuments(q, userStore);

  function AdminAssignment(data) {
    makeModel.call(this, data, assignmentStore);
  }
  AdminAssignment.store = assignmentStore;
  AdminAssignment.prototype = Object.create(makeModel.prototype);
  AdminAssignment.prototype.constructor = AdminAssignment;
  AdminAssignment.prototype.save = mockSave;
  AdminAssignment.prototype.toObject = function () {
    return { ...this };
  };
  AdminAssignment.find = (q) => mockFind(q, assignmentStore);
  AdminAssignment.countDocuments = (q) => mockCountDocuments(q, assignmentStore);

  function AuditLog(data) {
    makeModel.call(this, data, auditStore);
  }
  AuditLog.store = auditStore;
  AuditLog.prototype = Object.create(makeModel.prototype);
  AuditLog.prototype.constructor = AuditLog;
  AuditLog.prototype.save = mockSave;
  AuditLog.prototype.toObject = function () {
    return { ...this };
  };
  AuditLog.find = (q) => mockFind(q, auditStore);
  AuditLog.countDocuments = (q) => mockCountDocuments(q, auditStore);

  return { User, AdminAssignment, AuditLog };
});

beforeEach(() => {
  topicStore.clear();
  theoryStore.clear();
  pyqStore.clear();
  mappingStore.clear();
  reportStore.clear();
  eventStore.clear();
  userStore.clear();
  assignmentStore.clear();
  auditStore.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('getMissingTheoryTopics', () => {
  it('returns published topics without published theory', async () => {
    const topicId = 'topic-1';
    topicStore.set(topicId, {
      _id: topicId,
      title: 'Topic One',
      chapterId: 'chapter-1',
      unitId: 'unit-1',
      subjectId: 'subject-1',
      subjectOfferingId: 'offering-1',
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const { getMissingTheoryTopics } = await import('../src/modules/content-gaps/service.js');
    const result = await getMissingTheoryTopics({ actor: { id: 'admin-1', role: 'super_admin' } });
    expect(result.items.length).toBe(1);
    expect(result.items[0].topicId).toBe(topicId);
    expect(result.items[0].reason).toBe('missing_published_theory');
  });

  it('excludes topics that have published theory', async () => {
    const topicId = 'topic-1';
    topicStore.set(topicId, {
      _id: topicId,
      title: 'Topic One',
      chapterId: 'chapter-1',
      unitId: 'unit-1',
      subjectId: 'subject-1',
      subjectOfferingId: 'offering-1',
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    theoryStore.set('tc-1', {
      _id: 'tc-1',
      topicId: topicId,
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const { getMissingTheoryTopics } = await import('../src/modules/content-gaps/service.js');
    const result = await getMissingTheoryTopics({ actor: { id: 'admin-1', role: 'super_admin' } });
    expect(result.items.length).toBe(0);
  });
});

describe('getTopicsWithoutPyqs', () => {
  it('returns published topics without verified PYQ mappings', async () => {
    const topicId = 'topic-1';
    topicStore.set(topicId, {
      _id: topicId,
      title: 'Topic One',
      chapterId: 'chapter-1',
      unitId: 'unit-1',
      subjectId: 'subject-1',
      subjectOfferingId: 'offering-1',
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const { getTopicsWithoutPyqs } = await import('../src/modules/content-gaps/service.js');
    const result = await getTopicsWithoutPyqs({ actor: { id: 'admin-1', role: 'super_admin' } });
    expect(result.items.length).toBe(1);
    expect(result.items[0].reason).toBe('missing_verified_pyq');
  });

  it('excludes topics with verified PYQ mappings', async () => {
    const topicId = 'topic-1';
    topicStore.set(topicId, {
      _id: topicId,
      title: 'Topic One',
      chapterId: 'chapter-1',
      unitId: 'unit-1',
      subjectId: 'subject-1',
      subjectOfferingId: 'offering-1',
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mappingStore.set('m-1', {
      _id: 'm-1',
      topicId: topicId,
      status: 'verified',
      createdAt: new Date(),
    });

    const { getTopicsWithoutPyqs } = await import('../src/modules/content-gaps/service.js');
    const result = await getTopicsWithoutPyqs({ actor: { id: 'admin-1', role: 'super_admin' } });
    expect(result.items.length).toBe(0);
  });
});

describe('getUnverifiedPyqs', () => {
  it('returns published PYQs not verified', async () => {
    pyqStore.set('pyq-1', {
      _id: 'pyq-1',
      questionText: 'What is X?',
      year: 2024,
      session: 'May',
      verificationState: 'pending',
      status: 'published',
      topicMappings: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const { getUnverifiedPyqs } = await import('../src/modules/content-gaps/service.js');
    const result = await getUnverifiedPyqs({ actor: { id: 'admin-1', role: 'super_admin' } });
    expect(result.items.length).toBe(1);
    expect(result.items[0].pyqId).toBe('pyq-1');
    expect(result.items[0].reason).toBe('pyq_not_verified');
  });
});

describe('getBrokenMappings', () => {
  it('returns pending/archived mappings', async () => {
    mappingStore.set('m-1', {
      _id: 'm-1',
      pyqId: 'pyq-1',
      topicId: 'topic-1',
      status: 'pending',
      createdAt: new Date(),
    });

    pyqStore.set('pyq-1', {
      _id: 'pyq-1',
      questionText: 'Q1',
      status: 'published',
      verificationState: 'verified',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const { getBrokenMappings } = await import('../src/modules/content-gaps/service.js');
    const result = await getBrokenMappings({ actor: { id: 'admin-1', role: 'super_admin' } });
    expect(result.items.length).toBe(1);
    expect(result.items[0].reason).toBe('mapping_status_pending');
  });

  it('marks mapping broken when PYQ is missing', async () => {
    mappingStore.set('m-1', {
      _id: 'm-1',
      pyqId: 'pyq-missing',
      topicId: 'topic-1',
      status: 'verified',
      createdAt: new Date(),
    });

    const { getBrokenMappings } = await import('../src/modules/content-gaps/service.js');
    const result = await getBrokenMappings({ status: 'verified', actor: { id: 'admin-1', role: 'super_admin' } });
    expect(result.items.length).toBe(1);
    expect(result.items[0].reason).toBe('pyq_record_missing');
  });
});

describe('getNoResultSearches', () => {
  it('returns search_no_results events', async () => {
    eventStore.set('e-1', {
      _id: 'e-1',
      event: 'search_no_results',
      distinctId: 'student-1',
      timestamp: new Date(),
      properties: { query: 'nonexistent topic' },
      createdAt: new Date(),
    });

    const { getNoResultSearches } = await import('../src/modules/content-gaps/service.js');
    const result = await getNoResultSearches({ actor: { id: 'admin-1', role: 'super_admin' } });
    expect(result.items.length).toBe(1);
    expect(result.items[0].query).toBe('nonexistent topic');
  });
});

describe('getContentFeedback', () => {
  it('returns content reports', async () => {
    reportStore.set('r-1', {
      _id: 'r-1',
      userId: 'student-1',
      entityType: 'topic',
      entityId: 'topic-1',
      reason: 'error',
      description: 'Typo',
      status: 'pending',
      createdAt: new Date(),
    });

    const { getContentFeedback } = await import('../src/modules/content-gaps/service.js');
    const result = await getContentFeedback({ actor: { id: 'admin-1', role: 'super_admin' } });
    expect(result.items.length).toBe(1);
    expect(result.items[0].reportId).toBe('r-1');
  });
});

describe('getOperatorQuality', () => {
  it('returns operator quality signals', async () => {
    const opId = 'op-1';
    userStore.set(opId, {
      _id: opId,
      email: 'operator@example.com',
      role: 'operator',
      status: 'active',
      createdAt: new Date(),
    });
    assignmentStore.set('a-1', {
      _id: 'a-1',
      operatorId: opId,
      subjectId: 'subject-1',
      status: 'active',
      createdAt: new Date(),
    });
    auditStore.set('audit-1', {
      _id: 'audit-1',
      actorId: opId,
      action: 'create_topic',
      targetType: 'Topic',
      createdAt: new Date(),
    });

    const { getOperatorQuality } = await import('../src/modules/content-gaps/service.js');
    const result = await getOperatorQuality({ actor: { id: 'admin-1', role: 'super_admin' } });
    expect(result.items.length).toBe(1);
    expect(result.items[0].operatorId).toBe(opId);
    expect(result.items[0].auditActionCount).toBe(1);
  });

  it('denies non-super_admin', async () => {
    const { getOperatorQuality } = await import('../src/modules/content-gaps/service.js');
    await expect(
      getOperatorQuality({ actor: { id: 'op-1', role: 'operator' } })
    ).rejects.toThrow('Operator quality analytics requires super_admin');
  });
});

describe('getGapSummary', () => {
  it('returns aggregate summary of all gap categories', async () => {
    topicStore.set('topic-1', {
      _id: 'topic-1',
      title: 'Topic One',
      chapterId: 'chapter-1',
      unitId: 'unit-1',
      subjectId: 'subject-1',
      subjectOfferingId: 'offering-1',
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const { getGapSummary } = await import('../src/modules/content-gaps/service.js');
    const result = await getGapSummary({ actor: { id: 'admin-1', role: 'super_admin' } });
    expect(result.categories).toBeDefined();
    expect(result.categories.missing_theory).toBeDefined();
    expect(result.totalGaps).toBeGreaterThanOrEqual(0);
  });
});

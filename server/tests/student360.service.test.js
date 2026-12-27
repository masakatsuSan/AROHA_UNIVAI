import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const student360Store = new Map();
const userStore = new Map();
const profileStore = new Map();
const progressStore = new Map();
const eventStore = new Map();
const bookmarkStore = new Map();
const reportStore = new Map();
const auditStore = new Map();

function mockSave() {
  if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const store = this.constructor.store || student360Store;
  store.set(this._id, this);
  return Promise.resolve(this);
}

function chainable(initialResult, store = student360Store) {
  let result = initialResult;
  let skipN = 0;
  let limitN = null;
  const thenable = {
    sort: (criteria) => {
      if (Array.isArray(result) && criteria && typeof criteria === 'object') {
        const keys = Object.keys(criteria);
        if (keys.includes('createdAt')) {
          const dir = criteria.createdAt;
          result = [...result].sort((a, b) => (dir === -1 ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
        }
        if (keys.includes('updatedAt')) {
          const dir = criteria.updatedAt;
          result = [...result].sort((a, b) => (dir === -1 ? b.updatedAt - a.updatedAt : a.updatedAt - b.updatedAt));
        }
        if (keys.includes('timestamp')) {
          const dir = criteria.timestamp;
          result = [...result].sort((a, b) => (dir === -1 ? b.timestamp - a.timestamp : a.timestamp - b.timestamp));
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
  const found = Array.from(store.values()).filter((d) => {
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
  const docs = found.map((d) => new makeModel(d, store));
  return chainable(docs, store);
}

function mockFindOne(query, store) {
  const found = Array.from(store.values()).find((d) => {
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
  }) || null;
  if (!found) return chainable(null, store);
  const doc = new makeModel(found, store);
  return chainable(doc, store);
}

function mockCountDocuments(query, store) {
  const found = Array.from(store.values()).filter((d) => {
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

vi.mock('../src/modules/student360/models.js', () => {
  function Student360Access(data) {
    makeModel.call(this, data, student360Store);
  }
  Student360Access.store = student360Store;
  Student360Access.prototype = Object.create(makeModel.prototype);
  Student360Access.prototype.constructor = Student360Access;
  Student360Access.prototype.save = mockSave;
  Student360Access.prototype.toObject = function () {
    return { ...this };
  };
  Student360Access.prototype.toSafeObject = function () {
    return { ...this };
  };
  Student360Access.find = (q) => mockFind(q, student360Store);
  Student360Access.findOne = (q) => mockFindOne(q, student360Store);
  Student360Access.countDocuments = (q) => mockCountDocuments(q, student360Store);
  return { Student360Access };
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
    const obj = { ...this };
    delete obj.passwordHash;
    delete obj.emailVerificationToken;
    delete obj.passwordResetToken;
    return obj;
  };
  User.prototype.toSafeObject = User.prototype.toObject;
  User.findById = (id) => {
    const found = userStore.get(id) || null;
    if (!found) return chainable(null, userStore);
    const doc = new User(found);
    return chainable(doc, userStore);
  };
  User.findOne = (q) => mockFindOne(q, userStore);
  User.find = (q) => mockFind(q, userStore);

  function StudentProfile(data) {
    makeModel.call(this, data, profileStore);
  }
  StudentProfile.store = profileStore;
  StudentProfile.prototype = Object.create(makeModel.prototype);
  StudentProfile.prototype.constructor = StudentProfile;
  StudentProfile.prototype.save = mockSave;
  StudentProfile.prototype.toObject = function () {
    return { ...this };
  };
  StudentProfile.prototype.toSafeObject = StudentProfile.prototype.toObject;
  StudentProfile.findOne = (q) => mockFindOne(q, profileStore);
  StudentProfile.find = (q) => mockFind(q, profileStore);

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
  AuditLog.prototype.toSafeObject = AuditLog.prototype.toObject;
  AuditLog.find = (q) => mockFind(q, auditStore);
  AuditLog.countDocuments = (q) => mockCountDocuments(q, auditStore);

  return { User, StudentProfile, AuditLog };
});

vi.mock('../src/modules/academic-catalogue/models.js', () => {
  function Progress(data) {
    makeModel.call(this, data, progressStore);
  }
  Progress.store = progressStore;
  Progress.prototype = Object.create(makeModel.prototype);
  Progress.prototype.constructor = Progress;
  Progress.prototype.save = mockSave;
  Progress.prototype.toObject = function () {
    return { ...this };
  };
  Progress.prototype.toSafeObject = Progress.prototype.toObject;
  Progress.find = (q) => mockFind(q, progressStore);
  Progress.countDocuments = (q) => mockCountDocuments(q, progressStore);

  function Bookmark(data) {
    makeModel.call(this, data, bookmarkStore);
  }
  Bookmark.store = bookmarkStore;
  Bookmark.prototype = Object.create(makeModel.prototype);
  Bookmark.prototype.constructor = Bookmark;
  Bookmark.prototype.save = mockSave;
  Bookmark.prototype.toObject = function () {
    return { ...this };
  };
  Bookmark.prototype.toSafeObject = Bookmark.prototype.toObject;
  Bookmark.find = (q) => mockFind(q, bookmarkStore);
  Bookmark.countDocuments = (q) => mockCountDocuments(q, bookmarkStore);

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
  ContentReport.prototype.toSafeObject = ContentReport.prototype.toObject;
  ContentReport.find = (q) => mockFind(q, reportStore);
  ContentReport.countDocuments = (q) => mockCountDocuments(q, reportStore);

  return { Progress, Bookmark, ContentReport };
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
  AnalyticsEvent.prototype.toSafeObject = AnalyticsEvent.prototype.toObject;
  AnalyticsEvent.find = (q) => mockFind(q, eventStore);
  AnalyticsEvent.countDocuments = (q) => mockCountDocuments(q, eventStore);
  return { AnalyticsEvent };
});

const actorId = '000000000000000000000001';
const targetStudentId = '000000000000000000000002';

beforeEach(() => {
  student360Store.clear();
  userStore.clear();
  profileStore.clear();
  progressStore.clear();
  eventStore.clear();
  bookmarkStore.clear();
  reportStore.clear();
  auditStore.clear();

  // Create target student
  userStore.set(targetStudentId, {
    _id: targetStudentId,
    email: 'student@example.com',
    role: 'student',
    status: 'active',
    passwordHash: 'hashed',
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Create actor (super_admin)
  userStore.set(actorId, {
    _id: actorId,
    email: 'admin@example.com',
    role: 'super_admin',
    status: 'active',
    passwordHash: 'hashed',
    createdAt: new Date(),
    updatedAt: new Date(),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('recordStudent360Access', () => {
  it('records access and aggregates student 360 data', async () => {
    const { recordStudent360Access } = await import('../src/modules/student360/service.js');
    const result = await recordStudent360Access({
      actorId,
      targetStudentId,
      reason: 'Reviewing student progress for academic support',
      ipAddress: '127.0.0.1',
    });

    expect(result.access).toBeDefined();
    expect(result.access.actorId).toBe(actorId);
    expect(result.access.targetStudentId).toBe(targetStudentId);
    expect(result.access.reason).toBe('Reviewing student progress for academic support');
    expect(result.student).toBeDefined();
    expect(result.student.email).toBe('student@example.com');
    expect(result.student.role).toBe('student');
    expect(result.student.passwordHash).toBeUndefined();
    expect(result.profile).toBeNull();
    expect(result.progress).toEqual([]);
    expect(result.recentEvents).toEqual([]);
    expect(result.bookmarks).toEqual([]);
    expect(result.reports).toEqual([]);
  });

  it('rejects when target student not found', async () => {
    const { recordStudent360Access } = await import('../src/modules/student360/service.js');
    await expect(
      recordStudent360Access({
        actorId,
        targetStudentId: '000000000000000000000999',
        reason: 'test',
      })
    ).rejects.toThrow('Target student not found');
  });

  it('rejects when target user is not a student', async () => {
    const operatorId = '000000000000000000000003';
    userStore.set(operatorId, {
      _id: operatorId,
      email: 'operator@example.com',
      role: 'operator',
      status: 'active',
      passwordHash: 'hashed',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const { recordStudent360Access } = await import('../src/modules/student360/service.js');
    await expect(
      recordStudent360Access({
        actorId,
        targetStudentId: operatorId,
        reason: 'test',
      })
    ).rejects.toThrow('Target user is not a student');
  });

  it('includes student profile, progress, events, bookmarks, and reports when present', async () => {
    // Add profile
    profileStore.set('profile-1', {
      _id: 'profile-1',
      userId: targetStudentId,
      collegeId: 'college-1',
      programmeId: 'programme-1',
      disciplineId: 'discipline-1',
      academicBatchId: 'batch-1',
      curriculumVersionId: 'cv-1',
      semesterNumber: 3,
      status: 'completed',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Add progress
    progressStore.set('progress-1', {
      _id: 'progress-1',
      userId: targetStudentId,
      subjectOfferingId: 'offering-1',
      lastLocation: {},
      topics: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Add event
    eventStore.set('event-1', {
      _id: 'event-1',
      userId: targetStudentId,
      event: 'topic_opened',
      distinctId: targetStudentId,
      timestamp: new Date(),
      properties: {},
    });

    // Add bookmark
    bookmarkStore.set('bookmark-1', {
      _id: 'bookmark-1',
      userId: targetStudentId,
      entityType: 'topic',
      entityId: 'topic-1',
      subjectOfferingId: 'offering-1',
      createdAt: new Date(),
    });

    // Add report
    reportStore.set('report-1', {
      _id: 'report-1',
      userId: targetStudentId,
      entityType: 'topic',
      entityId: 'topic-1',
      reason: 'error',
      description: 'Typo in theory block',
      status: 'pending',
      createdAt: new Date(),
    });

    const { recordStudent360Access } = await import('../src/modules/student360/service.js');
    const result = await recordStudent360Access({
      actorId,
      targetStudentId,
      reason: 'full review',
    });

    expect(result.profile).toBeDefined();
    expect(result.profile.userId).toBe(targetStudentId);
    expect(result.progress.length).toBe(1);
    expect(result.recentEvents.length).toBe(1);
    expect(result.bookmarks.length).toBe(1);
    expect(result.reports.length).toBe(1);
  });
});

describe('listStudent360AccessLogs', () => {
  beforeEach(async () => {
    const { recordStudent360Access } = await import('../src/modules/student360/service.js');
    await recordStudent360Access({
      actorId,
      targetStudentId,
      reason: 'First access',
    });
    await recordStudent360Access({
      actorId,
      targetStudentId,
      reason: 'Second access',
    });
  });

  it('lists access logs with pagination', async () => {
    const { listStudent360AccessLogs } = await import('../src/modules/student360/service.js');
    const result = await listStudent360AccessLogs({ page: 1, limit: 1 });
    expect(result.logs.length).toBeLessThanOrEqual(1);
    expect(result.total).toBe(2);
    expect(result.pages).toBe(2);
  });

  it('filters by actorId', async () => {
    const { listStudent360AccessLogs } = await import('../src/modules/student360/service.js');
    const result = await listStudent360AccessLogs({ actorId });
    expect(result.total).toBe(2);
    expect(result.logs.every((l) => l.actorId === actorId)).toBe(true);
  });

  it('filters by targetStudentId', async () => {
    const { listStudent360AccessLogs } = await import('../src/modules/student360/service.js');
    const result = await listStudent360AccessLogs({ targetStudentId });
    expect(result.total).toBe(2);
    expect(result.logs.every((l) => l.targetStudentId === targetStudentId)).toBe(true);
  });

  it('returns empty when no logs', async () => {
    student360Store.clear();
    const { listStudent360AccessLogs } = await import('../src/modules/student360/service.js');
    const result = await listStudent360AccessLogs({});
    expect(result.logs).toEqual([]);
    expect(result.total).toBe(0);
  });
});

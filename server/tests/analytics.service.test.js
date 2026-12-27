import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const store = new Map();

vi.mock('../src/modules/analytics/models.js', () => {
  function mockSave() {
    if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    store.set(this._id, this);
    return this;
  }

  function chainable(initialResult) {
    let result = initialResult;
    let skipN = 0;
    let limitN = null;
    const thenable = {
      sort: (criteria) => {
        if (Array.isArray(result) && criteria && typeof criteria === 'object') {
          const keys = Object.keys(criteria);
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

  function mockFindOne(query) {
    const found = Array.from(store.values()).find((d) => {
      const q = { ...query };
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) {
          if (v.$ne !== undefined && d[k] === v.$ne) return false;
          if (v.$in !== undefined && !v.$in.includes(d[k])) return false;
          if (v.$gte !== undefined && new Date(d[k]) < new Date(v.$gte)) return false;
          if (v.$lte !== undefined && new Date(d[k]) > new Date(v.$lte)) return false;
          continue;
        }
        if (d[k] !== v) return false;
      }
      return true;
    }) || null;
    if (!found) return chainable(null);
    const doc = new makeModel(found);
    return chainable(doc);
  }

  function mockFindById(id) {
    const found = store.get(id) || null;
    if (!found) return chainable(null);
    const doc = new makeModel(found);
    return chainable(doc);
  }

  function mockFind(query) {
    const found = Array.from(store.values()).filter((d) => {
      const q = { ...query };
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) {
          if (v.$ne !== undefined && d[k] === v.$ne) return false;
          if (v.$in !== undefined && !v.$in.includes(d[k])) return false;
          if (v.$gte !== undefined && new Date(d[k]) < new Date(v.$gte)) return false;
          if (v.$lte !== undefined && new Date(d[k]) > new Date(v.$lte)) return false;
          continue;
        }
        if (d[k] !== v) return false;
      }
      return true;
    });
    const docs = found.map((d) => new makeModel(d));
    return chainable(docs);
  }

  function makeModel(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `analytics-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    if (this.__v === undefined) this.__v = 0;
    this.createdAt = this.createdAt || new Date();
    this.updatedAt = this.updatedAt || new Date();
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
      const query = { ...q };
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) {
          if (v.$ne !== undefined && d[k] === v.$ne) return false;
          if (v.$in !== undefined && !v.$in.includes(d[k])) return false;
          if (v.$gte !== undefined && new Date(d[k]) < new Date(v.$gte)) return false;
          if (v.$lte !== undefined && new Date(d[k]) > new Date(v.$lte)) return false;
          continue;
        }
        if (d[k] !== v) return false;
      }
      return true;
    });
    return found.length;
  };
  makeModel.distinct = async (field, q) => {
    const found = Array.from(store.values()).filter((d) => {
      const query = { ...q };
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) {
          if (v.$ne !== undefined && d[k] === v.$ne) return false;
          if (v.$in !== undefined && !v.$in.includes(d[k])) return false;
          if (v.$gte !== undefined && new Date(d[k]) < new Date(v.$gte)) return false;
          if (v.$lte !== undefined && new Date(d[k]) > new Date(v.$lte)) return false;
          continue;
        }
        if (d[k] !== v) return false;
      }
      return true;
    });
    return [...new Set(found.map((d) => d[field]))];
  };
  makeModel.aggregate = async (pipeline) => {
    let docs = Array.from(store.values());
    const matchStage = pipeline.find((s) => s.$match);
    if (matchStage) {
      const q = matchStage.$match;
      docs = docs.filter((d) => {
        for (const [k, v] of Object.entries(q)) {
          if (typeof v === 'object' && v !== null) {
            if (v.$ne !== undefined && d[k] === v.$ne) return false;
            if (v.$gte !== undefined && new Date(d[k]) < new Date(v.$gte)) return false;
            if (v.$lte !== undefined && new Date(d[k]) > new Date(v.$lte)) return false;
            continue;
          }
          if (d[k] !== v) return false;
        }
        return true;
      });
    }
    const groupStage = pipeline.find((s) => s.$group);
    if (groupStage) {
      const counts = {};
      for (const d of docs) {
        const key = d[String(groupStage.$group._id).replace(/^\$/, '')];
        counts[key] = (counts[key] || 0) + 1;
      }
      return Object.entries(counts).map(([_id, count]) => ({ _id, count }));
    }
    const sortStage = pipeline.find((s) => s.$sort);
    if (sortStage) {
      docs = [...docs].sort((a, b) => {
        for (const [k, dir] of Object.entries(sortStage.$sort)) {
          const av = a[k], bv = b[k];
          if (av < bv) return dir === -1 ? 1 : -1;
          if (av > bv) return dir === -1 ? -1 : 1;
        }
        return 0;
      });
    }
    return docs;
  };

  return { AnalyticsEvent: makeModel };
});

const userId = 'student-001';
const distinctId = 'student-001';
const sessionId = 'sess-001';

beforeEach(() => {
  store.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('recordEvent', () => {
  it('records a valid analytics event', async () => {
    const { recordEvent } = await import('../src/modules/analytics/service.js');
    const doc = await recordEvent({
      event: 'topic_opened',
      distinctId,
      sessionId,
      userId,
      properties: { topicId: 'topic-1', subjectOfferingId: 'offering-1' },
    });
    expect(doc.event).toBe('topic_opened');
    expect(doc.distinctId).toBe(distinctId);
    expect(doc.sessionId).toBe(sessionId);
    expect(doc.userId).toBe(userId);
    expect(doc._id).toBeDefined();
  });

  it('defaults timestamp when not provided', async () => {
    const { recordEvent } = await import('../src/modules/analytics/service.js');
    const doc = await recordEvent({ event: 'session_started', distinctId, sessionId });
    expect(doc.timestamp).toBeDefined();
  });
});

describe('listEvents', () => {
  beforeEach(async () => {
    const { recordEvent } = await import('../src/modules/analytics/service.js');
    await recordEvent({ event: 'topic_opened', distinctId, sessionId, userId });
    await recordEvent({ event: 'pyq_opened', distinctId, sessionId, userId });
    await recordEvent({ event: 'topic_opened', distinctId: 'other-user', sessionId: 'sess-2', userId: 'other-user' });
  });

  it('lists events with pagination', async () => {
    const { listEvents } = await import('../src/modules/analytics/service.js');
    const result = await listEvents({ page: 1, limit: 2 });
    expect(result.items.length).toBeLessThanOrEqual(2);
    expect(result.total).toBe(3);
    expect(result.pages).toBe(2);
  });

  it('filters by event name', async () => {
    const { listEvents } = await import('../src/modules/analytics/service.js');
    const result = await listEvents({ event: 'topic_opened' });
    expect(result.total).toBe(2);
    expect(result.items.every((e) => e.event === 'topic_opened')).toBe(true);
  });

  it('filters by distinctId', async () => {
    const { listEvents } = await import('../src/modules/analytics/service.js');
    const result = await listEvents({ distinctId: 'other-user' });
    expect(result.total).toBe(1);
    expect(result.items[0].distinctId).toBe('other-user');
  });

  it('filters by time range', async () => {
    const { listEvents } = await import('../src/modules/analytics/service.js');
    const future = new Date(Date.now() + 86400000).toISOString();
    const result = await listEvents({ from: future, to: future });
    expect(result.total).toBe(0);
  });

  it('returns empty when no events', async () => {
    store.clear();
    const { listEvents } = await import('../src/modules/analytics/service.js');
    const result = await listEvents({});
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });
});

describe('getEventSummary', () => {
  beforeEach(async () => {
    const { recordEvent } = await import('../src/modules/analytics/service.js');
    await recordEvent({ event: 'topic_opened', distinctId, sessionId, userId });
    await recordEvent({ event: 'topic_opened', distinctId, sessionId, userId });
    await recordEvent({ event: 'pyq_opened', distinctId: 'other-user', sessionId: 'sess-2', userId: 'other-user' });
  });

  it('returns aggregated summary', async () => {
    const { getEventSummary } = await import('../src/modules/analytics/service.js');
    const summary = await getEventSummary({});
    expect(summary.totalEvents).toBe(3);
    expect(summary.eventsByName.topic_opened).toBe(2);
    expect(summary.eventsByName.pyq_opened).toBe(1);
    expect(summary.distinctUsers).toBe(2);
    expect(summary.sessions).toBe(2);
    expect(summary.period).toEqual({ from: undefined, to: undefined });
  });
});

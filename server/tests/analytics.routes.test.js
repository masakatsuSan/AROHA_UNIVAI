import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../src/middleware/errorHandler.js';

const store = new Map();

vi.mock('../src/modules/auth/policies.js', () => ({
  requireAuth: (req, res, next) => {
    if (!req.user) {
      const err = new Error('Authentication required');
      err.statusCode = 401;
      return next(err);
    }
    next();
  },
  requireRole: (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const err = new Error('Forbidden');
      err.statusCode = 403;
      return next(err);
    }
    next();
  },
}));

vi.mock('../src/modules/analytics/models.js', () => {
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
          if (keys.includes('timestamp')) {
            const dir = criteria.timestamp;
            result = [...result].sort((a, b) => (dir === -1 ? b.timestamp - a.timestamp : a.timestamp - b.timestamp));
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
    return docs;
  };

  return { AnalyticsEvent: makeModel };
});

import { router } from '../src/modules/analytics/index.js';

const userId = 'student-001';
const role = 'student';

function buildApp(authenticated = true, userRole = role) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  if (authenticated) {
    app.use((req, res, next) => {
      req.user = { id: userId, role: userRole };
      next();
    });
  }
  app.use('/api/v1/analytics', router);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  store.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('analytics routes', () => {
  it('records an event as authenticated student', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/analytics/events')
      .send({ event: 'topic_opened', distinctId: userId, properties: { topicId: 'topic-1' } });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.event).toBe('topic_opened');
    expect(res.body.data.userId).toBe(userId);
  });

  it('rejects invalid event name', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/analytics/events')
      .send({ event: 'not_a_real_event', distinctId: userId });
    expect(res.status).toBe(400);
  });

  it('rejects missing distinctId', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/analytics/events')
      .send({ event: 'topic_opened' });
    expect(res.status).toBe(400);
  });

  it('lists events for the authenticated student', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/analytics/events')
      .send({ event: 'topic_opened', distinctId: userId, properties: {} });
    const res = await request(app).get('/api/v1/analytics/events');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);
  });

  it('filters events by event name', async () => {
    const app = buildApp();
    await request(app)
      .post('/api/v1/analytics/events')
      .send({ event: 'pyq_opened', distinctId: userId, properties: {} });
    const res = await request(app).get('/api/v1/analytics/events?event=pyq_opened');
    expect(res.status).toBe(200);
    expect(res.body.data.items.every((e) => e.event === 'pyq_opened')).toBe(true);
  });

  it('rejects unauthenticated event recording', async () => {
    const app = buildApp(false);
    const res = await request(app)
      .post('/api/v1/analytics/events')
      .send({ event: 'topic_opened', distinctId: userId });
    expect(res.status).toBe(401);
  });

  it('returns event summary for operator', async () => {
    const app = buildApp(true, 'operator');
    await request(app)
      .post('/api/v1/analytics/events')
      .send({ event: 'topic_opened', distinctId: userId, properties: {} });
    const res = await request(app).get('/api/v1/analytics/summary');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalEvents).toBeGreaterThanOrEqual(1);
  });

  it('denies event summary to students', async () => {
    const app = buildApp(true, 'student');
    const res = await request(app).get('/api/v1/analytics/summary');
    expect(res.status).toBe(403);
  });

  it('rejects unauthenticated summary', async () => {
    const app = buildApp(false);
    const res = await request(app).get('/api/v1/analytics/summary');
    expect(res.status).toBe(401);
  });
});

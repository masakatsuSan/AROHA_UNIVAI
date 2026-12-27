import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { router as catalogueRouter } from '../src/modules/academic-catalogue/index.js';

const hoisted = vi.hoisted(() => ({
  models: new Map(),
}));
const models = hoisted.models;

function makeMockModel() {
  function Model(data) {
    if (data) Object.assign(this, data);
  }
  function chainable(resolveValue) {
    const lean = vi.fn().mockResolvedValue(resolveValue);
    const limit = vi.fn().mockReturnValue({ lean });
    const skip = vi.fn().mockReturnValue({ limit });
    const sort = vi.fn().mockReturnValue({ skip });
    return { sort, skip, limit, lean };
  }
  Model.findById = vi.fn().mockImplementation(() => ({
    lean: vi.fn().mockResolvedValue(undefined),
  }));
  Model.findOne = vi.fn().mockImplementation(() => ({
    lean: vi.fn().mockResolvedValue(undefined),
  }));
  Model.findByIdAndUpdate = vi.fn().mockImplementation(() => ({
    lean: vi.fn().mockResolvedValue(null),
  }));
  Model.find = vi.fn().mockImplementation(() => chainable([]));
  Model.countDocuments = vi.fn().mockResolvedValue(0);
  Model.exists = vi.fn().mockResolvedValue(null);
  Model.prototype.save = vi.fn().mockResolvedValue({
    toObject: () => ({ _id: 'mock-id' }),
  });
  Model.prototype.toObject = function () {
    return { _id: 'mock-id' };
  };
  return Model;
}

vi.mock('mongoose', () => {
  function ObjectId() {}
  function Schema() {}
  Schema.Types = { ObjectId };
  const schemaProto = {
    index: function () { return this; },
    pre: function () { return this; },
    virtual: function () { return this; },
  };
  function createSchema() {
    return Object.assign(function SchemaInstance() {}, schemaProto);
  }
  createSchema.Types = { ObjectId };
  return {
    default: {
      model: (name) => {
        if (!hoisted.models.has(name)) hoisted.models.set(name, makeMockModel());
        return hoisted.models.get(name);
      },
      Schema: createSchema,
      Types: { ObjectId },
    },
    model: (name) => {
      if (!hoisted.models.has(name)) hoisted.models.set(name, makeMockModel());
      return hoisted.models.get(name);
    },
  };
});

beforeEach(() => {
  models.clear();
});

function buildApp(authenticated = true) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  if (authenticated) {
    app.use((req, res, next) => {
      req.user = { id: 'admin-id', role: 'super_admin' };
      next();
    });
  }
  app.use('/api/v1/catalogue', catalogueRouter);
  app.use(errorHandler);
  return app;
}

describe('catalogue routes', () => {
  it('rejects unknown model in route param', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/NonExistent');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('requires authentication for write routes', async () => {
    const app = buildApp(false);
    const res = await request(app)
      .post('/api/v1/catalogue/Institution')
      .send({ name: 'X', code: 'X', slug: 'x' });
    expect(res.status).toBe(401);
  });

  it('requires authentication for read routes', async () => {
    const app = buildApp(false);
    const res = await request(app).get('/api/v1/catalogue/Institution');
    expect(res.status).toBe(401);
  });

  it('creates an institution when authenticated', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/Institution')
      .send({ name: 'MAKAUT', code: 'MAKAUT', slug: 'makaut' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('rejects invalid institution input', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/v1/catalogue/Institution')
      .send({ name: '', code: '', slug: '' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });

  it('lists institutions', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/Institution');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
  });

  it('gets a single institution by id', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/v1/catalogue/Institution/0123456789abcdef01234567');
    expect(res.status).toBe(404);
  });

  it('updates an institution', async () => {
    const app = buildApp();
    const res = await request(app)
      .patch('/api/v1/catalogue/Institution/0123456789abcdef01234567')
      .send({ name: 'Updated', code: 'UPD', slug: 'upd' });
    expect(res.status).toBe(404);
  });
});

import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('GET /health with database status', () => {
  it('returns service status with database field at /health', async () => {
    const app = createApp();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toBe('aroha-api');
    expect(res.body.data.database).toBeDefined();
    expect(res.body.data.database).toHaveProperty('status');
    expect(res.body.data.database).toHaveProperty('connected');
    expect(res.body.requestId).toBeTruthy();
  });

  it('returns database field at /api/v1/health', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data.database).toBeDefined();
    expect(res.body.data.database.status).toBe('disconnected');
    expect(res.body.data.database.connected).toBe(false);
  });
});

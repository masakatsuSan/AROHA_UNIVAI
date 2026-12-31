import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { analytics } from './analytics.js';
import { setAccessToken } from './api.js';

const originalFetch = global.fetch;

beforeEach(() => {
  vi.restoreAllMocks();
  global.fetch = originalFetch;
  setAccessToken('test-access-token');
  // Reset analytics module singleton state by re-importing is not possible here;
  // instead clear interval/endSession between tests where needed.
  analytics.endSession();
});

afterEach(() => {
  global.fetch = originalFetch;
  analytics.endSession();
  setAccessToken(null);
});

describe('analytics client', () => {
  it('track sends event with session and distinctId', async () => {
    const captured = [];
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true }),
    }));
    global.fetch.mockImplementation(async (url, opts) => {
      captured.push({ url, body: JSON.parse(opts.body) });
      return { ok: true, json: async () => ({ success: true }) };
    });

    analytics.init({ user: { id: 'user-1' } });
    analytics.track('topic_opened', { topicId: 'topic-1' });

    await new Promise((r) => setTimeout(r, 50));

    expect(captured.length).toBeGreaterThanOrEqual(1);
    const eventCall = captured.find((c) => c.body.event === 'topic_opened');
    expect(eventCall).toBeDefined();
    expect(eventCall.body.distinctId).toBe('user-1');
    expect(eventCall.body.sessionId).toBeDefined();
    expect(eventCall.body.properties.topicId).toBe('topic-1');
    expect(eventCall.body.timestamp).toBeDefined();
  });

  it('init sends session_started', async () => {
    const captured = [];
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true }),
    }));
    global.fetch.mockImplementation(async (url, opts) => {
      captured.push(JSON.parse(opts.body));
      return { ok: true, json: async () => ({ success: true }) };
    });

    analytics.init({ user: { id: 'user-2' } });

    await new Promise((r) => setTimeout(r, 50));

    expect(captured.some((b) => b.event === 'session_started')).toBe(true);
    expect(captured.some((b) => b.event === 'session_started')).toBe(true);
    const started = captured.find((b) => b.event === 'session_started');
    expect(started.distinctId).toBe('user-2');
    expect(started.sessionId).toBeDefined();
  });

  it('endSession sends session_ended', async () => {
    const captured = [];
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true }),
    }));
    global.fetch.mockImplementation(async (url, opts) => {
      captured.push(JSON.parse(opts.body));
      return { ok: true, json: async () => ({ success: true }) };
    });

    analytics.init({ user: { id: 'user-3' } });
    analytics.endSession();

    await new Promise((r) => setTimeout(r, 50));

    expect(captured.some((b) => b.event === 'session_ended')).toBe(true);
  });

  it('track does not throw when fetch fails', async () => {
    global.fetch = vi.fn(async () => {
      throw new Error('network down');
    });
    analytics.init({ user: { id: 'user-4' } });
    expect(() => analytics.track('topic_opened', {})).not.toThrow();
  });
});

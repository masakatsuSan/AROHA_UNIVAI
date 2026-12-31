import { getAccessToken } from './api.js';

const API_BASE = '/api/v1';

const FLUSH_INTERVAL_MS = 30 * 1000;

let sessionId = null;
let distinctId = null;
let activeStartAt = Date.now();
let activeDurationMs = 0;
let flushTimer = null;
let visibilityPaused = false;

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

async function sendEvent(event, properties = {}) {
  const token = getAccessToken();
  if (!token) return;
  try {
    await fetch(`${API_BASE}/analytics/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      credentials: 'include',
      body: JSON.stringify({
        event,
        distinctId,
        sessionId,
        timestamp: new Date().toISOString(),
        properties,
      }),
    });
  } catch (_err) {
    // Analytics must never block the UI; swallow network errors.
  }
}

function recordActivity() {
  if (!visibilityPaused && activeStartAt === null) {
    activeStartAt = Date.now();
  }
}

function flushActiveTime() {
  if (!visibilityPaused && activeStartAt) {
    activeDurationMs += Date.now() - activeStartAt;
    activeStartAt = null;
  }
}

function scheduleFlush() {
  if (flushTimer) clearInterval(flushTimer);
  flushTimer = setInterval(() => {
    flushActiveTime();
    if (activeDurationMs > 0) {
      sendEvent('topic_engagement_recorded', { activeDurationMs });
      activeDurationMs = 0;
    }
  }, FLUSH_INTERVAL_MS);
}

function setupVisibilityTracking() {
  if (typeof document === 'undefined') return;
  document.addEventListener('visibilitychange', () => {
    flushActiveTime();
    visibilityPaused = document.visibilityState === 'hidden';
    if (!visibilityPaused) {
      activeStartAt = Date.now();
    }
  });
  ['click', 'keydown', 'scroll', 'mousemove'].forEach((evt) => {
    document.addEventListener(evt, recordActivity, { passive: true });
  });
}

function setUser(user) {
  // Pseudonymous distinct id: never raw email or PII. Use the internal user id.
  distinctId = user ? String(user.id || user._id || '') : null;
}

export const analytics = {
  init({ user } = {}) {
    if (sessionId) return;
    sessionId = generateId();
    setUser(user);
    recordActivity();
    setupVisibilityTracking();
    scheduleFlush();
    sendEvent('session_started');
  },

  setUser,

  track(event, properties = {}) {
    if (!sessionId) this.init();
    sendEvent(event, properties);
  },

  recordTopicEngagement(topicId, extra = {}) {
    flushActiveTime();
    const duration = activeDurationMs;
    activeDurationMs = 0;
    sendEvent('topic_engagement_recorded', {
      topicId,
      activeDurationMs: duration,
      ...extra,
    });
  },

  endSession() {
    flushActiveTime();
    if (activeDurationMs > 0) {
      sendEvent('topic_engagement_recorded', { activeDurationMs });
      activeDurationMs = 0;
    }
    sendEvent('session_ended');
    if (flushTimer) clearInterval(flushTimer);
    flushTimer = null;
    sessionId = null;
  },
};

export default analytics;

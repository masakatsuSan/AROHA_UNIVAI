const DEFAULT_TTL_MS = 5 * 60 * 1000;
const DEFAULT_MAX_SIZE = 1000;

class Cache {
  constructor(options = {}) {
    this.ttlMs = options.ttlMs || DEFAULT_TTL_MS;
    this.maxSize = options.maxSize || DEFAULT_MAX_SIZE;
    this.store = new Map();
    this.timers = new Map();
  }

  _makeKey(namespace, key) {
    return `${namespace}:${key}`;
  }

  _evictIfNeeded() {
    if (this.store.size >= this.maxSize) {
      const firstKey = this.store.keys().next().value;
      this.delete(firstKey);
    }
  }

  _setExpiry(key) {
    if (this.timers.has(key)) {
      clearTimeout(this.timers.get(key));
    }
    const timer = setTimeout(() => {
      this.store.delete(key);
      this.timers.delete(key);
    }, this.ttlMs);
    this.timers.set(key, timer);
  }

  get(namespace, key) {
    const fullKey = this._makeKey(namespace, key);
    const entry = this.store.get(fullKey);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(fullKey);
      this.timers.delete(fullKey);
      return null;
    }
    return entry.value;
  }

  set(namespace, key, value) {
    this._evictIfNeeded();
    const fullKey = this._makeKey(namespace, key);
    const expiresAt = Date.now() + this.ttlMs;
    this.store.set(fullKey, { value, expiresAt });
    this._setExpiry(fullKey);
    return value;
  }

  delete(namespace, key) {
    const fullKey = this._makeKey(namespace, key);
    this.store.delete(fullKey);
    if (this.timers.has(fullKey)) {
      clearTimeout(this.timers.get(fullKey));
      this.timers.delete(fullKey);
    }
  }

  clear(namespace) {
    if (!namespace) {
      this.store.clear();
      this.timers.forEach((timer) => clearTimeout(timer));
      this.timers.clear();
      return;
    }
    for (const key of this.store.keys()) {
      if (key.startsWith(`${namespace}:`)) {
        this.store.delete(key);
        if (this.timers.has(key)) {
          clearTimeout(this.timers.get(key));
          this.timers.delete(key);
        }
      }
    }
  }

  has(namespace, key) {
    const fullKey = this._makeKey(namespace, key);
    const entry = this.store.get(fullKey);
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(fullKey);
      this.timers.delete(fullKey);
      return false;
    }
    return true;
  }

  getStats() {
    return {
      size: this.store.size,
      maxSize: this.maxSize,
      ttlMs: this.ttlMs,
    };
  }
}

export const cache = new Cache();

export function makeCacheKey(...parts) {
  return parts.map((p) => (typeof p === 'object' ? JSON.stringify(p) : String(p))).join(':');
}

export function invalidateCachePatterns(patterns) {
  for (const pattern of patterns) {
    cache.clear(pattern);
  }
}

export function createCacheMiddleware(namespace, keyGenerator, ttlMs) {
  const c = new Cache({ ttlMs });
  return async (req, res, next) => {
    const key = keyGenerator(req);
    const cached = c.get(namespace, key);
    if (cached) {
      res.setHeader('X-Cache', 'HIT');
      return res.json(cached);
    }
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode === 200) {
        c.set(namespace, key, body);
      }
      return originalJson(body);
    };
    next();
  };
}

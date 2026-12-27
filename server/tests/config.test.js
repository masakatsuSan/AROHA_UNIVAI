import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { loadConfig, ConfigError, getConfig, resetConfig } from '../src/config/index.js';

const baseEnv = {
  NODE_ENV: 'test',
  PORT: '5000',
  CLIENT_ORIGIN: 'http://localhost:5173',
  MONGODB_URI: 'mongodb://localhost:27017/aroha_test',
  SESSION_SECRET: '0123456789abcdef0123456789abcdef',
  JWT_ACCESS_SECRET: '0123456789abcdef0123456789abcdef',
  JWT_REFRESH_SECRET: '0123456789abcdef0123456789abcdef',
};

describe('config validation', () => {
  let originalEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
    process.env = { ...baseEnv };
    resetConfig();
  });

  afterEach(() => {
    process.env = originalEnv;
    resetConfig();
  });

  it('returns normalized config with defaults when required values are present', () => {
    const config = getConfig();
    expect(config.NODE_ENV).toBe('test');
    expect(config.PORT).toBe(5000);
    expect(config.MONGODB_URI).toBe('mongodb://localhost:27017/aroha_test');
  });

  it('throws ConfigError when MONGODB_URI is missing', () => {
    delete process.env.MONGODB_URI;
    resetConfig();
    expect(() => getConfig()).toThrow(ConfigError);
  });

  it('throws ConfigError when SESSION_SECRET is too short', () => {
    process.env.SESSION_SECRET = 'short';
    resetConfig();
    expect(() => getConfig()).toThrow(ConfigError);
  });

  it('throws ConfigError when JWT_REFRESH_SECRET is missing', () => {
    delete process.env.JWT_REFRESH_SECRET;
    resetConfig();
    expect(() => getConfig()).toThrow(ConfigError);
  });

  it('loadConfig accepts an explicit env object without mutating process.env', () => {
    delete process.env.MONGODB_URI;
    const config = loadConfig({ ...baseEnv, MONGODB_URI: 'mongodb://localhost:27017/custom' });
    expect(config.MONGODB_URI).toBe('mongodb://localhost:27017/custom');
    expect(process.env.MONGODB_URI).toBeUndefined();
  });
});

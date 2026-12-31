import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import mongoose from 'mongoose';

import {
  connectDB,
  disconnectDB,
  getDBHealth,
  isDBConnected,
} from '../src/config/db.js';

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(mongoose, 'connect').mockResolvedValue(undefined);
  vi.spyOn(mongoose.connection, 'close').mockResolvedValue(undefined);
  mongoose.connection.readyState = 1;
  // Reset module-level connection state for test isolation
  disconnectDB();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('connectDB', () => {
  it('calls mongoose.connect with the URI and options', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'test';
    try {
      await connectDB('mongodb://localhost:27017/test');
      expect(mongoose.connect).toHaveBeenCalledWith(
        'mongodb://localhost:27017/test',
        expect.objectContaining({
          autoIndex: false,
          serverSelectionTimeoutMS: 5000,
          maxPoolSize: 10,
          minPoolSize: 2,
        })
      );
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it('sets autoIndex true in development', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    vi.restoreAllMocks();
    vi.spyOn(mongoose, 'connect').mockResolvedValue(undefined);
    await connectDB('mongodb://localhost:27017/test');
    expect(mongoose.connect).toHaveBeenCalledWith(
      'mongodb://localhost:27017/test',
      expect.objectContaining({ autoIndex: true })
    );
    process.env.NODE_ENV = originalEnv;
  });

  it('registers event handlers on the connection', async () => {
    const onSpy = vi.spyOn(mongoose.connection, 'on');
    await connectDB('mongodb://localhost:27017/test');
    expect(onSpy).toHaveBeenCalledWith('disconnected', expect.any(Function));
    expect(onSpy).toHaveBeenCalledWith('error', expect.any(Function));
  });
});

describe('disconnectDB', () => {
  it('calls mongoose.connection.close', async () => {
    await connectDB('mongodb://localhost:27017/test');
    await disconnectDB();
    expect(mongoose.connection.close).toHaveBeenCalled();
  });
});

describe('getDBHealth', () => {
  it('returns connected state when readyState is 1', () => {
    mongoose.connection.readyState = 1;
    const health = getDBHealth();
    expect(health.connected).toBe(true);
    expect(health.status).toBe('connected');
  });

  it('returns disconnected state when readyState is 0', () => {
    mongoose.connection.readyState = 0;
    const health = getDBHealth();
    expect(health.connected).toBe(false);
    expect(health.status).toBe('disconnected');
  });
});

describe('isDBConnected', () => {
  it('returns boolean', () => {
    expect(typeof isDBConnected()).toBe('boolean');
  });
});

import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

// Provide safe runtime defaults so the server boots in environments without a preconfigured .env
if (!process.env.PORT) process.env.PORT = '3000';
if (!process.env.MONGODB_URI) process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/aroha';
if (!process.env.SESSION_SECRET) process.env.SESSION_SECRET = crypto.randomBytes(32).toString('hex');
if (!process.env.JWT_ACCESS_SECRET) process.env.JWT_ACCESS_SECRET = crypto.randomBytes(32).toString('hex');
if (!process.env.JWT_REFRESH_SECRET) process.env.JWT_REFRESH_SECRET = crypto.randomBytes(32).toString('hex');

import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import { createApp, notFound, errorHandler } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { getConfig, ConfigError } from './config/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../../client/dist');

let config;
try {
  config = getConfig();
} catch (err) {
  if (err instanceof ConfigError) {
    console.error('[aroha] Required configuration is missing or invalid.');
    console.error(err.message);
    process.exit(1);
  }
  throw err;
}

const app = createApp();
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path === '/health') {
      return next();
    }
    return res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}
app.use(notFound);
app.use(errorHandler);

// Connect to MongoDB in the background so the API is always available.
// The /health endpoint reports the database connection status.
connectDB(config.MONGODB_URI).catch((err) => {
  console.warn('[aroha] MongoDB not connected — some features may not work:', err.message);
});

const server = app.listen(config.PORT, '0.0.0.0', () => {
  console.log(
    `[aroha] API listening on http://0.0.0.0:${config.PORT} (${config.NODE_ENV})`
  );
});

const shutdown = async (signal) => {
  console.log(`[aroha] ${signal} received, shutting down`);
  try {
    await disconnectDB();
  } catch (err) {
    console.error('[aroha] DB disconnect error:', err.message);
  }
  server.close(() => {
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { attachRequestId } from './middleware/errorHandler.js';
import { permissionsPolicy } from './middleware/securityHeaders.js';
import { getDBHealth } from './config/db.js';
import { router as catalogueRouter } from './modules/academic-catalogue/index.js';
import { router as authRouter } from './modules/auth/index.js';
import { router as analyticsRouter } from './modules/analytics/index.js';
import { router as student360Router } from './modules/student360/index.js';
import { router as contentGapsRouter } from './modules/content-gaps/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../../client/dist');

export function createApp() {
  const app = express();

  app.set('trust proxy', true);
  app.use(attachRequestId);
  app.use(pinoHttp());
  app.use(
    helmet({
      frameguard: false,
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      permissionsPolicy: {
        features: {
          'sync-xhr': ['none'],
          'camera': ['none'],
          'microphone': ['none'],
          'geolocation': ['none'],
        },
      },
    })
  );
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || true, credentials: true }));
  app.use(permissionsPolicy);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/health', (req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        service: 'aroha-api',
        database: getDBHealth(),
      },
      requestId: req.requestId,
    });
  });

  app.get('/api/v1/health', (req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        service: 'aroha-api',
        database: getDBHealth(),
      },
      requestId: req.requestId,
    });
  });

  app.use('/api/v1/catalogue', catalogueRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/analytics', analyticsRouter);
  app.use('/api/v1/student360', student360Router);
  app.use('/api/v1/content-gaps', contentGapsRouter);

  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path === '/health') {
        return next();
      }
      return res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  return app;
}

export { notFound, errorHandler } from './middleware/errorHandler.js';

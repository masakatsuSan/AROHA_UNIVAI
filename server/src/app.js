import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { attachRequestId } from './middleware/errorHandler.js';
import { permissionsPolicy } from './middleware/securityHeaders.js';
import { getDBHealth } from './config/db.js';
import { optionalAuth } from './modules/auth/policies.js';
import { router as catalogueRouter } from './modules/academic-catalogue/index.js';
import { router as authRouter } from './modules/auth/index.js';
import { router as analyticsRouter } from './modules/analytics/index.js';
import { router as student360Router } from './modules/student360/index.js';
import { router as contentGapsRouter } from './modules/content-gaps/index.js';

function buildCorsOptions() {
  const configured = (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (configured.length > 0) {
        return callback(null, configured.includes(origin));
      }
      if (process.env.NODE_ENV !== 'production') {
        try {
          const { hostname } = new URL(origin);
          if (hostname === 'localhost' || hostname === '127.0.0.1') {
            return callback(null, true);
          }
        } catch {
          return callback(null, false);
        }
      }
      return callback(null, false);
    },
    credentials: true,
  };
}

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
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
  app.use(cors(buildCorsOptions()));
  app.use(permissionsPolicy);
  app.use(express.json({ limit: '3mb' }));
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

  app.use('/api/v1/catalogue', optionalAuth, catalogueRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/analytics', analyticsRouter);
  app.use('/api/v1/student360', student360Router);
  app.use('/api/v1/content-gaps', contentGapsRouter);

  return app;
}

export { notFound, errorHandler } from './middleware/errorHandler.js';

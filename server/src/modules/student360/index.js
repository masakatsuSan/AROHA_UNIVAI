import express from 'express';
import { makeController } from './controller.js';
import { makeRoutes } from './routes.js';
import * as validators from './validators.js';
import * as models from './models.js';
import * as service from './service.js';
import * as policies from '../auth/policies.js';

const router = express.Router();
const controller = makeController();
router.use('/', makeRoutes(controller));

export {
  router,
  controller,
  models,
  service,
  validators,
  policies,
};

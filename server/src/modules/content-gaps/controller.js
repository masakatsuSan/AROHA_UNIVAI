import { AppError } from '../../shared/errors/AppError.js';
import {
  gapSummaryQuerySchema,
  missingTheoryQuerySchema,
  missingPyqQuerySchema,
  unverifiedPyqQuerySchema,
  brokenMappingQuerySchema,
  noResultSearchQuerySchema,
  contentFeedbackQuerySchema,
  operatorQualityQuerySchema,
  validate,
} from './validators.js';
import {
  getMissingTheoryTopics,
  getTopicsWithoutPyqs,
  getUnverifiedPyqs,
  getBrokenMappings,
  getNoResultSearches,
  getContentFeedback,
  getOperatorQuality,
  getGapSummary,
} from './service.js';

export function makeController() {
  async function getGapSummaryHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(gapSummaryQuerySchema, req.query);
      const result = await getGapSummary({
        subjectId: data.subjectId,
        subjectOfferingId: data.subjectOfferingId,
        actor: req.user,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Content gap summary fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getMissingTheoryHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(missingTheoryQuerySchema, req.query);
      const result = await getMissingTheoryTopics({
        subjectId: data.subjectId,
        subjectOfferingId: data.subjectOfferingId,
        page: data.page,
        limit: data.limit,
        actor: req.user,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Missing theory topics fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getMissingPyqHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(missingPyqQuerySchema, req.query);
      const result = await getTopicsWithoutPyqs({
        subjectId: data.subjectId,
        subjectOfferingId: data.subjectOfferingId,
        page: data.page,
        limit: data.limit,
        actor: req.user,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Topics without PYQs fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getUnverifiedPyqHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(unverifiedPyqQuerySchema, req.query);
      const result = await getUnverifiedPyqs({
        subjectId: data.subjectId,
        page: data.page,
        limit: data.limit,
        actor: req.user,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Unverified PYQs fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getBrokenMappingHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(brokenMappingQuerySchema, req.query);
      const result = await getBrokenMappings({
        subjectId: data.subjectId,
        status: data.status,
        page: data.page,
        limit: data.limit,
        actor: req.user,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Broken PYQ mappings fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getNoResultSearchHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(noResultSearchQuerySchema, req.query);
      const result = await getNoResultSearches({
        from: data.from,
        to: data.to,
        limit: data.limit,
        actor: req.user,
      });
      return res.json({
        success: true,
        data: result,
        message: 'No-result searches fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getContentFeedbackHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(contentFeedbackQuerySchema, req.query);
      const result = await getContentFeedback({
        status: data.status,
        page: data.page,
        limit: data.limit,
        actor: req.user,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Content feedback fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getOperatorQualityHandler(req, res, next) {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError('Authentication required', 401));
      }
      const data = validate(operatorQualityQuerySchema, req.query);
      const result = await getOperatorQuality({
        operatorId: data.operatorId,
        actor: req.user,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Operator quality signals fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  return {
    getGapSummary: getGapSummaryHandler,
    getMissingTheory: getMissingTheoryHandler,
    getMissingPyq: getMissingPyqHandler,
    getUnverifiedPyq: getUnverifiedPyqHandler,
    getBrokenMapping: getBrokenMappingHandler,
    getNoResultSearch: getNoResultSearchHandler,
    getContentFeedback: getContentFeedbackHandler,
    getOperatorQuality: getOperatorQualityHandler,
  };
}

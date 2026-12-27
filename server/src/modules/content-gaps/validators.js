import { z } from 'zod';

const mongoId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ObjectId');

const gapCategoryEnum = z.enum([
  'missing_theory',
  'missing_pyq',
  'unverified_pyq',
  'broken_mapping',
  'no_result_search',
  'content_feedback',
]);

export const gapSummaryQuerySchema = z.object({
  subjectId: mongoId.optional(),
  subjectOfferingId: mongoId.optional(),
  category: gapCategoryEnum.optional(),
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('20'),
});

export const missingTheoryQuerySchema = z.object({
  subjectId: mongoId.optional(),
  subjectOfferingId: mongoId.optional(),
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('20'),
});

export const missingPyqQuerySchema = z.object({
  subjectId: mongoId.optional(),
  subjectOfferingId: mongoId.optional(),
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('20'),
});

export const unverifiedPyqQuerySchema = z.object({
  subjectId: mongoId.optional(),
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('20'),
});

export const brokenMappingQuerySchema = z.object({
  subjectId: mongoId.optional(),
  status: z.enum(['pending', 'archived']).optional(),
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('20'),
});

export const noResultSearchQuerySchema = z.object({
  from: z.string().datetime().optional().nullable(),
  to: z.string().datetime().optional().nullable(),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('50'),
});

export const contentFeedbackQuerySchema = z.object({
  status: z.enum(['pending', 'reviewed', 'dismissed']).optional(),
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('20'),
});

export const operatorQualityQuerySchema = z.object({
  operatorId: mongoId.optional(),
});

export function validate(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    const err = new Error('Validation failed');
    err.statusCode = 400;
    err.details = details;
    throw err;
  }
  return result.data;
}

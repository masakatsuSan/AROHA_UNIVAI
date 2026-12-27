import { z } from 'zod';

const mongoId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ObjectId');

const EVENT_NAMES = z.enum([
  'user_registered',
  'email_verified',
  'onboarding_completed',
  'subject_opened',
  'unit_opened',
  'chapter_opened',
  'topic_opened',
  'theory_section_viewed',
  'theory_section_completed',
  'topic_progress_updated',
  'pyq_list_opened',
  'pyq_opened',
  'pyq_attempt_started',
  'pyq_attempt_submitted',
  'solution_opened',
  'topic_bookmarked',
  'search_performed',
  'search_no_results',
  'content_feedback_submitted',
  'content_request_submitted',
  'session_started',
  'session_ended',
  'topic_engagement_recorded',
]);

export const analyticsEventCreateSchema = z.object({
  event: EVENT_NAMES,
  distinctId: z.string().trim().min(1, 'distinctId is required'),
  sessionId: z.string().trim().optional().nullable(),
  userId: mongoId.optional().nullable(),
  timestamp: z.string().datetime().optional().nullable(),
  properties: z.record(z.string(), z.any()).default({}),
});

export const analyticsEventQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .optional()
    .default('20'),
  event: EVENT_NAMES.optional(),
  distinctId: z.string().trim().optional().nullable(),
  sessionId: z.string().trim().optional().nullable(),
  userId: mongoId.optional().nullable(),
  from: z.string().datetime().optional().nullable(),
  to: z.string().datetime().optional().nullable(),
});

export const analyticsSummaryQuerySchema = z.object({
  from: z.string().datetime().optional().nullable(),
  to: z.string().datetime().optional().nullable(),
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

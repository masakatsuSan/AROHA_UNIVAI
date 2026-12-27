import { z } from 'zod';

const email = z.string().email('Invalid email address').trim().toLowerCase();
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must not exceed 128 characters');
const role = z.enum(['student', 'operator', 'super_admin']).default('student');
const token = z.string().min(1, 'Token is required');
const mongoId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const registerSchema = z.object({
  email,
  password,
  role: role.optional(),
});

export const loginSchema = z.object({
  email,
  password,
});

export const verifyEmailSchema = z.object({
  token,
});

export const resendVerificationSchema = z.object({
  email,
});

export const forgotPasswordSchema = z.object({
  email,
});

export const resetPasswordSchema = z.object({
  token,
  password,
});

export const createInvitationSchema = z.object({
  email,
});

export const acceptInvitationSchema = z.object({
  token,
  password,
});

export const inviteIdParamSchema = z.object({
  invitationId: z.string().min(1, 'Invitation ID is required'),
});

export const operatorIdParamSchema = z.object({
  operatorId: z.string().min(1, 'Operator ID is required'),
});

export const listInvitationsQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .optional()
    .default('20'),
});

export const listAuditLogsQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .optional()
    .default('20'),
  actorId: z.string().optional(),
  action: z.string().optional(),
  targetType: z.string().optional(),
});

export const onboardingSubmitSchema = z.object({
  collegeId: mongoId,
  programmeId: mongoId,
  disciplineId: mongoId,
  academicBatchId: mongoId,
  curriculumVersionId: mongoId,
  semesterNumber: z.number().int().min(1, 'Semester must be at least 1').max(12, 'Semester must be at most 12'),
});

export const onboardingUpdateSchema = z.object({
  collegeId: mongoId.optional(),
  programmeId: mongoId.optional(),
  disciplineId: mongoId.optional(),
  academicBatchId: mongoId.optional(),
  curriculumVersionId: mongoId.optional(),
  semesterNumber: z.number().int().min(1, 'Semester must be at least 1').max(12, 'Semester must be at most 12').optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field is required for update', path: ['collegeId'] }
);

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

import { z } from 'zod';

const email = z.string().email('Invalid email address').trim().toLowerCase();
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must not exceed 128 characters');
const token = z.string().min(1, 'Token is required');
const mongoId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const registerSchema = z.object({
  email,
  password,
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
  departmentId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export const createAssignmentSchema = z.object({
  operatorId: mongoId,
  subjectId: mongoId,
});

export const createAdminSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().trim().min(1, 'Name is required').max(120).optional(),
  departmentId: mongoId.optional().nullable(),
});

export const updateAdminSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  departmentId: mongoId.optional().nullable(),
  status: z.enum(['active', 'suspended']).optional(),
}).refine((d) => Object.keys(d).length > 0, { message: 'At least one field is required' });

export const resetAdminPasswordSchema = z.object({
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

export const listUsersQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('20'),
  role: z.enum(['student', 'operator', 'super_admin']).optional(),
  status: z.enum(['pending_verification', 'active', 'suspended']).optional(),
  search: z.string().max(120).optional(),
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

export const RESERVED_NICKNAMES = new Set([
  'admin',
  'super-admin',
  'superadmin',
  'ops',
  'app',
  'login',
  'register',
  'verify-email',
  'privacy',
  'terms',
  'subjects',
  'community',
  'settings',
  'dashboard',
  'api',
  'welcome',
  'aroha',
  'support',
  'help',
  'about',
  'pricing',
  'content-gaps',
]);

const RASTER_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
export const MAX_AVATAR_DATA_URL_LENGTH = 260_000;

export const nicknameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]{2,29}$/, 'Use 3–30 lowercase letters, numbers, hyphens, or underscores')
  .refine((val) => !RESERVED_NICKNAMES.has(val), 'That nickname is reserved');

const optionalSafeSocialUrl = (label, allowedHosts) =>
  z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v))
    .refine((v) => {
      if (!v) return true;
      try {
        const parsed = new URL(v);
        if (parsed.protocol !== 'https:') return false;
        const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
        return allowedHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
      } catch {
        return false;
      }
    }, `Enter a valid https:// ${label} URL`);

const safeRasterImageDataUrl = z
  .string()
  .min(30, 'Image data is required')
  .max(MAX_AVATAR_DATA_URL_LENGTH, 'Compressed image must be under ~180 KB')
  .refine(
    (val) => RASTER_DATA_URL_RE.test(val),
    'Only PNG, JPEG, or WebP image uploads are allowed (SVG is blocked)'
  );

export const updateMyProfileSchema = z.object({
  fullName: z.string().trim().min(1, 'Name cannot be empty').max(120).optional(),
  nickname: nicknameSchema.optional().nullable(),
  bio: z.string().trim().max(280, 'Bio must be 280 characters or fewer').optional().nullable(),
  location: z
    .object({
      city: z.string().trim().max(80).optional().nullable(),
      state: z.string().trim().max(80).optional().nullable(),
      country: z.string().trim().max(80).optional().nullable(),
    })
    .optional(),
  avatarSource: z.enum(['none', 'gallery', 'upload']).optional(),
  avatarId: mongoId.optional().nullable(),
  avatarDataUrl: safeRasterImageDataUrl.optional().nullable(),
  isProfilePublic: z.boolean().optional(),
  socialLinks: z
    .object({
      linkedin: optionalSafeSocialUrl('LinkedIn', ['linkedin.com']),
      x: optionalSafeSocialUrl('X / Twitter', ['x.com', 'twitter.com']),
      youtube: optionalSafeSocialUrl('YouTube', ['youtube.com', 'youtu.be']),
      github: optionalSafeSocialUrl('GitHub', ['github.com']),
    })
    .optional(),
  academicSnapshot: z
    .object({
      institutionId: mongoId.optional().nullable(),
      universityName: z.string().trim().max(160).optional().nullable(),
      collegeName: z.string().trim().max(180).optional().nullable(),
      programmeName: z.string().trim().max(120).optional().nullable(),
      branchName: z.string().trim().max(120).optional().nullable(),
      yearLabel: z.string().trim().max(40).optional().nullable(),
      semesterNumber: z.coerce.number().int().min(1).max(16).optional().nullable(),
    })
    .optional(),
});

export const createAvatarSchema = z.object({
  label: z.string().trim().min(1, 'Label is required').max(60),
  category: z.enum(['Minimal', 'Campus', 'Engineering', 'Abstract', 'Other']).default('Minimal'),
  imageDataUrl: safeRasterImageDataUrl,
  isActive: z.boolean().default(true),
  displayOrder: z.number().int().min(0).max(9999).default(0),
});

export const updateAvatarSchema = z
  .object({
    label: z.string().trim().min(1).max(60).optional(),
    category: z.enum(['Minimal', 'Campus', 'Engineering', 'Abstract', 'Other']).optional(),
    isActive: z.boolean().optional(),
    displayOrder: z.number().int().min(0).max(9999).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'At least one field is required' });

export const joinWaitlistSchema = z.object({
  institutionId: mongoId.optional().nullable(),
  universityName: z.string().trim().min(2, 'University name is required').max(160),
  branch: z.string().trim().max(120).optional().nullable(),
  yearLabel: z.string().trim().max(40).optional().nullable(),
  note: z.string().trim().max(400).optional().nullable(),
});

export const updateWaitlistStatusSchema = z.object({
  status: z.enum(['waitlisted', 'approved', 'archived']),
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

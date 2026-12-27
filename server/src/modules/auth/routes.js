import express from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  requireAuth,
  requireSuperAdmin,
  requireRole,
  preventScopeEscalation,
  requireStudent,
} from './policies.js';
export function makeRoutes(controller) {
  const router = express.Router();

  // Rate limiters for sensitive endpoints
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many requests, please try again later',
  });

  const passwordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many password reset requests, please try again later',
  });

  // Public auth routes
  router.post('/register', authLimiter, controller.createRegister);
  router.post('/login', authLimiter, controller.createLogin);
  router.post('/verify-email', controller.createVerifyEmail);
  router.post('/resend-verification', authLimiter, controller.createResendVerification);
  router.post('/forgot-password', passwordResetLimiter, controller.createForgotPassword);
  router.post('/reset-password', passwordResetLimiter, controller.createResetPassword);

  // Authenticated routes
  router.post('/logout', requireAuth, controller.createLogout);
  router.post('/refresh', requireAuth, controller.createRefresh);
  router.get('/me', requireAuth, controller.getMe);

  // Student onboarding routes
  router.post('/onboarding', requireAuth, requireStudent, controller.submitOnboarding);
  router.get('/profile', requireAuth, requireStudent, controller.getOnboardingProfile);
  router.patch('/profile', requireAuth, requireStudent, controller.updateOnboarding);

  // Session management routes
  router.get('/sessions', requireAuth, controller.listSessions);
  router.delete('/sessions/:sessionId', requireAuth, controller.revokeSession);
  router.delete('/sessions', requireAuth, controller.revokeAllSessions);

  // Assignment management routes (super_admin only)
  router.post(
    '/assignments',
    requireAuth,
    requireSuperAdmin,
    preventScopeEscalation,
    controller.createAssignment
  );
  router.get(
    '/assignments',
    requireAuth,
    requireRole('operator', 'super_admin'),
    controller.listAssignments
  );
  router.delete(
    '/assignments/:subjectId',
    requireAuth,
    requireSuperAdmin,
    controller.revokeAssignment
  );
  router.get(
    '/assignments/subject/:subjectId',
    requireAuth,
    requireSuperAdmin,
    controller.listAssignmentsForSubject
  );

  // Invitation management routes (super_admin only)
  router.post(
    '/invitations',
    requireAuth,
    requireSuperAdmin,
    controller.createInvitation
  );
  router.get(
    '/invitations',
    requireAuth,
    requireSuperAdmin,
    controller.listInvitations
  );
  router.delete(
    '/invitations/:invitationId',
    requireAuth,
    requireSuperAdmin,
    controller.revokeInvitation
  );
  router.post(
    '/invitations/accept',
    controller.acceptInvitation
  );

  // Operator management routes (super_admin only)
  router.post(
    '/operators/:operatorId/suspend',
    requireAuth,
    requireSuperAdmin,
    controller.suspendOperator
  );
  router.post(
    '/operators/:operatorId/reactivate',
    requireAuth,
    requireSuperAdmin,
    controller.reactivateOperator
  );

  // Audit log routes (super_admin only)
  router.get(
    '/audit-logs',
    requireAuth,
    requireSuperAdmin,
    controller.listAuditLogs
  );

  return router;
}

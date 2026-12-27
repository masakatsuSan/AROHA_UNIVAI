import {
  register,
  login,
  logout,
  refresh,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getCurrentUser,
  getUserSessions,
  revokeUserSession,
  revokeAllUserSessions,
  createAssignment,
  listAssignments,
  revokeAssignment,
  listAssignmentsForSubject,
  createInvitation,
  listInvitations,
  revokeInvitation,
  acceptInvitation,
  suspendOperator,
  reactivateOperator,
  listAuditLogs,
  createOrUpdateStudentProfile,
  getStudentProfile,
} from './service.js';
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  createInvitationSchema,
  acceptInvitationSchema,
  inviteIdParamSchema,
  operatorIdParamSchema,
  listAuditLogsQuerySchema,
  onboardingSubmitSchema,
  onboardingUpdateSchema,
  validate,
} from './validators.js';

export function makeController() {
  async function createRegister(req, res, next) {
    try {
      const data = validate(registerSchema, req.body);
      const result = await register(data);
      return res.status(201).json({
        success: true,
        data: result,
        message: 'Account created. Verify your email to activate.',
      });
    } catch (err) {
      next(err);
    }
  }

  async function createLogin(req, res, next) {
    try {
      const data = validate(loginSchema, req.body);
      const result = await login(data, {
        deviceInfo: req.get('User-Agent') || undefined,
        ipAddress: req.ip || req.connection.remoteAddress || undefined,
      });
      res.cookie('refresh_token', result.refreshToken, {
        httpOnly: true,
        secure: process.env.COOKIE_SECURE === 'true',
        sameSite: process.env.COOKIE_SAME_SITE || 'lax',
        path: '/api/v1/auth/refresh',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      return res.json({
        success: true,
        data: { user: result.user, accessToken: result.accessToken },
        message: 'Logged in',
      });
    } catch (err) {
      next(err);
    }
  }

  async function createLogout(req, res, next) {
    try {
      const refreshToken = req.cookies.refresh_token;
      await logout(refreshToken);
      res.clearCookie('refresh_token', {
        path: '/api/v1/auth/refresh',
        httpOnly: true,
        secure: process.env.COOKIE_SECURE === 'true',
        sameSite: process.env.COOKIE_SAME_SITE || 'lax',
      });
      return res.json({ success: true, message: 'Logged out' });
    } catch (err) {
      next(err);
    }
  }

  async function createRefresh(req, res, next) {
    try {
      const refreshToken = req.cookies.refresh_token;
      if (!refreshToken) {
        const err = new Error('Refresh token required');
        err.statusCode = 401;
        err.code = 'MISSING_REFRESH_TOKEN';
        throw err;
      }
      const result = await refresh(refreshToken);
      res.cookie('refresh_token', result.refreshToken, {
        httpOnly: true,
        secure: process.env.COOKIE_SECURE === 'true',
        sameSite: process.env.COOKIE_SAME_SITE || 'lax',
        path: '/api/v1/auth/refresh',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      return res.json({
        success: true,
        data: { accessToken: result.accessToken, user: result.user },
        message: 'Token refreshed',
      });
    } catch (err) {
      next(err);
    }
  }

  async function createVerifyEmail(req, res, next) {
    try {
      const data = validate(verifyEmailSchema, req.body);
      const result = await verifyEmail(data.token);
      return res.json({
        success: true,
        data: result,
        message: 'Email verified',
      });
    } catch (err) {
      next(err);
    }
  }

  async function createResendVerification(req, res, next) {
    try {
      const data = validate(resendVerificationSchema, req.body);
      const result = await resendVerification(data.email);
      return res.json({
        success: true,
        data: result,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  }

  async function createForgotPassword(req, res, next) {
    try {
      const data = validate(forgotPasswordSchema, req.body);
      const result = await forgotPassword(data.email);
      return res.json({
        success: true,
        data: result,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  }

  async function createResetPassword(req, res, next) {
    try {
      const data = validate(resetPasswordSchema, req.body);
      const result = await resetPassword(data.token, data.password);
      return res.json({
        success: true,
        data: result,
        message: 'Password reset',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getMe(req, res, next) {
    try {
      const user = await getCurrentUser(req.user.id);
      return res.json({ success: true, data: { user }, message: 'Current user' });
    } catch (err) {
      next(err);
    }
  }

  async function listSessions(req, res, next) {
    try {
      const sessions = await getUserSessions(req.user.id);
      return res.json({
        success: true,
        data: { sessions },
        message: 'Active sessions',
      });
    } catch (err) {
      next(err);
    }
  }

  async function revokeSession(req, res, next) {
    try {
      const { sessionId } = req.params;
      await revokeUserSession(req.user.id, sessionId);
      return res.json({ success: true, message: 'Session revoked' });
    } catch (err) {
      next(err);
    }
  }

  async function revokeAllSessions(req, res, next) {
    try {
      await revokeAllUserSessions(req.user.id);
      res.clearCookie('refresh_token', {
        path: '/api/v1/auth/refresh',
        httpOnly: true,
        secure: process.env.COOKIE_SECURE === 'true',
        sameSite: process.env.COOKIE_SAME_SITE || 'lax',
      });
      return res.json({ success: true, message: 'All sessions revoked' });
    } catch (err) {
      next(err);
    }
  }

  async function createAssignmentHandler(req, res, next) {
    try {
      const { subjectId } = req.body;
      if (!subjectId) {
        const err = new Error('subjectId is required');
        err.statusCode = 400;
        throw err;
      }
      const assignment = await createAssignment(
        req.user.id,
        subjectId,
        req.user.id
      );
      return res.status(201).json({
        success: true,
        data: { assignment },
        message: 'Assignment created',
      });
    } catch (err) {
      next(err);
    }
  }

  async function listAssignmentsHandler(req, res, next) {
    try {
      const assignments = await listAssignments(req.user.id);
      return res.json({
        success: true,
        data: { assignments },
        message: 'Assignments listed',
      });
    } catch (err) {
      next(err);
    }
  }

  async function revokeAssignmentHandler(req, res, next) {
    try {
      const { subjectId } = req.params;
      await revokeAssignment(req.user.id, subjectId, req.user.id);
      return res.json({ success: true, message: 'Assignment revoked' });
    } catch (err) {
      next(err);
    }
  }

  async function listAssignmentsForSubjectHandler(req, res, next) {
    try {
      const { subjectId } = req.params;
      const assignments = await listAssignmentsForSubject(subjectId);
      return res.json({
        success: true,
        data: { assignments },
        message: 'Subject assignments listed',
      });
    } catch (err) {
      next(err);
    }
  }

  async function createInvitationHandler(req, res, next) {
    try {
      const data = validate(createInvitationSchema, req.body);
      const result = await createInvitation({
        email: data.email,
        invitedBy: req.user.id,
        ipAddress: req.ip || req.connection.remoteAddress || undefined,
      });
      return res.status(201).json({
        success: true,
        data: result,
        message: 'Invitation created',
      });
    } catch (err) {
      next(err);
    }
  }

  async function listInvitationsHandler(req, res, next) {
    try {
      const invitations = await listInvitations(req.user.id);
      return res.json({
        success: true,
        data: { invitations },
        message: 'Invitations listed',
      });
    } catch (err) {
      next(err);
    }
  }

  async function revokeInvitationHandler(req, res, next) {
    try {
      const data = validate(inviteIdParamSchema, req.params);
      await revokeInvitation(
        data.invitationId,
        req.user.id,
        req.ip || req.connection.remoteAddress || undefined
      );
      return res.json({ success: true, message: 'Invitation revoked' });
    } catch (err) {
      next(err);
    }
  }

  async function acceptInvitationHandler(req, res, next) {
    try {
      const data = validate(acceptInvitationSchema, req.body);
      const result = await acceptInvitation(
        data.token,
        data.password,
        req.ip || req.connection.remoteAddress || undefined
      );
      return res.json({
        success: true,
        data: result,
        message: 'Invitation accepted',
      });
    } catch (err) {
      next(err);
    }
  }

  async function suspendOperatorHandler(req, res, next) {
    try {
      const data = validate(operatorIdParamSchema, req.params);
      const result = await suspendOperator(
        data.operatorId,
        req.user.id,
        req.ip || req.connection.remoteAddress || undefined
      );
      return res.json({
        success: true,
        data: { user: result.user },
        message: 'Operator suspended',
      });
    } catch (err) {
      next(err);
    }
  }

  async function reactivateOperatorHandler(req, res, next) {
    try {
      const data = validate(operatorIdParamSchema, req.params);
      const result = await reactivateOperator(
        data.operatorId,
        req.user.id,
        req.ip || req.connection.remoteAddress || undefined
      );
      return res.json({
        success: true,
        data: { user: result.user },
        message: 'Operator reactivated',
      });
    } catch (err) {
      next(err);
    }
  }

  async function listAuditLogsHandler(req, res, next) {
    try {
      const data = validate(listAuditLogsQuerySchema, req.query);
      const result = await listAuditLogs({
        actorId: data.actorId,
        action: data.action,
        targetType: data.targetType,
        page: data.page,
        limit: data.limit,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Audit logs listed',
      });
    } catch (err) {
      next(err);
    }
  }

  async function submitOnboardingHandler(req, res, next) {
    try {
      const data = validate(onboardingSubmitSchema, req.body);
      const profile = await createOrUpdateStudentProfile(data, req.user.id);
      return res.status(201).json({
        success: true,
        data: { profile },
        message: 'Academic profile created',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getOnboardingProfileHandler(req, res, next) {
    try {
      const profile = await getStudentProfile(req.user.id);
      return res.json({
        success: true,
        data: { profile },
        message: 'Academic profile fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function updateOnboardingHandler(req, res, next) {
    try {
      const data = validate(onboardingUpdateSchema, req.body);
      const profile = await createOrUpdateStudentProfile(data, req.user.id);
      return res.json({
        success: true,
        data: { profile },
        message: 'Academic profile updated',
      });
    } catch (err) {
      next(err);
    }
  }

  return {
    createRegister,
    createLogin,
    createLogout,
    createRefresh,
    createVerifyEmail,
    createResendVerification,
    createForgotPassword,
    createResetPassword,
    getMe,
    listSessions,
    revokeSession,
    revokeAllSessions,
    createAssignment: createAssignmentHandler,
    listAssignments: listAssignmentsHandler,
    revokeAssignment: revokeAssignmentHandler,
    listAssignmentsForSubject: listAssignmentsForSubjectHandler,
    createInvitation: createInvitationHandler,
    listInvitations: listInvitationsHandler,
    revokeInvitation: revokeInvitationHandler,
    acceptInvitation: acceptInvitationHandler,
    suspendOperator: suspendOperatorHandler,
    reactivateOperator: reactivateOperatorHandler,
    listAuditLogs: listAuditLogsHandler,
    submitOnboarding: submitOnboardingHandler,
    getOnboardingProfile: getOnboardingProfileHandler,
    updateOnboarding: updateOnboardingHandler,
  };
}

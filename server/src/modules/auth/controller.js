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
  listUsers,
  createAdminAccount,
  updateAdminAccount,
  resetAdminPassword,
  listAdmins,
  createOrUpdateStudentProfile,
  getStudentProfile,
} from './service.js';
import {
  getMyAccountProfile,
  checkNicknameAvailability,
  updateMyAccountProfile,
  getPublicProfileByNickname,
  listPlatformAvatars,
  createPlatformAvatar,
  updatePlatformAvatar,
  deletePlatformAvatar,
  getMyWaitlistEntries,
  joinCommunityWaitlist,
  listWaitlistEntries,
  updateWaitlistStatus,
} from './profileService.js';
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
  createAssignmentSchema,
  createAdminSchema,
  updateAdminSchema,
  resetAdminPasswordSchema,
  listUsersQuerySchema,
  onboardingSubmitSchema,
  onboardingUpdateSchema,
  updateMyProfileSchema,
  createAvatarSchema,
  updateAvatarSchema,
  joinWaitlistSchema,
  updateWaitlistStatusSchema,
  validate,
} from './validators.js';

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
    path: '/api/v1/auth/refresh',
  };
}

function isAllowedCookieOrigin(req) {
  const origin = req.get('origin');
  if (!origin) return true;
  const configured = (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (configured.includes(origin)) return true;
  const host = req.get('x-forwarded-host') || req.get('host');
  if (!host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}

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
      if (!isAllowedCookieOrigin(req)) {
        const err = new Error('Cross-origin refresh request blocked');
        err.statusCode = 403;
        err.code = 'INVALID_ORIGIN';
        throw err;
      }
      const refreshToken = req.cookies.refresh_token;
      if (!refreshToken) {
        const err = new Error('Refresh token required');
        err.statusCode = 401;
        err.code = 'MISSING_REFRESH_TOKEN';
        throw err;
      }
      const result = await refresh(refreshToken);
      res.cookie('refresh_token', result.refreshToken, {
        ...getRefreshCookieOptions(),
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
      const data = validate(createAssignmentSchema, req.body);
      const assignment = await createAssignment(
        data.operatorId,
        data.subjectId,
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
      const operatorId = req.user.role === 'super_admin' ? req.query.operatorId : req.user.id;
      const assignments = await listAssignments(operatorId, { role: req.user.role });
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
      const operatorId = req.params.operatorId || req.query.operatorId || req.body?.operatorId;
      if (!operatorId) {
        const err = new Error('operatorId is required');
        err.statusCode = 400;
        err.code = 'OPERATOR_ID_REQUIRED';
        throw err;
      }
      await revokeAssignment(operatorId, subjectId, req.user.id);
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
        departmentId: data.departmentId,
        from: data.from,
        to: data.to,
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

  async function createAdminHandler(req, res, next) {
    try {
      const data = validate(createAdminSchema, req.body);
      const result = await createAdminAccount({
        ...data,
        createdBy: req.user.id,
        ipAddress: req.ip || req.connection?.remoteAddress || undefined,
      });
      return res.status(201).json({
        success: true,
        data: result,
        message: 'Department admin account created',
      });
    } catch (err) {
      next(err);
    }
  }

  async function listAdminsHandler(req, res, next) {
    try {
      const result = await listAdmins({
        departmentId: req.query.departmentId || undefined,
        status: req.query.status || undefined,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Department admins listed',
      });
    } catch (err) {
      next(err);
    }
  }

  async function updateAdminHandler(req, res, next) {
    try {
      const params = validate(operatorIdParamSchema, req.params);
      const data = validate(updateAdminSchema, req.body);
      const result = await updateAdminAccount(
        params.operatorId,
        data,
        req.user.id,
        req.ip || req.connection?.remoteAddress || undefined
      );
      return res.json({
        success: true,
        data: result,
        message: 'Department admin updated',
      });
    } catch (err) {
      next(err);
    }
  }

  async function resetAdminPasswordHandler(req, res, next) {
    try {
      const params = validate(operatorIdParamSchema, req.params);
      const data = validate(resetAdminPasswordSchema, req.body);
      const result = await resetAdminPassword(
        params.operatorId,
        data.newPassword,
        req.user.id,
        req.ip || req.connection?.remoteAddress || undefined
      );
      return res.json({
        success: true,
        data: result,
        message: 'Admin password reset and active sessions revoked',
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

  async function listUsersHandler(req, res, next) {
    try {
      const data = validate(listUsersQuerySchema, req.query);
      const result = await listUsers({
        role: data.role,
        status: data.status,
        search: data.search,
        page: data.page,
        limit: data.limit,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Users listed',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getMyProfileHandler(req, res, next) {
    try {
      const result = await getMyAccountProfile(req.user.id);
      return res.json({
        success: true,
        data: result,
        message: 'Account profile fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function updateMyProfileHandler(req, res, next) {
    try {
      const data = validate(updateMyProfileSchema, req.body);
      const result = await updateMyAccountProfile(req.user.id, data);
      return res.json({
        success: true,
        data: result,
        message: 'Profile updated',
      });
    } catch (err) {
      next(err);
    }
  }

  async function checkHandleHandler(req, res, next) {
    try {
      const result = await checkNicknameAvailability(req.query.nickname, req.user.id);
      return res.json({
        success: true,
        data: result,
        message: result.reason,
      });
    } catch (err) {
      next(err);
    }
  }

  async function getPublicProfileHandler(req, res, next) {
    try {
      const result = await getPublicProfileByNickname(req.params.nickname);
      return res.json({
        success: true,
        data: result,
        message: result.isPrivate ? 'Profile is private' : 'Public profile fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function listAvatarsHandler(req, res, next) {
    try {
      const includeInactive =
        req.user?.role === 'super_admin' && req.query.includeInactive === 'true';
      const result = await listPlatformAvatars({ includeInactive });
      return res.json({
        success: true,
        data: result,
        message: 'Avatars listed',
      });
    } catch (err) {
      next(err);
    }
  }

  async function createAvatarHandler(req, res, next) {
    try {
      const data = validate(createAvatarSchema, req.body);
      const avatar = await createPlatformAvatar(
        data,
        req.user.id,
        req.ip || req.connection?.remoteAddress || undefined
      );
      return res.status(201).json({
        success: true,
        data: { avatar },
        message: 'Avatar added to gallery',
      });
    } catch (err) {
      next(err);
    }
  }

  async function updateAvatarHandler(req, res, next) {
    try {
      const data = validate(updateAvatarSchema, req.body);
      const avatar = await updatePlatformAvatar(
        req.params.avatarId,
        data,
        req.user.id,
        req.ip || req.connection?.remoteAddress || undefined
      );
      return res.json({
        success: true,
        data: { avatar },
        message: 'Avatar updated',
      });
    } catch (err) {
      next(err);
    }
  }

  async function deleteAvatarHandler(req, res, next) {
    try {
      await deletePlatformAvatar(
        req.params.avatarId,
        req.user.id,
        req.ip || req.connection?.remoteAddress || undefined
      );
      return res.json({
        success: true,
        message: 'Avatar removed from gallery',
      });
    } catch (err) {
      next(err);
    }
  }

  async function getMyWaitlistHandler(req, res, next) {
    try {
      const result = await getMyWaitlistEntries(req.user.id);
      return res.json({
        success: true,
        data: result,
        message: 'Waitlist entries fetched',
      });
    } catch (err) {
      next(err);
    }
  }

  async function joinWaitlistHandler(req, res, next) {
    try {
      const data = validate(joinWaitlistSchema, req.body);
      const entry = await joinCommunityWaitlist(req.user.id, data);
      return res.status(201).json({
        success: true,
        data: { entry },
        message: 'Joined university server waitlist',
      });
    } catch (err) {
      next(err);
    }
  }

  async function listWaitlistHandler(req, res, next) {
    try {
      const result = await listWaitlistEntries({
        status: req.query.status || undefined,
        search: req.query.search || undefined,
      });
      return res.json({
        success: true,
        data: result,
        message: 'Community waitlist listed',
      });
    } catch (err) {
      next(err);
    }
  }

  async function updateWaitlistStatusHandler(req, res, next) {
    try {
      const data = validate(updateWaitlistStatusSchema, req.body);
      const entry = await updateWaitlistStatus(
        req.params.entryId,
        data.status,
        req.user.id,
        req.ip || req.connection?.remoteAddress || undefined
      );
      return res.json({
        success: true,
        data: { entry },
        message: 'Waitlist status updated',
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
    listUsers: listUsersHandler,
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
    createAdmin: createAdminHandler,
    listAdmins: listAdminsHandler,
    updateAdmin: updateAdminHandler,
    resetAdminPassword: resetAdminPasswordHandler,
    submitOnboarding: submitOnboardingHandler,
    getOnboardingProfile: getOnboardingProfileHandler,
    updateOnboarding: updateOnboardingHandler,
    getMyProfile: getMyProfileHandler,
    updateMyProfile: updateMyProfileHandler,
    checkHandle: checkHandleHandler,
    getPublicProfile: getPublicProfileHandler,
    listAvatars: listAvatarsHandler,
    createAvatar: createAvatarHandler,
    updateAvatar: updateAvatarHandler,
    deleteAvatar: deleteAvatarHandler,
    getMyWaitlist: getMyWaitlistHandler,
    joinWaitlist: joinWaitlistHandler,
    listWaitlist: listWaitlistHandler,
    updateWaitlistStatus: updateWaitlistStatusHandler,
  };
}

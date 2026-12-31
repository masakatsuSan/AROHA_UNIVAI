import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import {
  User,
  Session,
  AdminAssignment,
  OperatorInvitation,
  AuditLog,
  StudentProfile,
  PlatformAvatar,
} from './models.js';
import {
  College,
  Programme,
  Discipline,
  AcademicBatch,
  CurriculumVersion,
} from '../academic-catalogue/models.js';

const ACCESS_TOKEN_TTL = process.env.ACCESS_TOKEN_TTL || '15m';
const REFRESH_TOKEN_TTL = process.env.REFRESH_TOKEN_TTL || '7d';
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function signAccessToken(userId, role) {
  return jwt.sign(
    { sub: userId, role, type: 'access' },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL }
  );
}

function signRefreshToken(userId) {
  return jwt.sign(
    { sub: userId, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_TOKEN_TTL }
  );
}

function generateVerificationToken() {
  return crypto.randomBytes(32).toString('hex');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function shouldExposeTestToken() {
  return process.env.NODE_ENV === 'test' && process.env.EXPOSE_TEST_TOKENS !== 'false';
}

function sanitizeUser(user) {
  if (!user) return null;
  if (typeof user.toSafeObject === 'function') {
    return user.toSafeObject();
  }
  const obj = { ...user };
  delete obj.passwordHash;
  delete obj.emailVerificationToken;
  delete obj.passwordResetToken;
  delete obj.avatarDataUrl;
  return obj;
}

async function createSession(user, refreshToken, deviceInfo, ipAddress) {
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  const session = new Session({
    userId: user._id,
    tokenHash,
    expiresAt,
    deviceInfo: deviceInfo || null,
    ipAddress: ipAddress || null,
    lastUsedAt: new Date(),
  });
  await session.save();
  return session;
}

async function getSession(token) {
  const tokenHash = hashToken(token);
  const session = await Session.findOne({
    tokenHash,
    revoked: false,
    expiresAt: { $gt: new Date() },
  }).lean();
  return session;
}

async function revokeSession(token) {
  const tokenHash = hashToken(token);
  await Session.findOneAndUpdate(
    { tokenHash },
    { revoked: true, revokedAt: new Date() }
  );
}

async function revokeAllSessions(userId) {
  await Session.updateMany(
    { userId, revoked: false },
    { revoked: true, revokedAt: new Date() }
  );
}

async function getActiveSessions(userId) {
  const sessions = await Session.find({
    userId,
    revoked: false,
    expiresAt: { $gt: new Date() },
  })
    .select('-tokenHash')
    .sort({ lastUsedAt: -1 })
    .lean();
  return sessions;
}

export async function register({ email, password }) {
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    const err = new Error('Email already registered');
    err.statusCode = 409;
    err.code = 'DUPLICATE_RECORD';
    throw err;
  }

  const verificationToken = generateVerificationToken();
  const user = new User({
    email,
    passwordHash: password,
    role: 'student',
    status: 'pending_verification',
    emailVerificationToken: hashToken(verificationToken),
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
  await user.save();

  const response = {
    user: sanitizeUser(user),
  };
  if (shouldExposeTestToken()) {
    response.verificationToken = verificationToken;
  }
  return response;
}

export async function login({ email, password, deviceInfo, ipAddress }) {
  const user = await User.findOne({ email });
  if (!user) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }

  if (user.status === 'suspended') {
    const err = new Error('Account is suspended');
    err.statusCode = 403;
    err.code = 'ACCOUNT_SUSPENDED';
    throw err;
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = signAccessToken(user._id, user.role);
  const refreshToken = signRefreshToken(user._id);

  await createSession(user, refreshToken, deviceInfo, ipAddress);

  return {
    user: user.toSafeObject(),
    accessToken,
    refreshToken,
  };
}

export async function logout(token) {
  if (token) {
    await revokeSession(token);
  }
  return { message: 'Logged out' };
}

export async function refresh(refreshToken) {
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    const e = new Error('Invalid or expired refresh token');
    e.statusCode = 401;
    e.code = 'INVALID_REFRESH_TOKEN';
    throw e;
  }

  if (decoded.type !== 'refresh') {
    const e = new Error('Invalid token type');
    e.statusCode = 401;
    e.code = 'INVALID_TOKEN_TYPE';
    throw e;
  }

  const session = await getSession(refreshToken);
  if (!session) {
    const e = new Error('Session not found or expired');
    e.statusCode = 401;
    e.code = 'SESSION_NOT_FOUND';
    throw e;
  }

  const user = await User.findById(session.userId);
  if (!user) {
    const e = new Error('User not found');
    e.statusCode = 404;
    e.code = 'USER_NOT_FOUND';
    throw e;
  }

  if (user.status === 'suspended') {
    const e = new Error('Account is suspended');
    e.statusCode = 403;
    e.code = 'ACCOUNT_SUSPENDED';
    throw e;
  }

  // Rotate: revoke old session, create new one
  await revokeSession(refreshToken);
  const newAccessToken = signAccessToken(user._id, user.role);
  const newRefreshToken = signRefreshToken(user._id);
  await createSession(user, newRefreshToken, session.deviceInfo, session.ipAddress);

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    user: user.toSafeObject(),
  };
}

export async function verifyEmail(token) {
  const hashedToken = hashToken(token);
  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: new Date() },
  });

  if (!user) {
    const err = new Error('Invalid or expired verification token');
    err.statusCode = 400;
    err.code = 'INVALID_VERIFICATION_TOKEN';
    throw err;
  }

  user.emailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  if (user.status === 'pending_verification') {
    user.status = 'active';
  }
  await user.save();

  return { user: user.toSafeObject() };
}

export async function resendVerification(email) {
  const user = await User.findOne({ email });
  if (!user) {
    // Don't reveal whether email exists
    return { message: 'If the email exists, a verification link has been sent' };
  }

  if (user.emailVerified) {
    const err = new Error('Email already verified');
    err.statusCode = 400;
    err.code = 'EMAIL_ALREADY_VERIFIED';
    throw err;
  }

  const verificationToken = generateVerificationToken();
  user.emailVerificationToken = hashToken(verificationToken);
  user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();

  const response = {
    message: 'Verification email sent',
  };
  if (shouldExposeTestToken()) {
    response.verificationToken = verificationToken;
  }
  return response;
}

export async function forgotPassword(email) {
  const user = await User.findOne({ email });
  if (!user) {
    // Don't reveal whether email exists
    return { message: 'If the email exists, a password reset link has been sent' };
  }

  const resetToken = generateVerificationToken();
  user.passwordResetToken = hashToken(resetToken);
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const response = {
    message: 'Password reset email sent',
  };
  if (shouldExposeTestToken()) {
    response.resetToken = resetToken;
  }
  return response;
}

export async function resetPassword(token, password) {
  const hashedToken = hashToken(token);
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: new Date() },
  });

  if (!user) {
    const err = new Error('Invalid or expired reset token');
    err.statusCode = 400;
    err.code = 'INVALID_RESET_TOKEN';
    throw err;
  }

  user.passwordHash = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  if (user.status === 'pending_verification') {
    user.status = 'active';
  }
  await user.save();
  await revokeAllSessions(user._id);

  return { user: sanitizeUser(user) };
}

export async function getCurrentUser(userId) {
  const user = await User.findById(userId).lean();
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    err.code = 'USER_NOT_FOUND';
    throw err;
  }
  let avatarUrl = null;
  if (user.avatarSource === 'upload' && user.avatarDataUrl) {
    avatarUrl = user.avatarDataUrl;
  } else if (user.avatarSource === 'gallery' && user.avatarId) {
    const avatar = await PlatformAvatar.findById(user.avatarId)
      .select('imageDataUrl isActive')
      .lean();
    if (avatar && avatar.isActive) avatarUrl = avatar.imageDataUrl;
  }
  return { ...sanitizeUser(user), avatarUrl };
}

export async function getUserSessions(userId) {
  return getActiveSessions(userId);
}

export async function revokeUserSession(userId, sessionId) {
  const session = await Session.findOne({ _id: sessionId, userId });
  if (!session) {
    const err = new Error('Session not found');
    err.statusCode = 404;
    err.code = 'SESSION_NOT_FOUND';
    throw err;
  }
  session.revoked = true;
  session.revokedAt = new Date();
  await session.save();
  return { message: 'Session revoked' };
}

export async function revokeAllUserSessions(userId) {
  await revokeAllSessions(userId);
  return { message: 'All sessions revoked' };
}

export async function checkScope(operatorId, subjectId) {
  const assignment = await AdminAssignment.findOne({
    operatorId,
    subjectId,
    status: 'active',
  }).lean();
  return !!assignment;
}

export async function checkDepartmentOrSubjectScope(actorId, subjectId, actorRole) {
  if (actorRole === 'super_admin') return true;
  if (!actorId || !subjectId) return false;
  if (await checkScope(actorId, subjectId)) return true;

  const user = await User.findById(actorId).select('role departmentId status').lean();
  if (!user || user.role !== 'operator' || user.status === 'suspended' || !user.departmentId) {
    return false;
  }

  const { Subject } = await import('../academic-catalogue/models.js');
  const [dept, subj] = await Promise.all([
    Discipline.findById(user.departmentId).select('_id code').lean(),
    Subject.findById(subjectId).select('disciplineId disciplineScopes assignedAdminId').lean(),
  ]);
  if (!dept || !subj) return false;
  if (subj.assignedAdminId && String(subj.assignedAdminId) === String(actorId)) return true;
  if (subj.disciplineId && String(subj.disciplineId) === String(dept._id)) return true;
  if (Array.isArray(subj.disciplineScopes) && dept.code && subj.disciplineScopes.includes(dept.code.toUpperCase())) {
    return true;
  }
  return false;
}

export async function listAssignments(operatorId, { role } = {}) {
  const query = role === 'super_admin' && !operatorId
    ? { status: 'active' }
    : { operatorId, status: 'active' };
  const findQuery = AdminAssignment.find(query).sort({ createdAt: -1 });
  const populated = typeof findQuery.populate === 'function'
    ? findQuery.populate('subjectId', 'title subjectCode slug status').populate('operatorId', 'email role status')
    : findQuery;
  const assignments = await populated.lean();
  return assignments.map((a) => ({
    ...a,
    subject: a.subjectId && typeof a.subjectId === 'object' ? a.subjectId : undefined,
    subjectId: a.subjectId && typeof a.subjectId === 'object' ? a.subjectId._id : a.subjectId,
    subjectCode: a.subjectId && typeof a.subjectId === 'object' ? a.subjectId.subjectCode : undefined,
    subjectName: a.subjectId && typeof a.subjectId === 'object' ? a.subjectId.title : undefined,
  }));
}

export async function createAssignment(operatorId, subjectId, grantedBy) {
  const existing = await AdminAssignment.findOne({ operatorId, subjectId });
  if (existing) {
    if (existing.status === 'active') {
      const err = new Error('Assignment already active');
      err.statusCode = 409;
      err.code = 'DUPLICATE_RECORD';
      throw err;
    }
    existing.status = 'active';
    existing.grantedBy = grantedBy;
    existing.revokedAt = undefined;
    await existing.save();
    return existing.toSafeObject();
  }

  const assignment = new AdminAssignment({
    operatorId,
    subjectId,
    grantedBy,
    status: 'active',
  });
  await assignment.save();
  await createAuditLog({
    actorId: grantedBy,
    action: 'assign_operator',
    targetType: 'AdminAssignment',
    targetId: assignment._id,
    details: { operatorId, subjectId },
  });
  return assignment.toSafeObject();
}

export async function revokeAssignment(operatorId, subjectId, revokedBy) {
  const assignment = await AdminAssignment.findOne({ operatorId, subjectId });
  if (!assignment) {
    const err = new Error('Assignment not found');
    err.statusCode = 404;
    err.code = 'ASSIGNMENT_NOT_FOUND';
    throw err;
  }
  assignment.status = 'revoked';
  assignment.revokedAt = new Date();
  await assignment.save();
  await createAuditLog({
    actorId: revokedBy,
    action: 'revoke_assignment',
    targetType: 'AdminAssignment',
    targetId: assignment._id,
    details: { operatorId, subjectId },
  });
  return { message: 'Assignment revoked' };
}

export async function listAssignmentsForSubject(subjectId) {
  const findQuery = AdminAssignment.find({
    subjectId,
    status: 'active',
  }).sort({ createdAt: -1 });
  const populated = typeof findQuery.populate === 'function'
    ? findQuery.populate('operatorId', 'email role status')
    : findQuery;
  const assignments = await populated.lean();
  return assignments;
}

async function createAuditLog({
  actorId,
  action,
  targetType,
  targetId,
  departmentId,
  previousValue,
  newValue,
  details,
  ipAddress,
}) {
  const log = new AuditLog({
    actorId,
    action,
    targetType,
    targetId,
    departmentId,
    previousValue,
    newValue,
    details,
    ipAddress,
  });
  await log.save();
  return log.toSafeObject();
}

export async function auditLog({
  actorId,
  action,
  targetType,
  targetId,
  departmentId,
  previousValue,
  newValue,
  details,
  ipAddress,
}) {
  return createAuditLog({
    actorId,
    action,
    targetType,
    targetId,
    departmentId,
    previousValue,
    newValue,
    details,
    ipAddress,
  });
}

export async function createInvitation({ email, invitedBy, ipAddress }) {
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    const err = new Error('Email already registered');
    err.statusCode = 409;
    err.code = 'DUPLICATE_RECORD';
    throw err;
  }

  const existingInvite = await OperatorInvitation.findOne({
    email,
    status: 'pending',
    expiresAt: { $gt: new Date() },
  }).lean();
  if (existingInvite) {
    const err = new Error('Invitation already pending for this email');
    err.statusCode = 409;
    err.code = 'DUPLICATE_RECORD';
    throw err;
  }

  const token = generateVerificationToken();
  const invitation = new OperatorInvitation({
    email,
    invitedBy,
    token: hashToken(token),
    status: 'pending',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });
  await invitation.save();

  await createAuditLog({
    actorId: invitedBy,
    action: 'invite_operator',
    targetType: 'OperatorInvitation',
    targetId: invitation._id,
    details: { email },
    ipAddress,
  });

  const response = {
    invitation: invitation.toSafeObject(),
  };
  if (shouldExposeTestToken()) {
    response.token = token;
  }
  return response;
}

export async function listInvitations(invitedBy) {
  const query = OperatorInvitation.find({ invitedBy });
  const selected = typeof query.select === 'function' ? query.select('-token') : query;
  const invitations = await selected.sort({ createdAt: -1 }).lean();
  return invitations.map((inv) => {
    const safe = { ...inv };
    delete safe.token;
    return safe;
  });
}

export async function revokeInvitation(invitationId, revokedBy, ipAddress) {
  const invitation = await OperatorInvitation.findById(invitationId);
  if (!invitation) {
    const err = new Error('Invitation not found');
    err.statusCode = 404;
    err.code = 'INVITATION_NOT_FOUND';
    throw err;
  }
  if (invitation.status !== 'pending') {
    const err = new Error('Invitation is not pending');
    err.statusCode = 400;
    err.code = 'INVITATION_NOT_PENDING';
    throw err;
  }

  invitation.status = 'revoked';
  await invitation.save();

  await createAuditLog({
    actorId: revokedBy,
    action: 'revoke_invitation',
    targetType: 'OperatorInvitation',
    targetId: invitationId,
    details: { email: invitation.email },
    ipAddress,
  });

  return { message: 'Invitation revoked' };
}

export async function acceptInvitation(token, password, ipAddress) {
  const hashedToken = hashToken(token);
  const invitation = await OperatorInvitation.findOne({
    token: hashedToken,
    status: 'pending',
    expiresAt: { $gt: new Date() },
  });

  if (!invitation) {
    const err = new Error('Invalid or expired invitation token');
    err.statusCode = 400;
    err.code = 'INVALID_INVITATION_TOKEN';
    throw err;
  }

  const existingUser = await User.findOne({ email: invitation.email }).lean();
  if (existingUser) {
    const err = new Error('Email already registered');
    err.statusCode = 409;
    err.code = 'DUPLICATE_RECORD';
    throw err;
  }

  const user = new User({
    email: invitation.email,
    passwordHash: password,
    role: 'operator',
    status: 'active',
    emailVerified: true,
  });
  await user.save();

  invitation.status = 'accepted';
  invitation.acceptedAt = new Date();
  await invitation.save();

  await createAuditLog({
    actorId: user._id,
    action: 'accept_invitation',
    targetType: 'User',
    targetId: user._id,
    details: { email: invitation.email },
    ipAddress,
  });

  return { user: user.toSafeObject() };
}

export async function suspendOperator(operatorId, suspendedBy, ipAddress) {
  const user = await User.findById(operatorId);
  if (!user) {
    const err = new Error('Operator not found');
    err.statusCode = 404;
    err.code = 'USER_NOT_FOUND';
    throw err;
  }
  if (user.role !== 'operator') {
    const err = new Error('User is not an operator');
    err.statusCode = 400;
    err.code = 'NOT_OPERATOR';
    throw err;
  }
  if (user.status === 'suspended') {
    const err = new Error('Operator already suspended');
    err.statusCode = 400;
    err.code = 'ALREADY_SUSPENDED';
    throw err;
  }

  user.status = 'suspended';
  await user.save();

  await revokeAllSessions(operatorId);

  await createAuditLog({
    actorId: suspendedBy,
    action: 'suspend_operator',
    targetType: 'User',
    targetId: operatorId,
    details: { email: user.email },
    ipAddress,
  });

  return { user: user.toSafeObject() };
}

export async function reactivateOperator(operatorId, reactivatedBy, ipAddress) {
  const user = await User.findById(operatorId);
  if (!user) {
    const err = new Error('Operator not found');
    err.statusCode = 404;
    err.code = 'USER_NOT_FOUND';
    throw err;
  }
  if (user.role !== 'operator') {
    const err = new Error('User is not an operator');
    err.statusCode = 400;
    err.code = 'NOT_OPERATOR';
    throw err;
  }
  if (user.status === 'active') {
    const err = new Error('Operator already active');
    err.statusCode = 400;
    err.code = 'ALREADY_ACTIVE';
    throw err;
  }

  user.status = 'active';
  await user.save();

  await createAuditLog({
    actorId: reactivatedBy,
    action: 'reactivate_operator',
    targetType: 'User',
    targetId: operatorId,
    details: { email: user.email },
    ipAddress,
  });

  return { user: user.toSafeObject() };
}

export async function listAuditLogs({
  actorId,
  action,
  targetType,
  departmentId,
  from,
  to,
  page = 1,
  limit = 20,
}) {
  const query = {};
  if (actorId) query.actorId = actorId;
  if (action) query.action = action;
  if (targetType) query.targetType = targetType;
  if (departmentId) query.departmentId = departmentId;
  if (from || to) {
    query.createdAt = {};
    if (from) {
      const d = new Date(from);
      if (!Number.isNaN(d.getTime())) query.createdAt.$gte = d;
    }
    if (to) {
      const d = new Date(to);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        query.createdAt.$lte = d;
      }
    }
    if (Object.keys(query.createdAt).length === 0) delete query.createdAt;
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;
  const findQuery = AuditLog.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(safeLimit);
  const populated = typeof findQuery.populate === 'function'
    ? findQuery.populate('actorId', 'email fullName role').populate('departmentId', 'name code')
    : findQuery;

  const [logs, total] = await Promise.all([
    populated.lean(),
    AuditLog.countDocuments(query),
  ]);

  return { logs, total, page: safePage, limit: safeLimit, pages: Math.ceil(total / safeLimit) };
}

export async function createAdminAccount({
  email,
  password,
  fullName,
  departmentId,
  createdBy,
  ipAddress,
}) {
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    const err = new Error('Email already registered');
    err.statusCode = 409;
    err.code = 'DUPLICATE_RECORD';
    throw err;
  }

  if (departmentId) {
    const dept = await Discipline.findById(departmentId).lean();
    if (!dept) {
      const err = new Error('Assigned department not found');
      err.statusCode = 400;
      err.code = 'DEPARTMENT_NOT_FOUND';
      throw err;
    }
  }

  const user = new User({
    email,
    passwordHash: password,
    fullName: fullName || undefined,
    departmentId: departmentId || undefined,
    role: 'operator',
    status: 'active',
    emailVerified: true,
    createdBy,
    updatedBy: createdBy,
  });
  await user.save();

  await createAuditLog({
    actorId: createdBy,
    action: 'create_admin',
    targetType: 'User',
    targetId: user._id,
    departmentId: departmentId || undefined,
    newValue: { email: user.email, fullName: user.fullName, role: user.role, departmentId },
    ipAddress,
  });

  return { user: user.toSafeObject() };
}

export async function updateAdminAccount(adminId, updates, updatedBy, ipAddress) {
  const user = await User.findById(adminId);
  if (!user) {
    const err = new Error('Admin account not found');
    err.statusCode = 404;
    err.code = 'USER_NOT_FOUND';
    throw err;
  }
  if (user.role !== 'operator') {
    const err = new Error('Only department admin accounts can be modified here');
    err.statusCode = 400;
    err.code = 'NOT_OPERATOR';
    throw err;
  }

  if (updates.departmentId) {
    const dept = await Discipline.findById(updates.departmentId).lean();
    if (!dept) {
      const err = new Error('Assigned department not found');
      err.statusCode = 400;
      err.code = 'DEPARTMENT_NOT_FOUND';
      throw err;
    }
  }

  const previousValue = {
    fullName: user.fullName,
    departmentId: user.departmentId,
    status: user.status,
  };

  if (updates.fullName !== undefined) user.fullName = updates.fullName;
  if (updates.departmentId !== undefined) user.departmentId = updates.departmentId || undefined;
  if (updates.status !== undefined) {
    user.status = updates.status;
    if (updates.status === 'suspended') {
      await revokeAllSessions(user._id);
    }
  }
  user.updatedBy = updatedBy;
  await user.save();

  await createAuditLog({
    actorId: updatedBy,
    action: 'update_admin',
    targetType: 'User',
    targetId: user._id,
    departmentId: user.departmentId || undefined,
    previousValue,
    newValue: {
      fullName: user.fullName,
      departmentId: user.departmentId,
      status: user.status,
    },
    ipAddress,
  });

  return { user: user.toSafeObject() };
}

export async function resetAdminPassword(adminId, newPassword, resetBy, ipAddress) {
  const user = await User.findById(adminId);
  if (!user) {
    const err = new Error('Admin account not found');
    err.statusCode = 404;
    err.code = 'USER_NOT_FOUND';
    throw err;
  }
  if (user.role !== 'operator') {
    const err = new Error('Only department admin passwords can be reset here');
    err.statusCode = 400;
    err.code = 'NOT_OPERATOR';
    throw err;
  }

  user.passwordHash = newPassword;
  user.updatedBy = resetBy;
  await user.save();
  await revokeAllSessions(user._id);

  await createAuditLog({
    actorId: resetBy,
    action: 'reset_admin_password',
    targetType: 'User',
    targetId: user._id,
    departmentId: user.departmentId || undefined,
    details: { email: user.email, sessionsRevoked: true },
    ipAddress,
  });

  return { user: user.toSafeObject() };
}

export async function listAdmins({ departmentId, status } = {}) {
  const query = { role: 'operator' };
  if (departmentId) query.departmentId = departmentId;
  if (status) query.status = status;

  const users = await User.find(query)
    .select('-passwordHash -emailVerificationToken -passwordResetToken')
    .populate('departmentId', 'name code slug status')
    .sort({ createdAt: -1 })
    .lean();

  const { Subject, Topic, TheoryContent, PYQ } = await import('../academic-catalogue/models.js');
  const enriched = await Promise.all(
    users.map(async (u) => {
      const assignments = await AdminAssignment.find({ operatorId: u._id, status: 'active' }).lean();
      const deptId = u.departmentId?._id || u.departmentId;
      const deptCode = u.departmentId?.code;
      const subjQuery = deptId
        ? {
            $or: [
              { _id: { $in: assignments.map((a) => a.subjectId) } },
              { disciplineId: deptId },
              ...(deptCode ? [{ disciplineScopes: deptCode }] : []),
            ],
          }
        : { _id: { $in: assignments.map((a) => a.subjectId) } };

      const [subjectCount, topicCount, publishedTheory, pendingTheory, pyqCount] = await Promise.all([
        Subject.countDocuments(subjQuery),
        Topic.countDocuments({ createdBy: u._id }),
        TheoryContent.countDocuments({ createdBy: u._id, status: 'published' }),
        TheoryContent.countDocuments({ createdBy: u._id, status: 'in_review' }),
        PYQ.countDocuments({ createdBy: u._id }),
      ]);

      return {
        ...sanitizeUser(u),
        department: u.departmentId && typeof u.departmentId === 'object' ? u.departmentId : null,
        workload: {
          directAssignments: assignments.length,
          subjects: subjectCount,
          topicsCreated: topicCount,
          publishedTheory,
          pendingReview: pendingTheory,
          pyqsCreated: pyqCount,
        },
      };
    })
  );

  return { admins: enriched, total: enriched.length };
}

export async function listUsers({ role, status, search, page = 1, limit = 20 } = {}) {
  const query = {};
  if (role) query.role = role;
  if (status) query.status = status;
  if (search) {
    const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.email = { $regex: escaped, $options: 'i' };
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const findQuery = User.find(query);
  const selected = typeof findQuery.select === 'function'
    ? findQuery.select('-passwordHash -emailVerificationToken -passwordResetToken')
    : findQuery;

  const [users, total] = await Promise.all([
    selected.sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
    User.countDocuments(query),
  ]);

  return {
    users: users.map(sanitizeUser),
    total,
    page: safePage,
    limit: safeLimit,
    pages: Math.ceil(total / safeLimit),
  };
}

/* ========== Student onboarding service ========== */

async function validateCatalogueReference(model, id, fieldName) {
  const doc = await model.findById(id).lean();
  if (!doc) {
    const err = new Error(`${fieldName} not found`);
    err.statusCode = 404;
    err.code = 'CATALOGUE_RECORD_NOT_FOUND';
    err.field = fieldName;
    throw err;
  }
  if (doc.status !== 'published') {
    const err = new Error(`${fieldName} is not published`);
    err.statusCode = 400;
    err.code = 'CATALOGUE_RECORD_NOT_PUBLISHED';
    err.field = fieldName;
    throw err;
  }
  return doc;
}

export async function createOrUpdateStudentProfile(data, userId) {
  const {
    collegeId,
    programmeId,
    disciplineId,
    academicBatchId,
    curriculumVersionId,
    semesterNumber,
  } = data;

  const user = await User.findById(userId);
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    err.code = 'USER_NOT_FOUND';
    throw err;
  }

  if (user.role !== 'student') {
    const err = new Error('Only students can create an academic profile');
    err.statusCode = 403;
    err.code = 'NOT_STUDENT';
    throw err;
  }

  const existing = await StudentProfile.findOne({ userId }).lean();

  // Merge new data with existing profile for updates
  const merged = {
    collegeId: collegeId ?? existing?.collegeId,
    programmeId: programmeId ?? existing?.programmeId,
    disciplineId: disciplineId ?? existing?.disciplineId,
    academicBatchId: academicBatchId ?? existing?.academicBatchId,
    curriculumVersionId: curriculumVersionId ?? existing?.curriculumVersionId,
    semesterNumber: semesterNumber ?? existing?.semesterNumber,
  };

  if (merged.collegeId && merged.programmeId && merged.disciplineId && merged.academicBatchId && merged.curriculumVersionId) {
    // Validate all catalogue references exist and are published
    await validateCatalogueReference(College, merged.collegeId, 'collegeId');
    await validateCatalogueReference(Programme, merged.programmeId, 'programmeId');
    await validateCatalogueReference(Discipline, merged.disciplineId, 'disciplineId');
    await validateCatalogueReference(AcademicBatch, merged.academicBatchId, 'academicBatchId');
    await validateCatalogueReference(CurriculumVersion, merged.curriculumVersionId, 'curriculumVersionId');
  } else {
    const missingFields = [];
    if (!merged.collegeId) missingFields.push('collegeId');
    if (!merged.programmeId) missingFields.push('programmeId');
    if (!merged.disciplineId) missingFields.push('disciplineId');
    if (!merged.academicBatchId) missingFields.push('academicBatchId');
    if (!merged.curriculumVersionId) missingFields.push('curriculumVersionId');
    if (missingFields.length > 0) {
      const err = new Error(`Missing required fields: ${missingFields.join(', ')}`);
      err.statusCode = 400;
      err.code = 'MISSING_FIELDS';
      throw err;
    }
  }

  const profileData = {
    userId,
    collegeId: merged.collegeId,
    programmeId: merged.programmeId,
    disciplineId: merged.disciplineId,
    academicBatchId: merged.academicBatchId,
    curriculumVersionId: merged.curriculumVersionId,
    semesterNumber: merged.semesterNumber,
    status: 'completed',
    completedAt: new Date(),
    updatedBy: userId,
    updatedAt: new Date(),
  };

  let profile;
  if (existing) {
    profile = await StudentProfile.findOneAndUpdate(
      { userId },
      { ...profileData, _id: existing._id },
      { new: true, runValidators: true }
    ).lean();
  } else {
    profileData.createdBy = userId;
    profileData.createdAt = new Date();
    profile = new StudentProfile(profileData);
    await profile.save();
    profile = profile.toObject();
  }

  return profile;
}

export async function getStudentProfile(userId) {
  const profile = await StudentProfile.findOne({ userId }).lean();
  if (!profile) {
    const err = new Error('Student profile not found');
    err.statusCode = 404;
    err.code = 'PROFILE_NOT_FOUND';
    throw err;
  }
  return profile;
}

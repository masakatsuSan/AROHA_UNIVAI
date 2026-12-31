import {
  Student360Access,
} from './models.js';
import {
  User,
  StudentProfile,
  AuditLog,
} from '../auth/models.js';
import {
  Progress,
  Bookmark,
  ContentReport,
} from '../academic-catalogue/models.js';
import { AnalyticsEvent } from '../analytics/models.js';

function createAuditLogEntry({
  actorId,
  action,
  targetType,
  targetId,
  details,
  ipAddress,
}) {
  const log = new AuditLog({
    actorId,
    action,
    targetType,
    targetId,
    details,
    ipAddress,
  });
  return log.save().then((saved) => saved.toSafeObject());
}

function sanitizeUserObject(user) {
  if (!user) return null;
  const copy = { ...user };
  delete copy.passwordHash;
  delete copy.emailVerificationToken;
  delete copy.passwordResetToken;
  return copy;
}

export async function recordStudent360Access({
  actorId,
  targetStudentId,
  reason,
  ipAddress,
}) {
  // Verify target student exists
  const targetStudent = await User.findById(targetStudentId).lean();
  if (!targetStudent) {
    const err = new Error('Target student not found');
    err.statusCode = 404;
    err.code = 'STUDENT_NOT_FOUND';
    throw err;
  }
  if (targetStudent.role !== 'student') {
    const err = new Error('Target user is not a student');
    err.statusCode = 400;
    err.code = 'NOT_STUDENT';
    throw err;
  }

  // Record the access
  const access = new Student360Access({
    actorId,
    targetStudentId,
    reason,
    ipAddress: ipAddress || null,
  });
  await access.save();

  // Audit the access attempt
  await createAuditLogEntry({
    actorId,
    action: 'student360_access',
    targetType: 'User',
    targetId: targetStudentId,
    details: { reason, targetStudentEmail: targetStudent.email },
    ipAddress,
  });
  const [profile, progressList, recentEvents, bookmarks, reports] =
    await Promise.all([
      getStudentProfileSafe(targetStudentId),
      getStudentProgress(targetStudentId),
      getRecentStudentEvents(targetStudentId),
      getStudentBookmarks(targetStudentId),
      getStudentContentReports(targetStudentId),
    ]);

  return {
    access: access.toSafeObject(),
    student: sanitizeUserObject(targetStudent),
    profile,
    progress: progressList,
    recentEvents,
    bookmarks,
    reports,
  };
}

async function getStudentProfileSafe(userId) {
  try {
    const profile = await StudentProfile.findOne({ userId }).lean();
    return profile || null;
  } catch (_err) {
    return null;
  }
}

async function getStudentProgress(userId) {
  try {
    const progress = await Progress.find({ userId })
      .sort({ updatedAt: -1 })
      .lean();
    return progress || [];
  } catch (_err) {
    return [];
  }
}

async function getRecentStudentEvents(userId, limit = 50) {
  try {
    const events = await AnalyticsEvent.find({ userId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();
    return events || [];
  } catch (_err) {
    return [];
  }
}

async function getStudentBookmarks(userId) {
  try {
    const bookmarks = await Bookmark.find({ userId })
      .sort({ createdAt: -1 })
      .lean();
    return bookmarks || [];
  } catch (_err) {
    return [];
  }
}

async function getStudentContentReports(userId) {
  try {
    const reports = await ContentReport.find({ userId })
      .sort({ createdAt: -1 })
      .lean();
    return reports || [];
  } catch (_err) {
    return [];
  }
}

export async function listStudent360AccessLogs({
  page = 1,
  limit = 20,
  actorId,
  targetStudentId,
} = {}) {
  const query = {};
  if (actorId) query.actorId = actorId;
  if (targetStudentId) query.targetStudentId = targetStudentId;

  const skip = (page - 1) * limit;
  const [logs, total] = await Promise.all([
    Student360Access.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Student360Access.countDocuments(query),
  ]);

  return {
    logs,
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
  };
}

import {
  Topic,
  TheoryContent,
  PYQ,
  PYQTopicMapping,
  ContentReport,
} from '../academic-catalogue/models.js';
import { AnalyticsEvent } from '../analytics/models.js';
import { User, AdminAssignment, AuditLog } from '../auth/models.js';

function requireSuperAdminOrScope(user, subjectId) {
  if (user.role === 'super_admin') return;
  if (user.role === 'operator') {
    if (!subjectId) {
      const err = new Error('subjectId is required for operator-scoped gap reports');
      err.statusCode = 400;
      err.code = 'SUBJECT_ID_REQUIRED';
      throw err;
    }
    return;
  }
  const err = new Error('Insufficient permissions for content gap reports');
  err.statusCode = 403;
  err.code = 'INSUFFICIENT_PERMISSIONS';
  throw err;
}

async function assertOperatorScope(operatorId, subjectId) {
  const assignment = await AdminAssignment.findOne({
    operatorId,
    subjectId,
    status: 'active',
  }).lean();
  if (!assignment) {
    const err = new Error('Operator is not assigned to this subject');
    err.statusCode = 403;
    err.code = 'SUBJECT_NOT_ASSIGNED';
    throw err;
  }
}

export async function getMissingTheoryTopics({
  subjectId,
  subjectOfferingId,
  page = 1,
  limit = 20,
  actor,
} = {}) {
  if (actor) requireSuperAdminOrScope(actor, subjectId);
  if (actor && actor.role === 'operator') {
    await assertOperatorScope(actor.id, subjectId);
  }

  const topicQuery = { status: 'published' };
  if (subjectId) topicQuery.subjectId = subjectId;
  if (subjectOfferingId) topicQuery.subjectOfferingId = subjectOfferingId;

  const allTopics = await Topic.find(topicQuery)
    .sort({ createdAt: -1 })
    .lean();

  const topicIds = allTopics.map((t) => t._id);
  const publishedTheory = await TheoryContent.distinct('topicId', {
    topicId: { $in: topicIds },
    status: 'published',
  });

  const publishedTopicIds = new Set(publishedTheory.map(String));

  const missing = allTopics
    .filter((t) => !publishedTopicIds.has(String(t._id)))
    .map((t) => ({
      topicId: t._id,
      topicTitle: t.title,
      chapterId: t.chapterId,
      unitId: t.unitId,
      subjectId: t.subjectId,
      subjectOfferingId: t.subjectOfferingId,
      reason: 'missing_published_theory',
    }));

  const skip = (page - 1) * limit;
  const items = missing.slice(skip, skip + limit);

  return {
    items,
    total: missing.length,
    page,
    limit,
    pages: Math.ceil(missing.length / limit),
  };
}

export async function getTopicsWithoutPyqs({
  subjectId,
  subjectOfferingId,
  page = 1,
  limit = 20,
  actor,
} = {}) {
  if (actor) requireSuperAdminOrScope(actor, subjectId);
  if (actor && actor.role === 'operator') {
    await assertOperatorScope(actor.id, subjectId);
  }

  const topicQuery = { status: 'published' };
  if (subjectId) topicQuery.subjectId = subjectId;
  if (subjectOfferingId) topicQuery.subjectOfferingId = subjectOfferingId;

  const allTopics = await Topic.find(topicQuery)
    .sort({ createdAt: -1 })
    .lean();

  const topicIds = allTopics.map((t) => t._id);
  const mappedTopics = await PYQTopicMapping.distinct('topicId', {
    topicId: { $in: topicIds },
    status: 'verified',
  });

  const mappedTopicIds = new Set(mappedTopics.map(String));

  const missing = allTopics
    .filter((t) => !mappedTopicIds.has(String(t._id)))
    .map((t) => ({
      topicId: t._id,
      topicTitle: t.title,
      chapterId: t.chapterId,
      unitId: t.unitId,
      subjectId: t.subjectId,
      subjectOfferingId: t.subjectOfferingId,
      reason: 'missing_verified_pyq',
    }));

  const skip = (page - 1) * limit;
  const items = missing.slice(skip, skip + limit);

  return {
    items,
    total: missing.length,
    page,
    limit,
    pages: Math.ceil(missing.length / limit),
  };
}

export async function getUnverifiedPyqs({
  subjectId,
  page = 1,
  limit = 20,
  actor,
} = {}) {
  if (actor) requireSuperAdminOrScope(actor, subjectId);
  if (actor && actor.role === 'operator') {
    await assertOperatorScope(actor.id, subjectId);
  }

  const query = { verificationState: { $ne: 'verified' }, status: 'published' };
  if (subjectId) query.subjectId = subjectId;

  const skip = (page - 1) * limit;
  const [pyqs, total] = await Promise.all([
    PYQ.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PYQ.countDocuments(query),
  ]);

  const items = pyqs.map((p) => ({
    pyqId: p._id,
    questionText: p.questionText,
    year: p.year,
    session: p.session,
    sourceLocator: p.sourceLocator,
    verificationState: p.verificationState,
    status: p.status,
    topicMappings: p.topicMappings,
    reason: 'pyq_not_verified',
  }));

  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function getBrokenMappings({
  subjectId,
  status,
  page = 1,
  limit = 20,
  actor,
} = {}) {
  if (actor) requireSuperAdminOrScope(actor, subjectId);
  if (actor && actor.role === 'operator') {
    await assertOperatorScope(actor.id, subjectId);
  }

  const query = {};
  if (status) query.status = status;
  else query.status = { $in: ['pending', 'archived'] };

  const skip = (page - 1) * limit;
  const [mappings, total] = await Promise.all([
    PYQTopicMapping.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PYQTopicMapping.countDocuments(query),
  ]);

  const pyqIds = [...new Set(mappings.map((m) => m.pyqId))];
  const pyqs = await PYQ.find({ _id: { $in: pyqIds } }).lean();
  const pyqById = new Map(pyqs.map((p) => [String(p._id), p]));

  const items = mappings.map((m) => {
    const pyq = pyqById.get(String(m.pyqId));
    let brokenReason = `mapping_status_${m.status}`;
    if (!pyq) brokenReason = 'pyq_record_missing';
    else if (pyq.status !== 'published') brokenReason = 'pyq_not_published';

    return {
      mappingId: m._id,
      pyqId: m.pyqId,
      topicId: m.topicId,
      mappingStatus: m.status,
      pyqVerificationState: pyq ? pyq.verificationState : undefined,
      pyqStatus: pyq ? pyq.status : undefined,
      reason: brokenReason,
    };
  });

  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function getNoResultSearches({
  from,
  to,
  limit = 50,
  actor,
} = {}) {
  if (actor) requireSuperAdminOrScope(actor);
  const match = { event: 'search_no_results' };
  if (from || to) {
    match.timestamp = {};
    if (from) match.timestamp.$gte = new Date(from);
    if (to) match.timestamp.$lte = new Date(to);
  }

  const events = await AnalyticsEvent.find(match)
    .sort({ timestamp: -1 })
    .limit(limit)
    .lean();

  const items = events.map((e) => ({
    eventId: e._id,
    query: e.properties && e.properties.query ? e.properties.query : undefined,
    distinctId: e.distinctId,
    sessionId: e.sessionId,
    timestamp: e.timestamp,
    reason: 'search_returned_no_results',
  }));

  return { items, total: items.length, limit };
}

export async function getContentFeedback({
  status,
  page = 1,
  limit = 20,
  actor,
} = {}) {
  if (actor) requireSuperAdminOrScope(actor);
  const query = {};
  if (status) query.status = status;

  const skip = (page - 1) * limit;
  const [reports, total] = await Promise.all([
    ContentReport.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ContentReport.countDocuments(query),
  ]);

  const items = reports.map((r) => ({
    reportId: r._id,
    userId: r.userId,
    entityType: r.entityType,
    entityId: r.entityId,
    reason: r.reason,
    description: r.description,
    status: r.status,
    reviewedBy: r.reviewedBy,
    reviewedAt: r.reviewedAt,
    createdAt: r.createdAt,
  }));

  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function getOperatorQuality({
  operatorId,
  actor,
} = {}) {
  if (actor && actor.role !== 'super_admin') {
    const err = new Error('Operator quality analytics requires super_admin');
    err.statusCode = 403;
    err.code = 'INSUFFICIENT_PERMISSIONS';
    throw err;
  }

  const query = {};
  if (operatorId) query.operatorId = operatorId;

  const [assignments, auditLogs, operators] = await Promise.all([
    AdminAssignment.find(query).sort({ createdAt: -1 }).lean(),
    AuditLog.find(operatorId ? { actorId: operatorId } : {})
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean(),
    User.find({ role: 'operator' }).lean(),
  ]);

  const operatorById = new Map(operators.map((u) => [String(u._id), u]));

  const qualityItems = assignments.map((a) => {
    const op = operatorById.get(String(a.operatorId));
    const opLogs = auditLogs.filter((l) => String(l.actorId) === String(a.operatorId));
    return {
      operatorId: a.operatorId,
      operatorEmail: op ? op.email : undefined,
      operatorStatus: op ? op.status : undefined,
      subjectId: a.subjectId,
      assignmentStatus: a.status,
      grantedBy: a.grantedBy,
      grantedAt: a.createdAt,
      auditActionCount: opLogs.length,
      lastAuditAction: opLogs.length > 0 ? opLogs[0].createdAt : undefined,
    };
  });

  return { items: qualityItems, total: qualityItems.length };
}

export async function getGapSummary({
  subjectId,
  subjectOfferingId,
  actor,
} = {}) {
  if (actor) requireSuperAdminOrScope(actor, subjectId);
  if (actor && actor.role === 'operator') {
    await assertOperatorScope(actor.id, subjectId);
  }

  const includeGlobal = !actor || actor.role === 'super_admin';
  const [missingTheory, missingPyq, unverifiedPyq, brokenMapping, noResultSearch, contentFeedback] =
    await Promise.all([
      getMissingTheoryTopics({ subjectId, subjectOfferingId, page: 1, limit: 5, actor }),
      getTopicsWithoutPyqs({ subjectId, subjectOfferingId, page: 1, limit: 5, actor }),
      getUnverifiedPyqs({ subjectId, page: 1, limit: 5, actor }),
      getBrokenMappings({ subjectId, page: 1, limit: 5, actor }),
      includeGlobal
        ? getNoResultSearches({ limit: 5, actor })
        : Promise.resolve({ items: [], total: 0, limit: 5 }),
      includeGlobal
        ? getContentFeedback({ page: 1, limit: 5, actor })
        : Promise.resolve({ items: [], total: 0, page: 1, limit: 5, pages: 0 }),
    ]);

  return {
    subjectId,
    subjectOfferingId,
    categories: {
      missing_theory: { count: missingTheory.total, items: missingTheory.items },
      missing_pyq: { count: missingPyq.total, items: missingPyq.items },
      unverified_pyq: { count: unverifiedPyq.total, items: unverifiedPyq.items },
      broken_mapping: { count: brokenMapping.total, items: brokenMapping.items },
      no_result_search: { count: noResultSearch.total, items: noResultSearch.items },
      content_feedback: { count: contentFeedback.total, items: contentFeedback.items },
    },
    totalGaps:
      missingTheory.total +
      missingPyq.total +
      unverifiedPyq.total +
      brokenMapping.total +
      noResultSearch.total +
      contentFeedback.total,
  };
}

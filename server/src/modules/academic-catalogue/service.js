import {
  Institution,
  College,
  Programme,
  Discipline,
  AcademicBatch,
  CurriculumVersion,
  Subject,
  SubjectOffering,
  Unit,
  Chapter,
  Topic,
  TheoryContent,
  PYQ,
  PYQTopicMapping,
  FileUpload,
  Progress,
  Bookmark,
  ContentReport,
} from './models.js';

import {
  generateStorageKey,
  deleteFile,
  generateSignedUrl,
  getMaxFileSize,
  isAllowedMimeType,
} from '../../shared/storage/storage.js';

import { cache, makeCacheKey, invalidateCachePatterns } from '../../shared/cache/index.js';

const CACHE_TTL_MS = 5 * 60 * 1000;
const CATALOGUE_CACHE_NS = 'catalogue';

const MODEL_BY_NAME = {
  Institution,
  College,
  Programme,
  Discipline,
  AcademicBatch,
  CurriculumVersion,
  Subject,
  SubjectOffering,
  Unit,
  Chapter,
  Topic,
};

const REF_FIELDS_BY_MODEL = {
  College: ['institutionId'],
  Programme: ['institutionId'],
  Discipline: ['institutionId'],
  AcademicBatch: ['institutionId'],
  CurriculumVersion: ['institutionId'],
  Subject: ['institutionId'],
  SubjectOffering: [
    'subjectId',
    'institutionId',
    'programmeId',
    'disciplineId',
    'curriculumVersionId',
  ],
  Unit: ['subjectId', 'subjectOfferingId'],
  Chapter: ['subjectId', 'unitId'],
  Topic: ['subjectId', 'chapterId', 'unitId'],
};

async function findById(model, id) {
  return model.findById(id).lean();
}

async function validateHierarchy(modelName, data) {
  const parentChain = {
    Unit: [{ field: 'subjectOfferingId', model: SubjectOffering, checkInstitution: true }],
    Chapter: [{ field: 'unitId', model: Unit, checkSubject: true }],
    Topic: [
      { field: 'chapterId', model: Chapter, checkSubject: true },
    ],
  };

  const chain = parentChain[modelName];
  if (!chain) return;

  for (const { field, model, checkInstitution, checkSubject } of chain) {
    const value = data[field];
    if (!value) continue;

    const parent = await findById(model, value);
    if (!parent) {
      const err = new Error(`Referenced ${field} does not exist`);
      err.statusCode = 400;
      err.field = field;
      throw err;
    }

    if (checkSubject && data.subjectId && String(parent.subjectId) !== String(data.subjectId)) {
      const err = new Error(`Referenced ${field} does not belong to subject ${data.subjectId}`);
      err.statusCode = 400;
      err.field = field;
      throw err;
    }

    if (checkInstitution && data.institutionId && String(parent.institutionId) !== String(data.institutionId)) {
      const err = new Error(`Referenced ${field} does not belong to institution ${data.institutionId}`);
      err.statusCode = 400;
      err.field = field;
      throw err;
    }
  }

  // Topic: validate unitId matches chapter's unitId if both present
  if (modelName === 'Topic' && data.unitId && data.chapterId) {
    const chapter = await findById(Chapter, data.chapterId);
    if (chapter && String(chapter.unitId) !== String(data.unitId)) {
      const err = new Error('Topic unitId does not match chapter unitId');
      err.statusCode = 400;
      err.field = 'unitId';
      throw err;
    }
  }

  // Topic: validate prerequisite topics exist and belong to same chapter
  if (modelName === 'Topic' && data.prerequisiteTopicIds && data.prerequisiteTopicIds.length > 0) {
    for (const prereqId of data.prerequisiteTopicIds) {
      const prereq = await findById(Topic, prereqId);
      if (!prereq) {
        const err = new Error(`Prerequisite topic ${prereqId} does not exist`);
        err.statusCode = 400;
        err.field = 'prerequisiteTopicIds';
        throw err;
      }
      if (data.chapterId && String(prereq.chapterId) !== String(data.chapterId)) {
        const err = new Error(`Prerequisite topic ${prereqId} does not belong to the same chapter`);
        err.statusCode = 400;
        err.field = 'prerequisiteTopicIds';
        throw err;
      }
      if (String(prereq._id) === String(data._id || data.id || '')) {
        const err = new Error('Topic cannot be its own prerequisite');
        err.statusCode = 400;
        err.field = 'prerequisiteTopicIds';
        throw err;
      }
    }
  }
}

async function validateReferences(modelName, data, actorId) {
  const refFields = REF_FIELDS_BY_MODEL[modelName] || [];
  const institutionId = data.institutionId;

  for (const field of refFields) {
    const value = data[field];
    if (!value) continue;

    const refName = field.replace(/Id$/, '');
    const refModelKey = refName.charAt(0).toUpperCase() + refName.slice(1);
    const refModel = MODEL_BY_NAME[refModelKey];
    if (!refModel) continue;

    const doc = await findById(refModel, value);
    if (!doc) {
      const err = new Error(`Referenced ${field} does not exist`);
      err.statusCode = 400;
      err.field = field;
      throw err;
    }

    if (institutionId && doc.institutionId && String(doc.institutionId) !== String(institutionId)) {
      const err = new Error(`Referenced ${field} does not belong to institution ${institutionId}`);
      err.statusCode = 400;
      err.field = field;
      throw err;
    }
  }

  // SubjectOffering: collegeIds and academicBatchIds must belong to the institution
  if (modelName === 'SubjectOffering') {
    for (const field of ['collegeIds', 'academicBatchIds']) {
      const ids = data[field] || [];
      for (const id of ids) {
        const refModel = field === 'collegeIds' ? College : AcademicBatch;
        const doc = await findById(refModel, id);
        if (!doc) {
          const err = new Error(`Referenced ${field} item ${id} does not exist`);
          err.statusCode = 400;
          err.field = field;
          throw err;
        }
        if (institutionId && String(doc.institutionId) !== String(institutionId)) {
          const err = new Error(`Referenced ${field} item ${id} does not belong to institution ${institutionId}`);
          err.statusCode = 400;
          err.field = field;
          throw err;
        }
      }
    }
  }

  await validateHierarchy(modelName, data);
}

async function checkDuplicate(modelName, data, excludeId) {
  if (modelName === 'SubjectOffering') {
    const existing = await SubjectOffering.findOne({
      subjectId: data.subjectId,
      curriculumVersionId: data.curriculumVersionId,
      semesterNumber: data.semesterNumber,
      _id: { $ne: excludeId },
    });
    if (existing) {
      const err = new Error(
        'A subject offering with this subject, curriculum version and semester already exists'
      );
      err.statusCode = 409;
      err.code = 'DUPLICATE_RECORD';
      throw err;
    }
  }

  // Unit: unitNumber must be unique within subjectOffering
  if (modelName === 'Unit') {
    const existing = await Unit.findOne({
      subjectOfferingId: data.subjectOfferingId,
      unitNumber: data.unitNumber,
      _id: { $ne: excludeId },
    });
    if (existing) {
      const err = new Error(`Unit number ${data.unitNumber} already exists in this subject offering`);
      err.statusCode = 409;
      err.code = 'DUPLICATE_RECORD';
      throw err;
    }
  }

  // Chapter: slug must be unique within unit
  if (modelName === 'Chapter') {
    const existing = await Chapter.findOne({
      unitId: data.unitId,
      slug: data.slug,
      _id: { $ne: excludeId },
    });
    if (existing) {
      const err = new Error(`Chapter slug "${data.slug}" already exists in this unit`);
      err.statusCode = 409;
      err.code = 'DUPLICATE_RECORD';
      throw err;
    }
  }

  // Topic: slug must be unique within chapter
  if (modelName === 'Topic') {
    const existing = await Topic.findOne({
      chapterId: data.chapterId,
      slug: data.slug,
      _id: { $ne: excludeId },
    });
    if (existing) {
      const err = new Error(`Topic slug "${data.slug}" already exists in this chapter`);
      err.statusCode = 409;
      err.code = 'DUPLICATE_RECORD';
      throw err;
    }
  }
}

export async function createEntity(modelName, input, actorId) {
  const Model = MODEL_BY_NAME[modelName];
  if (!Model) {
    const err = new Error(`Unknown model: ${modelName}`);
    err.statusCode = 400;
    throw err;
  }

  await validateReferences(modelName, input, actorId);
  await checkDuplicate(modelName, input);

  const doc = new Model({
    ...input,
    createdBy: actorId,
    updatedBy: actorId,
  });
  await doc.save();
  invalidateCachePatterns([`${CATALOGUE_CACHE_NS}:list`]);
  return doc.toObject();
}

export async function getEntity(modelName, id) {
  const Model = MODEL_BY_NAME[modelName];
  if (!Model) {
    const err = new Error(`Unknown model: ${modelName}`);
    err.statusCode = 400;
    throw err;
  }
  const doc = await Model.findById(id).lean();
  if (!doc) {
    const err = new Error(`${modelName} not found`);
    err.statusCode = 404;
    throw err;
  }
  return doc;
}

export async function listEntities(modelName, { page = 1, limit = 20, ...filters }) {
  const Model = MODEL_BY_NAME[modelName];
  if (!Model) {
    const err = new Error(`Unknown model: ${modelName}`);
    err.statusCode = 400;
    throw err;
  }
  const query = { ...filters };
  const cacheKey = makeCacheKey('list', modelName, query, page, limit);
  const cached = cache.get(CATALOGUE_CACHE_NS, cacheKey);
  if (cached) {
    return cached;
  }
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Model.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Model.countDocuments(query),
  ]);
  const result = { items, total, page, limit, pages: Math.ceil(total / limit) };
  cache.set(CATALOGUE_CACHE_NS, cacheKey, result);
  return result;
}

export async function updateEntity(modelName, id, input, actorId) {
  const Model = MODEL_BY_NAME[modelName];
  if (!Model) {
    const err = new Error(`Unknown model: ${modelName}`);
    err.statusCode = 400;
    throw err;
  }

  const existing = await Model.findById(id).lean();
  if (!existing) {
    const err = new Error(`${modelName} not found`);
    err.statusCode = 404;
    throw err;
  }

  // Optimistic concurrency: if version is provided, it must match
  if (input.__v !== undefined && String(input.__v) !== String(existing.__v)) {
    const err = new Error('Document has been modified by another user');
    err.statusCode = 409;
    err.code = 'CONFLICT';
    throw err;
  }

  await validateReferences(modelName, { ...existing, ...input }, actorId);
  await checkDuplicate(modelName, { ...existing, ...input }, id);

  const doc = await Model.findByIdAndUpdate(
    id,
    { ...input, updatedBy: actorId, updatedAt: new Date() },
    { new: true, runValidators: true }
  ).lean();
  if (!doc) {
    const err = new Error(`${modelName} not found`);
    err.statusCode = 404;
    throw err;
  }
  invalidateCachePatterns([`${CATALOGUE_CACHE_NS}:list`, `${CATALOGUE_CACHE_NS}:get:${modelName}:${id}`]);
  return doc;
}

export async function reorderEntities(modelName, parentField, parentId, ordering, actorId) {
  const Model = MODEL_BY_NAME[modelName];
  if (!Model) {
    const err = new Error(`Unknown model: ${modelName}`);
    err.statusCode = 400;
    throw err;
  }

  if (!Array.isArray(ordering) || ordering.length === 0) {
    const err = new Error('ordering must be a non-empty array of entity IDs');
    err.statusCode = 400;
    throw err;
  }

  // Verify all entities exist and belong to the parent
  const entities = await Model.find({ _id: { $in: ordering }, [parentField]: parentId }).lean();
  if (entities.length !== ordering.length) {
    const err = new Error('Some entities do not exist or do not belong to the specified parent');
    err.statusCode = 400;
    throw err;
  }

  // Update displayOrder for each entity based on position in ordering array
  const updateOps = ordering.map((id, index) =>
    Model.updateOne(
      { _id: id },
      { displayOrder: index, updatedBy: actorId, updatedAt: new Date() }
    )
  );
  await Promise.all(updateOps);

  const reordered = await Model.find({ [parentField]: parentId })
    .sort({ displayOrder: 1 })
    .lean();
  return reordered;
}

export async function getUnitTree(subjectOfferingId) {
  const units = await Unit.find({ subjectOfferingId }).sort({ displayOrder: 1 }).lean();
  const result = [];

  for (const unit of units) {
    const chapters = await Chapter.find({ unitId: unit._id }).sort({ displayOrder: 1 }).lean();
    const unitTree = {
      ...unit,
      chapters: [],
    };

    for (const chapter of chapters) {
      const topics = await Topic.find({ chapterId: chapter._id }).sort({ displayOrder: 1 }).lean();
      unitTree.chapters.push({
        ...chapter,
        topics,
      });
    }

    result.push(unitTree);
  }

  return result;
}

// Students may only read content that is publicly available (published). Drafts,
// in-review and archived entries are never returned to a student, and unreadable
// paths resolve to a neutral 404 so they do not leak the existence of drafts.
const STUDENT_READABLE_STATUS = 'published';

export async function getPublishedStudentCatalog(subjectOfferingId) {
  const units = await Unit.find({
    subjectOfferingId,
    status: STUDENT_READABLE_STATUS,
  })
    .sort({ displayOrder: 1 })
    .lean();

  const result = [];

  for (const unit of units) {
    const chapters = await Chapter.find({
      unitId: unit._id,
      status: STUDENT_READABLE_STATUS,
    })
      .sort({ displayOrder: 1 })
      .lean();

    const unitTree = { ...unit, chapters: [] };

    for (const chapter of chapters) {
      const topics = await Topic.find({
        chapterId: chapter._id,
        status: STUDENT_READABLE_STATUS,
      })
        .sort({ displayOrder: 1 })
        .lean();

      unitTree.chapters.push({ ...chapter, topics });
    }

    result.push(unitTree);
  }

  return result;
}

export async function resolveCataloguePath(
  subjectOfferingId,
  { unitSlug, chapterSlug, topicSlug } = {}
) {
  const offering = await SubjectOffering.findById(subjectOfferingId).lean();
  if (!offering) {
    const err = new Error('Subject offering not found');
    err.statusCode = 404;
    throw err;
  }

  const chain = { offering, unit: null, chapter: null, topic: null };

  if (unitSlug) {
    const unit = await Unit.findOne({
      subjectOfferingId,
      slug: unitSlug,
      status: STUDENT_READABLE_STATUS,
    }).lean();
    if (!unit) {
      const err = new Error('Unit not available');
      err.statusCode = 404;
      throw err;
    }
    chain.unit = unit;

    if (chapterSlug) {
      const chapter = await Chapter.findOne({
        unitId: unit._id,
        slug: chapterSlug,
        status: STUDENT_READABLE_STATUS,
      }).lean();
      if (!chapter) {
        const err = new Error('Chapter not available');
        err.statusCode = 404;
        throw err;
      }
      chain.chapter = chapter;

      if (topicSlug) {
        const topic = await Topic.findOne({
          chapterId: chapter._id,
          slug: topicSlug,
          status: STUDENT_READABLE_STATUS,
        }).lean();
        if (!topic) {
          const err = new Error('Topic not available');
          err.statusCode = 404;
          throw err;
        }
        chain.topic = topic;
      }
    }
  }

  return chain;
}

export async function checkSubjectScope(subjectId, actorId) {
  const { checkScope } = await import('../auth/service.js');
  return checkScope(actorId, subjectId);
}

export async function getApplicableSubjectOfferings(userId) {
  const { StudentProfile } = await import('../auth/models.js');
  const profile = await StudentProfile.findOne({ userId }).lean();
  if (!profile) {
    return { items: [], total: 0 };
  }

  const offerings = await SubjectOffering.find({
    applicabilityStatus: 'verified',
    semesterNumber: profile.semesterNumber,
    curriculumVersionId: profile.curriculumVersionId,
    academicBatchIds: { $in: [profile.academicBatchId] },
    collegeIds: { $in: [profile.collegeId] },
  }).sort({ createdAt: -1 }).lean();

  return { items: offerings, total: offerings.length };
}

const PROGRESS_STATUSES = ['not_started', 'in_progress', 'completed'];

async function assertStudentCanAccessOffering(userId, subjectOfferingId) {
  const applicable = await getApplicableSubjectOfferings(userId);
  const allowed = applicable.items.some(
    (o) => String(o._id) === String(subjectOfferingId)
  );
  if (!allowed) {
    const err = new Error('Subject offering not available');
    err.statusCode = 404;
    throw err;
  }
}

function toObjectId(value) {
  if (!value) return null;
  return String(value);
}

export async function getProgress(userId, subjectOfferingId) {
  await assertStudentCanAccessOffering(userId, subjectOfferingId);
  const progress = await Progress.findOne({ userId, subjectOfferingId }).lean();
  return progress || { userId, subjectOfferingId, lastLocation: {}, topics: [] };
}

// Persist (create or update) the current user's progress for an offering.
// The userId is always taken from the authenticated session, never from the
// request body, so a student cannot write another user's progress.
export async function upsertProgress(userId, subjectOfferingId, data, actorRole) {
  if (actorRole !== 'student') {
    const err = new Error('Only students can record progress');
    err.statusCode = 403;
    throw err;
  }

  await assertStudentCanAccessOffering(userId, subjectOfferingId);

  const offered = await SubjectOffering.findById(subjectOfferingId).lean();
  if (!offered) {
    const err = new Error('Subject offering not found');
    err.statusCode = 404;
    throw err;
  }

  const incomingTopics = Array.isArray(data?.topics) ? data.topics : [];
  const validatedTopics = [];
  const seen = new Set();

  for (const entry of incomingTopics) {
    const topicId = toObjectId(entry?.topicId);
    if (!topicId || !/^[0-9a-fA-F]{24}$/.test(topicId)) {
      const err = new Error('Each topic entry requires a valid topicId');
      err.statusCode = 400;
      throw err;
    }
    if (seen.has(topicId)) continue;
    seen.add(topicId);

    const status = entry?.status || 'not_started';
    if (!PROGRESS_STATUSES.includes(status)) {
      const err = new Error('Invalid progress status');
      err.statusCode = 400;
      throw err;
    }

    // The topic must exist, belong to this offering, and be publicly readable.
    const topic = await Topic.findOne({
      _id: topicId,
      subjectOfferingId,
      status: STUDENT_READABLE_STATUS,
    }).lean();
    if (!topic) {
      const err = new Error('Topic not available in this offering');
      err.statusCode = 404;
      throw err;
    }

    validatedTopics.push({
      topicId,
      status,
      completedAt: status === 'completed' ? new Date() : null,
    });
  }

  // Merge with existing topics, keyed by topicId, preserving unrelated entries.
  const existing = await Progress.findOne({ userId, subjectOfferingId }).lean();
  const merged = new Map();
  if (existing?.topics) {
    for (const t of existing.topics) merged.set(String(t.topicId), t);
  }
  for (const t of validatedTopics) merged.set(String(t.topicId), t);
  const topics = Array.from(merged.values()).map((t) => ({
    topicId: t.topicId,
    status: t.status,
    completedAt: t.completedAt || null,
  }));

  // Determine last location: prefer the supplied location, else the most
  // recently touched topic from the payload, else keep the existing one.
  let lastLocation = existing?.lastLocation || {};
  const supplied = data?.lastLocation;
  if (supplied && supplied.topicId) {
    const topic = await Topic.findById(supplied.topicId)
      .select('slug unitId chapterId subjectOfferingId status')
      .lean();
    if (!topic || topic.status !== STUDENT_READABLE_STATUS) {
      const err = new Error('Last-location topic is not available');
      err.statusCode = 404;
      throw err;
    }
    lastLocation = {
      unitId: topic.unitId || supplied.unitId || null,
      chapterId: topic.chapterId || supplied.chapterId || null,
      topicId: topic._id,
      unitSlug: supplied.unitSlug || null,
      chapterSlug: supplied.chapterSlug || null,
      topicSlug: topic.slug,
    };
  } else if (supplied) {
    lastLocation = { ...lastLocation, ...supplied };
  }

  const saved = await Progress.findOneAndUpdate(
    { userId, subjectOfferingId },
    {
      $set: {
        userId,
        subjectOfferingId,
        lastLocation,
        topics,
        updatedAt: new Date(),
      },
    },
    { upsert: true, new: true, lean: true }
  );
  return saved;
}

// Resolve the student's most recent location across offerings into a safe
// resume target. If the stored topic is no longer published/accessible, fall
// back to the most recent completed/in-progress topic that is still available,
// or report an explicit unavailable state without leaking drafts.
export async function getResume(userId) {
  const progressions = await Progress.find({ userId })
    .sort({ updatedAt: -1 })
    .lean();

  if (!progressions.length) {
    return { hasResume: false, lastOfferingId: null, resume: null };
  }

  const applicable = await getApplicableSubjectOfferings(userId);
  const applicableIds = new Set(applicable.items.map((o) => String(o._id)));

  for (const p of progressions) {
    if (!applicableIds.has(String(p.subjectOfferingId))) continue;
    const loc = p.lastLocation || {};
    if (loc.topicId) {
      const topic = await Topic.findById(loc.topicId)
        .select('slug title unitId chapterId subjectOfferingId status')
        .lean();
      if (topic && topic.status === STUDENT_READABLE_STATUS) {
        const chapter = loc.chapterId
          ? await Chapter.findById(loc.chapterId).select('slug').lean()
          : null;
        const unit = loc.unitId
          ? await Unit.findById(loc.unitId).select('slug').lean()
          : null;
        return {
          hasResume: true,
          lastOfferingId: String(p.subjectOfferingId),
          resume: {
            subjectOfferingId: String(p.subjectOfferingId),
            unitId: topic.unitId || loc.unitId || null,
            chapterId: topic.chapterId || loc.chapterId || null,
            topicId: String(topic._id),
            topicSlug: topic.slug,
            topicTitle: topic.title,
            chapterSlug: chapter?.slug || loc.chapterSlug || null,
            unitSlug: unit?.slug || loc.unitSlug || null,
          },
        };
      }
    }
    // Fall back to the most recent available topic in this offering's progress.
    const available = (p.topics || [])
      .filter((t) => t.status === 'completed' || t.status === 'in_progress')
      .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0))[0];
    if (available) {
      const topic = await Topic.findById(available.topicId)
        .select('slug title unitId chapterId status')
        .lean();
      if (topic && topic.status === STUDENT_READABLE_STATUS) {
        const chapter = topic.chapterId
          ? await Chapter.findById(topic.chapterId).select('slug').lean()
          : null;
        const unit = topic.unitId
          ? await Unit.findById(topic.unitId).select('slug').lean()
          : null;
        return {
          hasResume: true,
          lastOfferingId: String(p.subjectOfferingId),
          resume: {
            subjectOfferingId: String(p.subjectOfferingId),
            unitId: topic.unitId || null,
            chapterId: topic.chapterId || null,
            topicId: String(topic._id),
            topicSlug: topic.slug,
            topicTitle: topic.title,
            chapterSlug: chapter?.slug || null,
            unitSlug: unit?.slug || null,
          },
        };
      }
    }
    // Nothing available in this offering; continue to the next progression.
  }

  return { hasResume: false, lastOfferingId: null, resume: null };
}

/* ========== TheoryContent service ========== */

// Valid state transitions per REVIEW_PUBLISHING_VERSIONING.md:
// draft → in_review → changes_requested → draft → in_review → approved → published → archived
const VALID_TRANSITIONS = {
  draft: ['in_review'],
  in_review: ['changes_requested', 'approved'],
  changes_requested: ['draft'],
  approved: ['published'],
  published: ['archived'],
  archived: [],
};

// Actions restricted to super_admin
const SUPER_ADMIN_ACTIONS = new Set([
  'request_changes',
  'approve',
  'publish',
  'archive',
]);

async function findLatestVersion(topicId) {
  return TheoryContent.findOne({ topicId }).sort({ version: -1 }).lean();
}

async function findLatestPublished(topicId) {
  return TheoryContent.findOne({ topicId, status: 'published' }).sort({ version: -1 }).lean();
}

async function findPublishedByVersion(topicId, version) {
  return TheoryContent.findOne({ topicId, version, status: 'published' }).lean();
}

async function checkSubjectScopeForTopic(topicId, actorId) {
  const topic = await Topic.findById(topicId).lean();
  if (!topic) {
    const err = new Error('Topic not found');
    err.statusCode = 404;
    throw err;
  }
  const hasScope = await checkSubjectScope(topic.subjectId, actorId);
  if (!hasScope) {
    const err = new Error('You are not assigned to this subject');
    err.statusCode = 403;
    throw err;
  }
  return topic;
}

async function transitionTheoryContent(topicId, versionId, fromStatus, toStatus, actorId, actorRole, action, comment, requireScope) {
  const versionNum = Number(versionId);
  const doc = await TheoryContent.findOne({ topicId, version: versionNum });
  if (!doc) {
    const err = new Error('Theory content version not found');
    err.statusCode = 404;
    throw err;
  }

  if (doc.status !== fromStatus) {
    const err = new Error(
      `Cannot ${action}: version is in '${doc.status}' state, expected '${fromStatus}'`
    );
    err.statusCode = 400;
    err.code = 'INVALID_TRANSITION';
    throw err;
  }

  const allowed = VALID_TRANSITIONS[fromStatus] || [];
  if (!allowed.includes(toStatus)) {
    const err = new Error(`Invalid transition from '${fromStatus}' to '${toStatus}'`);
    err.statusCode = 400;
    err.code = 'INVALID_TRANSITION';
    throw err;
  }

  // Super-admin-only role check
  if (SUPER_ADMIN_ACTIONS.has(action) && actorRole !== 'super_admin') {
    const err = new Error(`${action} requires super_admin role`);
    err.statusCode = 403;
    err.code = 'INSUFFICIENT_PERMISSIONS';
    throw err;
  }

  // Scope check for operators (super_admin bypasses)
  if (requireScope && actorRole !== 'super_admin') {
    await checkSubjectScopeForTopic(topicId, actorId);
  }

  doc.status = toStatus;
  doc.reviewedBy = actorId;
  doc.reviewedAt = new Date();
  doc.reviewComment = comment || null;
  doc.updatedBy = actorId;
  doc.__v = (doc.__v || 0) + 1;
  doc.updatedAt = new Date();
  if (toStatus === 'published') {
    doc.publishedAt = new Date();
    doc.publishedBy = actorId;
  }

  await doc.save();

  // Audit log
  const { auditLog } = await import('../auth/service.js');
  await auditLog({
    actorId,
    action: `theory_content_${action}`,
    targetType: 'TheoryContent',
    targetId: doc._id,
    details: { topicId, version: versionNum, fromStatus, toStatus, comment },
    ipAddress: undefined,
  });

  return doc.toObject();
}

export async function createTheoryContent(topicId, blocks, changeSummary, actorId) {
  const topic = await Topic.findById(topicId).lean();
  if (!topic) {
    const err = new Error('Topic not found');
    err.statusCode = 404;
    throw err;
  }

  const latest = await findLatestVersion(topicId);
  const nextVersion = latest ? latest.version + 1 : 1;

  const doc = new TheoryContent({
    topicId,
    version: nextVersion,
    parentVersionId: latest ? latest._id : null,
    blocks,
    status: 'draft',
    createdBy: actorId,
    updatedBy: actorId,
    changeSummary,
  });
  await doc.save();
  return doc.toObject();
}

export async function getTheoryContentByTopic(topicId) {
  const published = await findLatestPublished(topicId);
  const latestDraft = await TheoryContent.findOne({
    topicId,
    status: 'draft',
  }).lean();

  const result = {
    topicId,
    published: published || null,
    draft: latestDraft || null,
  };
  return result;
}

export async function getTheoryContentPreview(topicId) {
  const published = await findLatestPublished(topicId);
  return {
    topicId,
    published: published || null,
  };
}

export async function getTheoryContentVersions(topicId) {
  const versions = await TheoryContent.find({ topicId })
    .sort({ version: -1 })
    .lean();
  return versions;
}

export async function compareTheoryContentVersions(topicId, versionA, versionB) {
  const versionANum = Number(versionA);
  const versionBNum = Number(versionB);

  const [a, b] = await Promise.all([
    TheoryContent.findOne({ topicId, version: versionANum }).lean(),
    TheoryContent.findOne({ topicId, version: versionBNum }).lean(),
  ]);

  if (!a) {
    const err = new Error(`Version ${versionANum} not found`);
    err.statusCode = 404;
    throw err;
  }
  if (!b) {
    const err = new Error(`Version ${versionBNum} not found`);
    err.statusCode = 404;
    throw err;
  }

  return {
    topicId,
    versionA: a,
    versionB: b,
  };
}

export async function autosaveTheoryContent(topicId, versionId, blocks, changeSummary, actorId, expectedVersion) {
  const versionNum = Number(versionId);

  const doc = await TheoryContent.findOne({ topicId, version: versionNum, status: 'draft' });
  if (!doc) {
    const err = new Error('Draft version not found');
    err.statusCode = 404;
    throw err;
  }

  if (expectedVersion !== undefined && doc.__v !== expectedVersion) {
    const err = new Error('Document has been modified by another user');
    err.statusCode = 409;
    err.code = 'CONFLICT';
    throw err;
  }

  doc.blocks = blocks;
  doc.changeSummary = changeSummary;
  doc.updatedBy = actorId;
  doc.__v = (doc.__v || 0) + 1;
  doc.updatedAt = new Date();

  await doc.save();
  return doc.toObject();
}

export async function submitForReview(topicId, versionId, actorId, actorRole, comment) {
  return transitionTheoryContent(
    topicId,
    versionId,
    'draft',
    'in_review',
    actorId,
    actorRole,
    'submit',
    comment,
    true
  );
}

export async function requestChanges(topicId, versionId, actorId, actorRole, comment) {
  if (!comment || comment.trim().length === 0) {
    const err = new Error('Comment is required when requesting changes');
    err.statusCode = 400;
    throw err;
  }
  return transitionTheoryContent(
    topicId,
    versionId,
    'in_review',
    'changes_requested',
    actorId,
    actorRole,
    'request_changes',
    comment,
    false
  );
}

export async function approveVersion(topicId, versionId, actorId, actorRole, comment) {
  return transitionTheoryContent(
    topicId,
    versionId,
    'in_review',
    'approved',
    actorId,
    actorRole,
    'approve',
    comment,
    false
  );
}

export async function publishVersion(topicId, versionId, actorId, actorRole, comment) {
  return transitionTheoryContent(
    topicId,
    versionId,
    'approved',
    'published',
    actorId,
    actorRole,
    'publish',
    comment,
    false
  );
}

export async function archiveVersion(topicId, versionId, actorId, actorRole, comment) {
  return transitionTheoryContent(
    topicId,
    versionId,
    'published',
    'archived',
    actorId,
    actorRole,
    'archive',
    comment,
    false
  );
}

export async function publishTheoryContent(topicId, version, actorId) {
  return publishVersion(topicId, version, actorId, 'super_admin', undefined);
}

export async function getReviewQueue(actorId, actorRole, subjectId) {
  const query = {
    _modelType: 'theorycontent',
    status: { $in: ['in_review', 'changes_requested'] },
  };
  if (subjectId) query.topicId = subjectId;

  const versions = await TheoryContent.find(query)
    .sort({ version: -1 })
    .lean();

  // If operator (not super_admin), filter by scope
  if (actorRole !== 'super_admin') {
    const { checkScope } = await import('../auth/service.js');
    const filtered = [];
    for (const v of versions) {
      const topic = await Topic.findById(v.topicId).lean();
      if (topic && (await checkScope(actorId, topic.subjectId))) {
        filtered.push(v);
      }
    }
    return { items: filtered, total: filtered.length };
  }

  return { items: versions, total: versions.length };
}

export async function createDraftFromVersion(topicId, version, actorId) {
  const published = await findPublishedByVersion(topicId, version);
  if (!published) {
    const err = new Error('Published version not found');
    err.statusCode = 404;
    throw err;
  }

  const nextVersion = published.version + 1;

  const doc = new TheoryContent({
    topicId,
    version: nextVersion,
    parentVersionId: published._id,
    blocks: published.blocks,
    status: 'draft',
    createdBy: actorId,
    updatedBy: actorId,
    changeSummary: 'Draft from version ' + version,
  });
  await doc.save();
  return doc.toObject();
}

/* ========== PYQ service ========== */

async function checkSubjectScopeForPYQ(subjectId, actorId) {
  const hasScope = await checkSubjectScope(subjectId, actorId);
  if (!hasScope) {
    const err = new Error('You are not assigned to this subject');
    err.statusCode = 403;
    throw err;
  }
}

export async function createPyq(data, actorId, actorRole) {
  // Only super_admin and operators can create PYQs
  if (actorRole !== 'super_admin' && actorRole !== 'operator') {
    const err = new Error('Insufficient permissions to create PYQ');
    err.statusCode = 403;
    throw err;
  }

  // Operators must have scope on the subject
  if (actorRole === 'operator') {
    if (!data.subjectId) {
      const err = new Error('subjectId is required');
      err.statusCode = 400;
      throw err;
    }
    await checkSubjectScopeForPYQ(data.subjectId, actorId);
  }

  // Verified PYQs require year and session
  if (data.verificationState === 'verified' && (!data.year || !data.session)) {
    const err = new Error('Year and session are required when verification state is verified');
    err.statusCode = 400;
    throw err;
  }

  const doc = new PYQ({
    ...data,
    topicMappings: data.topicMappings || [],
    createdBy: actorId,
    updatedBy: actorId,
  });
  await doc.save();
  return doc.toObject();
}

export async function getPyq(id, actorId, actorRole) {
  const doc = await PYQ.findById(id).lean();
  if (!doc) {
    const err = new Error('PYQ not found');
    err.statusCode = 404;
    throw err;
  }

  // Students can only see verified + published PYQs
  if (actorRole === 'student') {
    if (doc.verificationState !== 'verified' || doc.status !== 'published') {
      const err = new Error('PYQ not found');
      err.statusCode = 404;
      throw err;
    }
  }

  return doc;
}

export async function listPyqs({ page = 1, limit = 20, status, verificationState, subjectId, actorId, actorRole } = {}) {
  const query = {};

  if (status) query.status = status;
  if (verificationState) query.verificationState = verificationState;

  // Students only see verified + published PYQs
  if (actorRole === 'student') {
    query.verificationState = 'verified';
    query.status = 'published';
  }

  // Operators see only PYQs for their assigned subjects (via topicMappings)
  if (actorRole === 'operator') {
    const { checkScope } = await import('../auth/service.js');
    // Get all topics the operator has scope on
    // We filter PYQs by checking if any of their topicMappings are in scope
    const allPyqs = await PYQ.find(query).lean();
    const filtered = [];
    for (const pyq of allPyqs) {
      for (const topicId of pyq.topicMappings || []) {
        const topic = await Topic.findById(topicId).lean();
        if (topic && (await checkScope(actorId, topic.subjectId))) {
          filtered.push(pyq);
          break;
        }
      }
    }
    const skip = (page - 1) * limit;
    const paginated = filtered.slice(skip, skip + limit);
    return {
      items: paginated,
      total: filtered.length,
      page,
      limit,
      pages: Math.ceil(filtered.length / limit),
    };
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    PYQ.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    PYQ.countDocuments(query),
  ]);
  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function updatePyq(id, data, actorId, actorRole) {
  const doc = await PYQ.findById(id);
  if (!doc) {
    const err = new Error('PYQ not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization
  if (actorRole === 'super_admin') {
    // full access
  } else if (actorRole === 'operator') {
    // Operator needs scope on the PYQ's subject (via topicMappings)
    const { checkScope } = await import('../auth/service.js');
    let hasScope = false;
    for (const topicId of doc.topicMappings || []) {
      const topic = await Topic.findById(topicId).lean();
      if (topic && (await checkScope(actorId, topic.subjectId))) {
        hasScope = true;
        break;
      }
    }
    if (!hasScope) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  } else {
    const err = new Error('Insufficient permissions to update PYQ');
    err.statusCode = 403;
    throw err;
  }

  // Optimistic concurrency
  if (data.__v !== undefined && String(data.__v) !== String(doc.__v)) {
    const err = new Error('Document has been modified by another user');
    err.statusCode = 409;
    err.code = 'CONFLICT';
    throw err;
  }

  Object.assign(doc, data, { updatedBy: actorId, updatedAt: new Date() });
  doc.__v = (doc.__v || 0) + 1;
  await doc.save();
  return doc.toObject();
}

export async function archivePyq(id, actorId, actorRole) {
  const doc = await PYQ.findById(id);
  if (!doc) {
    const err = new Error('PYQ not found');
    err.statusCode = 404;
    throw err;
  }

  if (actorRole !== 'super_admin' && actorRole !== 'operator') {
    const err = new Error('Insufficient permissions to archive PYQ');
    err.statusCode = 403;
    throw err;
  }

  if (actorRole === 'operator') {
    const { checkScope } = await import('../auth/service.js');
    let hasScope = false;
    for (const topicId of doc.topicMappings || []) {
      const topic = await Topic.findById(topicId).lean();
      if (topic && (await checkScope(actorId, topic.subjectId))) {
        hasScope = true;
        break;
      }
    }
    if (!hasScope) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  }

  doc.status = 'archived';
  doc.updatedBy = actorId;
  doc.updatedAt = new Date();
  await doc.save();
  return doc.toObject();
}

export async function mapPyqToTopic(pyqId, topicId, actorId, actorRole) {
  // Verify topic exists
  const topic = await Topic.findById(topicId).lean();
  if (!topic) {
    const err = new Error('Topic not found');
    err.statusCode = 404;
    throw err;
  }

  // Verify PYQ exists
  const pyq = await PYQ.findById(pyqId);
  if (!pyq) {
    const err = new Error('PYQ not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization
  if (actorRole === 'super_admin') {
    // full access
  } else if (actorRole === 'operator') {
    const { checkScope } = await import('../auth/service.js');
    if (!(await checkScope(actorId, topic.subjectId))) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  } else {
    const err = new Error('Insufficient permissions to map PYQ');
    err.statusCode = 403;
    throw err;
  }

  // Avoid duplicate mapping
  const mappings = pyq.topicMappings || [];
  if (mappings.includes(topicId)) {
    const err = new Error('PYQ is already mapped to this topic');
    err.statusCode = 409;
    err.code = 'DUPLICATE_MAPPING';
    throw err;
  }

  // Also check PYQTopicMapping entity for duplicates
  const existingMapping = await PYQTopicMapping.findOne({
    _modelType: 'pyqtopicmapping',
    pyqId,
    topicId,
    status: { $ne: 'archived' },
  });
  if (existingMapping) {
    const err = new Error('PYQ is already mapped to this topic');
    err.statusCode = 409;
    err.code = 'DUPLICATE_MAPPING';
    throw err;
  }

  pyq.topicMappings = [...mappings, topicId];
  pyq.updatedBy = actorId;
  pyq.updatedAt = new Date();
  await pyq.save();

  // Create PYQTopicMapping entity
  const mapping = new PYQTopicMapping({
    pyqId,
    topicId,
    status: 'pending',
    mappedBy: actorId,
    mappedAt: new Date(),
    createdBy: actorId,
    updatedBy: actorId,
  });
  await mapping.save();
  return pyq.toObject();
}

export async function unmapPyqFromTopic(pyqId, topicId, actorId, actorRole) {
  const topic = await Topic.findById(topicId).lean();
  if (!topic) {
    const err = new Error('Topic not found');
    err.statusCode = 404;
    throw err;
  }

  const pyq = await PYQ.findById(pyqId);
  if (!pyq) {
    const err = new Error('PYQ not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization
  if (actorRole === 'super_admin') {
    // full access
  } else if (actorRole === 'operator') {
    const { checkScope } = await import('../auth/service.js');
    if (!(await checkScope(actorId, topic.subjectId))) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  } else {
    const err = new Error('Insufficient permissions to unmap PYQ');
    err.statusCode = 403;
    throw err;
  }

  pyq.topicMappings = pyq.topicMappings.filter(
    (tid) => String(tid) !== String(topicId)
  );
  pyq.updatedBy = actorId;
  pyq.updatedAt = new Date();
  await pyq.save();

  // Delete PYQTopicMapping entity
  await PYQTopicMapping.findOneAndDelete({
    _modelType: 'pyqtopicmapping',
    pyqId,
    topicId,
  });

  return pyq.toObject();
}

export async function getPyqsByTopic(topicId, actorId, actorRole) {
  const topic = await Topic.findById(topicId).lean();
  if (!topic) {
    const err = new Error('Topic not found');
    err.statusCode = 404;
    throw err;
  }

  // Scope check for operators
  if (actorRole === 'operator') {
    const hasScope = await checkSubjectScope(topic.subjectId, actorId);
    if (!hasScope) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  }

  const mappings = await PYQTopicMapping.find({
    _modelType: 'pyqtopicmapping',
    topicId,
    status: { $ne: 'archived' },
  }).lean();

  const pyqIds = mappings.map((m) => String(m.pyqId));
  let pyqs = await getPublishedVerifiedPyqs(pyqIds);

  // Student curriculum applicability: filter by subject offering applicability
  if (actorRole === 'student') {
    const offeringIds = await getApplicableSubjectOfferingIds(topic.subjectId);
    if (!offeringIds.includes(String(topic.subjectOfferingId || ''))) {
      pyqs = [];
    }
  }

  return { items: pyqs, total: pyqs.length };
}

/* ========== PYQTopicMapping service ========== */

async function checkSubjectScopeForMapping(topicId, actorId) {
  const topic = await Topic.findById(topicId).lean();
  if (!topic) {
    const err = new Error('Topic not found');
    err.statusCode = 404;
    throw err;
  }
  const hasScope = await checkSubjectScope(topic.subjectId, actorId);
  if (!hasScope) {
    const err = new Error('You are not assigned to this subject');
    err.statusCode = 403;
    throw err;
  }
  return topic;
}

export async function createPyqTopicMapping(data, actorId, actorRole) {
  // Only super_admin and operators can create mappings
  if (actorRole !== 'super_admin' && actorRole !== 'operator') {
    const err = new Error('Insufficient permissions to create PYQ mapping');
    err.statusCode = 403;
    throw err;
  }

  const { pyqId, topicId, status, reviewComment } = data;

  // Verify PYQ exists
  const pyq = await PYQ.findById(pyqId);
  if (!pyq) {
    const err = new Error('PYQ not found');
    err.statusCode = 404;
    throw err;
  }

  // Verify topic exists and check operator scope
  await checkSubjectScopeForMapping(topicId, actorId);

  // Check for duplicate active pair
  const existing = await PYQTopicMapping.findOne({
    pyqId,
    topicId,
    status: { $ne: 'archived' },
  });
  if (existing) {
    const err = new Error('PYQ is already mapped to this topic');
    err.statusCode = 409;
    err.code = 'DUPLICATE_MAPPING';
    throw err;
  }

  const mapping = new PYQTopicMapping({
    pyqId,
    topicId,
    status: status || 'pending',
    mappedBy: actorId,
    mappedAt: new Date(),
    reviewComment: reviewComment || null,
    createdBy: actorId,
    updatedBy: actorId,
  });
  await mapping.save();
  return mapping.toObject();
}

export async function getPyqTopicMapping(id, actorId, actorRole) {
  const mapping = await PYQTopicMapping.findById(id).lean();
  if (!mapping) {
    const err = new Error('PYQ mapping not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization: check scope via topic
  if (actorRole === 'operator') {
    const topic = await Topic.findById(mapping.topicId).lean();
    if (!topic || !(await checkSubjectScope(actorId, topic.subjectId))) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  }

  return mapping;
}

export async function listPyqTopicMappings({
  page = 1,
  limit = 20,
  pyqId,
  topicId,
  status,
  actorId,
  actorRole,
} = {}) {
  const query = { _modelType: 'pyqtopicmapping' };

  if (pyqId) query.pyqId = pyqId;
  if (topicId) query.topicId = topicId;
  if (status) query.status = status;

  // Operators only see mappings for their assigned subjects
  if (actorRole === 'operator') {
    const { checkScope } = await import('../auth/service.js');
    const allMappings = await PYQTopicMapping.find(query).lean();
    const filtered = [];
    for (const mapping of allMappings) {
      const topic = await Topic.findById(mapping.topicId).lean();
      if (topic && (await checkScope(actorId, topic.subjectId))) {
        filtered.push(mapping);
      }
    }
    const skip = (page - 1) * limit;
    const paginated = filtered.slice(skip, skip + limit);
    return {
      items: paginated,
      total: filtered.length,
      page,
      limit,
      pages: Math.ceil(filtered.length / limit),
    };
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    PYQTopicMapping.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PYQTopicMapping.countDocuments(query),
  ]);
  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function updatePyqTopicMapping(id, data, actorId, actorRole) {
  const mapping = await PYQTopicMapping.findById(id);
  if (!mapping) {
    const err = new Error('PYQ mapping not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization
  if (actorRole === 'super_admin') {
    // full access
  } else if (actorRole === 'operator') {
    const topic = await Topic.findById(mapping.topicId).lean();
    if (!topic || !(await checkSubjectScope(actorId, topic.subjectId))) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  } else {
    const err = new Error('Insufficient permissions to update PYQ mapping');
    err.statusCode = 403;
    throw err;
  }

  // Optimistic concurrency
  if (data.__v !== undefined && String(data.__v) !== String(mapping.__v)) {
    const err = new Error('Document has been modified by another user');
    err.statusCode = 409;
    err.code = 'CONFLICT';
    throw err;
  }

  // If status is being changed to verified, record review info
  if (data.status === 'verified' && mapping.status !== 'verified') {
    data.reviewedBy = actorId;
    data.reviewedAt = new Date();
  }

  Object.assign(mapping, data, { updatedBy: actorId, updatedAt: new Date() });
  mapping.__v = (mapping.__v || 0) + 1;
  await mapping.save();
  return mapping.toObject();
}

export async function archivePyqTopicMapping(id, actorId, actorRole) {
  const mapping = await PYQTopicMapping.findById(id);
  if (!mapping) {
    const err = new Error('PYQ mapping not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization
  if (actorRole === 'super_admin') {
    // full access
  } else if (actorRole === 'operator') {
    const topic = await Topic.findById(mapping.topicId).lean();
    if (!topic || !(await checkSubjectScope(actorId, topic.subjectId))) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  } else {
    const err = new Error('Insufficient permissions to archive PYQ mapping');
    err.statusCode = 403;
    throw err;
  }

  mapping.status = 'archived';
  mapping.updatedBy = actorId;
  mapping.updatedAt = new Date();
  await mapping.save();
  return mapping.toObject();
}

export async function deletePyqTopicMapping(id, actorId, actorRole) {
  const mapping = await PYQTopicMapping.findById(id);
  if (!mapping) {
    const err = new Error('PYQ mapping not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization
  if (actorRole === 'super_admin') {
    // full access
  } else if (actorRole === 'operator') {
    const topic = await Topic.findById(mapping.topicId).lean();
    if (!topic || !(await checkSubjectScope(actorId, topic.subjectId))) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  } else {
    const err = new Error('Insufficient permissions to delete PYQ mapping');
    err.statusCode = 403;
    throw err;
  }

  await PYQTopicMapping.findByIdAndDelete(id);
  return { _id: id };
}

export async function getMappingsForPyq(pyqId, actorId, actorRole) {
  // Verify PYQ exists
  const pyq = await PYQ.findById(pyqId).lean();
  if (!pyq) {
    const err = new Error('PYQ not found');
    err.statusCode = 404;
    throw err;
  }

  const query = { _modelType: 'pyqtopicmapping', pyqId };
  if (actorRole === 'operator') {
    const { checkScope } = await import('../auth/service.js');
    const allMappings = await PYQTopicMapping.find(query).lean();
    const filtered = [];
    for (const mapping of allMappings) {
      const topic = await Topic.findById(mapping.topicId).lean();
      if (topic && (await checkScope(actorId, topic.subjectId))) {
        filtered.push(mapping);
      }
    }
    return { items: filtered, total: filtered.length };
  }

  const mappings = await PYQTopicMapping.find(query).sort({ createdAt: -1 }).lean();
  return { items: mappings, total: mappings.length };
}

export async function getMappingsForTopic(topicId, actorId, actorRole) {
  // Verify topic exists
  const topic = await Topic.findById(topicId).lean();
  if (!topic) {
    const err = new Error('Topic not found');
    err.statusCode = 404;
    throw err;
  }

  // Scope check for operators
  if (actorRole === 'operator') {
    if (!(await checkSubjectScope(actorId, topic.subjectId))) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  }

  const mappings = await PYQTopicMapping.find({ _modelType: 'pyqtopicmapping', topicId }).sort({ createdAt: -1 }).lean();
  return { items: mappings, total: mappings.length };
}

/* ========== PYQ query engine ========== */

async function getPublishedVerifiedPyqs(pyqIds) {
  if (!pyqIds || pyqIds.length === 0) return [];
  const uniqueIds = [...new Set(pyqIds.map(String))];
  return PYQ.find({
    _id: { $in: uniqueIds },
    verificationState: 'verified',
    status: 'published',
  }).lean();
}

async function getApplicableSubjectOfferingIds(subjectId) {
  const offerings = await SubjectOffering.find({
    subjectId,
    applicabilityStatus: 'verified',
  }).lean();
  return offerings.map((o) => String(o._id));
}

export async function getPyqsByChapter(chapterId, actorId, actorRole) {
  const chapter = await Chapter.findById(chapterId).lean();
  if (!chapter) {
    const err = new Error('Chapter not found');
    err.statusCode = 404;
    throw err;
  }

  // Scope check for operators
  if (actorRole === 'operator') {
    const hasScope = await checkSubjectScope(chapter.subjectId, actorId);
    if (!hasScope) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  }

  const topics = await Topic.find({ chapterId }).lean();
  const topicIds = topics.map((t) => String(t._id));

  const mappings = await PYQTopicMapping.find({
    _modelType: 'pyqtopicmapping',
    topicId: { $in: topicIds },
    status: { $ne: 'archived' },
  }).lean();

  const pyqIds = mappings.map((m) => String(m.pyqId));
  let pyqs = await getPublishedVerifiedPyqs(pyqIds);

  // Student curriculum applicability
  if (actorRole === 'student') {
    const offeringIds = await getApplicableSubjectOfferingIds(chapter.subjectId);
    const applicableTopicIds = new Set(
      topics
        .filter((t) => offeringIds.includes(String(t.subjectOfferingId || '')))
        .map((t) => String(t._id))
    );
    const applicablePyqIds = new Set(
      mappings
        .filter((m) => applicableTopicIds.has(String(m.topicId)))
        .map((m) => String(m.pyqId))
    );
    pyqs = pyqs.filter((p) => applicablePyqIds.has(String(p._id)));
  }

  return { items: pyqs, total: pyqs.length };
}

export async function getPyqsByUnit(unitId, actorId, actorRole) {
  const unit = await Unit.findById(unitId).lean();
  if (!unit) {
    const err = new Error('Unit not found');
    err.statusCode = 404;
    throw err;
  }

  // Scope check for operators
  if (actorRole === 'operator') {
    const hasScope = await checkSubjectScope(unit.subjectId, actorId);
    if (!hasScope) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  }

  const chapters = await Chapter.find({ unitId }).lean();
  const chapterIds = chapters.map((c) => String(c._id));
  const topics = await Topic.find({ chapterId: { $in: chapterIds } }).lean();
  const topicIds = topics.map((t) => String(t._id));

  const mappings = await PYQTopicMapping.find({
    _modelType: 'pyqtopicmapping',
    topicId: { $in: topicIds },
    status: { $ne: 'archived' },
  }).lean();

  const pyqIds = mappings.map((m) => String(m.pyqId));
  let pyqs = await getPublishedVerifiedPyqs(pyqIds);

  // Student curriculum applicability
  if (actorRole === 'student') {
    const offeringIds = await getApplicableSubjectOfferingIds(unit.subjectId);
    const applicableTopicIds = new Set(
      topics
        .filter((t) => offeringIds.includes(String(t.subjectOfferingId || '')))
        .map((t) => String(t._id))
    );
    const applicablePyqIds = new Set(
      mappings
        .filter((m) => applicableTopicIds.has(String(m.topicId)))
        .map((m) => String(m.pyqId))
    );
    pyqs = pyqs.filter((p) => applicablePyqIds.has(String(p._id)));
  }

  return { items: pyqs, total: pyqs.length };
}

export async function getPyqsBySubject(subjectId, actorId, actorRole) {
  const subject = await Subject.findById(subjectId).lean();
  if (!subject) {
    const err = new Error('Subject not found');
    err.statusCode = 404;
    throw err;
  }

  // Scope check for operators
  if (actorRole === 'operator') {
    const hasScope = await checkSubjectScope(subjectId, actorId);
    if (!hasScope) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  }

  const units = await Unit.find({ subjectId }).lean();
  const unitIds = units.map((u) => String(u._id));
  const chapters = await Chapter.find({ unitId: { $in: unitIds } }).lean();
  const chapterIds = chapters.map((c) => String(c._id));
  const topics = await Topic.find({ chapterId: { $in: chapterIds } }).lean();
  const topicIds = topics.map((t) => String(t._id));

  const mappings = await PYQTopicMapping.find({
    _modelType: 'pyqtopicmapping',
    topicId: { $in: topicIds },
    status: { $ne: 'archived' },
  }).lean();

  const pyqIds = mappings.map((m) => String(m.pyqId));
  let pyqs = await getPublishedVerifiedPyqs(pyqIds);

  // Student curriculum applicability
  if (actorRole === 'student') {
    const offeringIds = await getApplicableSubjectOfferingIds(subjectId);
    const applicableTopicIds = new Set(
      topics
        .filter((t) => offeringIds.includes(String(t.subjectOfferingId || '')))
        .map((t) => String(t._id))
    );
    const applicablePyqIds = new Set(
      mappings
        .filter((m) => applicableTopicIds.has(String(m.topicId)))
        .map((m) => String(m.pyqId))
    );
    pyqs = pyqs.filter((p) => applicablePyqIds.has(String(p._id)));
  }

  return { items: pyqs, total: pyqs.length };
}

/* ========== FileUpload service ========== */

async function checkSubjectScopeForUpload(subjectId, actorId) {
  const hasScope = await checkSubjectScope(subjectId, actorId);
  if (!hasScope) {
    const err = new Error('You are not assigned to this subject');
    err.statusCode = 403;
    throw err;
  }
}

export async function initiateUpload(data, actorId, actorRole) {
  // Only super_admin and operators can initiate uploads
  if (actorRole !== 'super_admin' && actorRole !== 'operator') {
    const err = new Error('Insufficient permissions to initiate upload');
    err.statusCode = 403;
    throw err;
  }

  const { originalName, mimeType, fileSize, topicId, chapterId, subjectId } = data;

  // MIME type validation
  if (!isAllowedMimeType(mimeType)) {
    const err = new Error(`MIME type '${mimeType}' is not allowed`);
    err.statusCode = 400;
    err.code = 'INVALID_MIME_TYPE';
    throw err;
  }

  // File size validation
  const maxSize = getMaxFileSize();
  if (fileSize > maxSize) {
    const err = new Error(`File size exceeds maximum allowed (${Math.round(maxSize / (1024 * 1024))} MB)`);
    err.statusCode = 400;
    err.code = 'FILE_TOO_LARGE';
    throw err;
  }

  // Scope check for operators
  if (actorRole === 'operator') {
    const scopeSubjectId = subjectId || (topicId ? await getSubjectIdForTopic(topicId) : null) || (chapterId ? await getSubjectIdForChapter(chapterId) : null);
    if (scopeSubjectId) {
      await checkSubjectScopeForUpload(scopeSubjectId, actorId);
    }
  }

  const storageKey = generateStorageKey(originalName);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  const doc = new FileUpload({
    originalName,
    mimeType,
    fileSize,
    storageKey,
    storageProvider: 'local',
    status: 'pending',
    uploadedBy: actorId,
    expiresAt,
    topicId: topicId || null,
    chapterId: chapterId || null,
    subjectId: subjectId || null,
    createdBy: actorId,
    updatedBy: actorId,
  });
  await doc.save();
  return doc.toObject();
}

async function getSubjectIdForTopic(topicId) {
  const topic = await Topic.findById(topicId).lean();
  return topic ? topic.subjectId : null;
}

async function getSubjectIdForChapter(chapterId) {
  const chapter = await Chapter.findById(chapterId).lean();
  return chapter ? chapter.subjectId : null;
}

export async function completeUpload(id, checksum, actorId, actorRole) {
  const doc = await FileUpload.findById(id);
  if (!doc) {
    const err = new Error('Upload not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization
  if (actorRole === 'super_admin') {
    // full access
  } else if (actorRole === 'operator') {
    const scopeSubjectId = doc.subjectId || (doc.topicId ? await getSubjectIdForTopic(doc.topicId) : null) || (doc.chapterId ? await getSubjectIdForChapter(doc.chapterId) : null);
    if (scopeSubjectId) {
      const hasScope = await checkSubjectScope(scopeSubjectId, actorId);
      if (!hasScope) {
        const err = new Error('You are not assigned to this subject');
        err.statusCode = 403;
        throw err;
      }
    }
  } else {
    const err = new Error('Insufficient permissions to complete upload');
    err.statusCode = 403;
    throw err;
  }

  if (doc.status !== 'pending') {
    const err = new Error(`Cannot complete upload in '${doc.status}' state`);
    err.statusCode = 400;
    err.code = 'INVALID_STATE';
    throw err;
  }

  doc.checksum = checksum;
  doc.status = 'completed';
  doc.uploadedAt = new Date();
  doc.updatedBy = actorId;
  doc.updatedAt = new Date();
  await doc.save();
  return doc.toObject();
}

export async function getUpload(id, actorId, actorRole) {
  const doc = await FileUpload.findById(id).lean();
  if (!doc) {
    const err = new Error('Upload not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization
  if (actorRole === 'operator') {
    const scopeSubjectId = doc.subjectId || (doc.topicId ? await getSubjectIdForTopic(doc.topicId) : null) || (doc.chapterId ? await getSubjectIdForChapter(doc.chapterId) : null);
    if (scopeSubjectId) {
      const hasScope = await checkSubjectScope(scopeSubjectId, actorId);
      if (!hasScope) {
        const err = new Error('You are not assigned to this subject');
        err.statusCode = 403;
        throw err;
      }
    }
  } else if (actorRole !== 'super_admin') {
    const err = new Error('Insufficient permissions to view upload');
    err.statusCode = 403;
    throw err;
  }

  return doc;
}

export async function getUploadDownloadUrl(id, actorId, actorRole, baseUrl) {
  const doc = await FileUpload.findById(id).lean();
  if (!doc) {
    const err = new Error('Upload not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization
  if (actorRole === 'operator') {
    const scopeSubjectId = doc.subjectId || (doc.topicId ? await getSubjectIdForTopic(doc.topicId) : null) || (doc.chapterId ? await getSubjectIdForChapter(doc.chapterId) : null);
    if (scopeSubjectId) {
      const hasScope = await checkSubjectScope(scopeSubjectId, actorId);
      if (!hasScope) {
        const err = new Error('You are not assigned to this subject');
        err.statusCode = 403;
        throw err;
      }
    }
  } else if (actorRole !== 'super_admin') {
    // Students can download completed uploads they have access to via topic/subject scope
    if (doc.status !== 'completed') {
      const err = new Error('Upload not available for download');
      err.statusCode = 403;
      throw err;
    }
  }

  if (doc.status !== 'completed') {
    const err = new Error('Upload is not yet completed');
    err.statusCode = 400;
    err.code = 'NOT_READY';
    throw err;
  }

  const downloadUrl = `/api/v1/catalogue/uploads/${id}/download`;
  const signedUrl = generateSignedUrl(doc.storageKey, downloadUrl);
  return { ...doc, downloadUrl: signedUrl };
}

export async function listUploads({ page = 1, limit = 20, status, subjectId, topicId, chapterId, actorId, actorRole } = {}) {
  const query = { _modelType: 'fileupload' };

  if (status) query.status = status;
  if (subjectId) query.subjectId = subjectId;
  if (topicId) query.topicId = topicId;
  if (chapterId) query.chapterId = chapterId;

  // Operators only see uploads for their assigned subjects
  if (actorRole === 'operator') {
    const { checkScope } = await import('../auth/service.js');
    const allUploads = await FileUpload.find(query).lean();
    const filtered = [];
    for (const upload of allUploads) {
      const scopeSubjectId = upload.subjectId || (upload.topicId ? await getSubjectIdForTopic(upload.topicId) : null) || (upload.chapterId ? await getSubjectIdForChapter(upload.chapterId) : null);
      if (scopeSubjectId && (await checkScope(actorId, scopeSubjectId))) {
        filtered.push(upload);
      }
    }
    const skip = (page - 1) * limit;
    const paginated = filtered.slice(skip, skip + limit);
    return {
      items: paginated,
      total: filtered.length,
      page,
      limit,
      pages: Math.ceil(filtered.length / limit),
    };
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    FileUpload.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    FileUpload.countDocuments(query),
  ]);
  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function archiveUpload(id, actorId, actorRole) {
  const doc = await FileUpload.findById(id);
  if (!doc) {
    const err = new Error('Upload not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization
  if (actorRole === 'super_admin') {
    // full access
  } else if (actorRole === 'operator') {
    const scopeSubjectId = doc.subjectId || (doc.topicId ? await getSubjectIdForTopic(doc.topicId) : null) || (doc.chapterId ? await getSubjectIdForChapter(doc.chapterId) : null);
    if (scopeSubjectId) {
      const hasScope = await checkSubjectScope(scopeSubjectId, actorId);
      if (!hasScope) {
        const err = new Error('You are not assigned to this subject');
        err.statusCode = 403;
        throw err;
      }
    }
  } else {
    const err = new Error('Insufficient permissions to archive upload');
    err.statusCode = 403;
    throw err;
  }

  doc.status = 'archived';
  doc.updatedBy = actorId;
  doc.updatedAt = new Date();
  await doc.save();
  return doc.toObject();
}

export async function deleteUpload(id, actorId, actorRole) {
  const doc = await FileUpload.findById(id);
  if (!doc) {
    const err = new Error('Upload not found');
    err.statusCode = 404;
    throw err;
  }

  // Authorization
  if (actorRole === 'super_admin') {
    // full access
  } else if (actorRole === 'operator') {
    const scopeSubjectId = doc.subjectId || (doc.topicId ? await getSubjectIdForTopic(doc.topicId) : null) || (doc.chapterId ? await getSubjectIdForChapter(doc.chapterId) : null);
    if (scopeSubjectId) {
      const hasScope = await checkSubjectScope(scopeSubjectId, actorId);
      if (!hasScope) {
        const err = new Error('You are not assigned to this subject');
        err.statusCode = 403;
        throw err;
      }
    }
  } else {
    const err = new Error('Insufficient permissions to delete upload');
    err.statusCode = 403;
    throw err;
  }

  // Delete the physical file
  await deleteFile(doc.storageKey);

  // Delete the metadata record
  await FileUpload.findByIdAndDelete(id);
  return { _id: id };
}

/* ========== Bookmark service ========== */

const BOOKMARK_ENTITY_TYPES = new Set(['topic', 'pyq']);

export async function addBookmark(userId, entityType, entityId, subjectOfferingId) {
  if (!BOOKMARK_ENTITY_TYPES.has(entityType)) {
    const err = new Error('Invalid entity type');
    err.statusCode = 400;
    err.code = 'INVALID_ENTITY_TYPE';
    throw err;
  }

  // Verify the target entity exists and is readable/published where applicable.
  if (entityType === 'topic') {
    const topic = await Topic.findById(entityId).lean();
    if (!topic) {
      const err = new Error('Topic not found');
      err.statusCode = 404;
      throw err;
    }
    if (subjectOfferingId && String(topic.subjectOfferingId || '') !== String(subjectOfferingId)) {
      const err = new Error('Topic does not belong to the given subject offering');
      err.statusCode = 400;
      err.code = 'ENTITY_OFFERING_MISMATCH';
      throw err;
    }
  } else {
    const pyq = await PYQ.findById(entityId).lean();
    if (!pyq) {
      const err = new Error('PYQ not found');
      err.statusCode = 404;
      throw err;
    }
  }

  const existing = await Bookmark.findOne({ userId, entityType, entityId }).lean();
  if (existing) {
    const err = new Error('Entity is already bookmarked');
    err.statusCode = 409;
    err.code = 'DUPLICATE_RECORD';
    throw err;
  }

  const doc = new Bookmark({
    userId,
    entityType,
    entityId,
    subjectOfferingId: subjectOfferingId || null,
    createdBy: userId,
    updatedBy: userId,
  });
  await doc.save();
  return doc.toObject();
}

export async function removeBookmark(userId, entityType, entityId) {
  if (!BOOKMARK_ENTITY_TYPES.has(entityType)) {
    const err = new Error('Invalid entity type');
    err.statusCode = 400;
    err.code = 'INVALID_ENTITY_TYPE';
    throw err;
  }

  const doc = await Bookmark.findOneAndDelete({ userId, entityType, entityId });
  if (!doc) {
    const err = new Error('Bookmark not found');
    err.statusCode = 404;
    throw err;
  }
  return { _id: doc._id };
}

export async function removeBookmarkById(userId, bookmarkId) {
  const bookmark = await Bookmark.findById(bookmarkId).lean();
  if (!bookmark) {
    const err = new Error('Bookmark not found');
    err.statusCode = 404;
    throw err;
  }
  if (String(bookmark.userId) !== String(userId)) {
    const err = new Error('Bookmark not found');
    err.statusCode = 404;
    throw err;
  }
  await Bookmark.findByIdAndDelete(bookmarkId);
  return { _id: bookmarkId };
}

export async function listBookmarks(userId, { page = 1, limit = 20, entityType } = {}) {
  const query = { userId };
  if (entityType) query.entityType = entityType;

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Bookmark.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Bookmark.countDocuments(query),
  ]);
  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

/* ========== Content report service ========== */

const REPORT_ENTITY_TYPES = new Set(['topic', 'pyq', 'chapter']);
const REPORT_REASONS = new Set(['error', 'inappropriate', 'inaccurate', 'other']);

export async function createContentReport(userId, entityType, entityId, reason, description) {
  if (!REPORT_ENTITY_TYPES.has(entityType)) {
    const err = new Error('Invalid entity type');
    err.statusCode = 400;
    err.code = 'INVALID_ENTITY_TYPE';
    throw err;
  }
  if (!REPORT_REASONS.has(reason)) {
    const err = new Error('Invalid report reason');
    err.statusCode = 400;
    err.code = 'INVALID_REASON';
    throw err;
  }

  // Duplicate protection: one report per user per entity.
  const existing = await ContentReport.findOne({ userId, entityType, entityId }).lean();
  if (existing) {
    const err = new Error('You have already reported this content');
    err.statusCode = 409;
    err.code = 'DUPLICATE_RECORD';
    throw err;
  }

  const doc = new ContentReport({
    userId,
    entityType,
    entityId,
    reason,
    description,
    status: 'pending',
    createdBy: userId,
    updatedBy: userId,
  });
  await doc.save();
  return doc.toObject();
}

export async function getContentReport(id, actorId, actorRole) {
  const report = await ContentReport.findById(id).lean();
  if (!report) {
    const err = new Error('Content report not found');
    err.statusCode = 404;
    throw err;
  }

  if (actorRole === 'student') {
    if (String(report.userId) !== String(actorId)) {
      const err = new Error('Content report not found');
      err.statusCode = 404;
      throw err;
    }
  } else if (actorRole !== 'super_admin') {
    // Operators can only view reports for their assigned subjects
    const entity = await findReportEntity(report.entityType, report.entityId);
    if (!entity || !(await checkSubjectScope(entity.subjectId, actorId))) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  }

  return report;
}

export async function listContentReports({
  page = 1,
  limit = 20,
  status,
  entityType,
  entityId,
  actorId,
  actorRole,
} = {}) {
  const query = {};
  if (status) query.status = status;
  if (entityType) query.entityType = entityType;
  if (entityId) query.entityId = entityId;

  // Students only see their own reports
  if (actorRole === 'student') {
    query.userId = actorId;
  } else if (actorRole === 'operator') {
    const { checkScope } = await import('../auth/service.js');
    const allReports = await ContentReport.find(query).lean();
    const filtered = [];
    for (const report of allReports) {
      const entity = await findReportEntity(report.entityType, report.entityId);
      if (entity && (await checkScope(actorId, entity.subjectId))) {
        filtered.push(report);
      }
    }
    const skip = (page - 1) * limit;
    const paginated = filtered.slice(skip, skip + limit);
    return {
      items: paginated,
      total: filtered.length,
      page,
      limit,
      pages: Math.ceil(filtered.length / limit),
    };
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    ContentReport.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ContentReport.countDocuments(query),
  ]);
  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function reviewContentReport(id, actorId, actorRole, data) {
  const report = await ContentReport.findById(id);
  if (!report) {
    const err = new Error('Content report not found');
    err.statusCode = 404;
    throw err;
  }

  if (actorRole !== 'super_admin' && actorRole !== 'operator') {
    const err = new Error('Insufficient permissions to review content report');
    err.statusCode = 403;
    throw err;
  }

  if (actorRole === 'operator') {
    const entity = await findReportEntity(report.entityType, report.entityId);
    if (!entity || !(await checkSubjectScope(actorId, entity.subjectId))) {
      const err = new Error('You are not assigned to this subject');
      err.statusCode = 403;
      throw err;
    }
  }

  report.status = data.status;
  report.reviewedBy = actorId;
  report.reviewedAt = new Date();
  report.reviewComment = data.reviewComment || null;
  report.updatedBy = actorId;
  report.updatedAt = new Date();
  await report.save();
  return report.toObject();
}

async function findReportEntity(entityType, entityId) {
  if (entityType === 'topic') {
    return Topic.findById(entityId).lean();
  }
  if (entityType === 'pyq') {
    return PYQ.findById(entityId).lean();
  }
  if (entityType === 'chapter') {
    return Chapter.findById(entityId).lean();
  }
  return null;
}

/* ========== Search service ========== */

const SEARCH_ENTITY_TYPES = new Set(['topic', 'pyq', 'all']);

export async function searchContent({
  q,
  contentType = 'all',
  subjectOfferingId,
  actorId,
  actorRole,
  page = 1,
  limit = 20,
} = {}) {
  if (!SEARCH_ENTITY_TYPES.has(contentType)) {
    const err = new Error('Invalid content type');
    err.statusCode = 400;
    err.code = 'INVALID_CONTENT_TYPE';
    throw err;
  }

  const searchRegex = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const results = { topics: [], pyqs: [] };

  // Topics
  if (contentType === 'topic' || contentType === 'all') {
    const topicQuery = {
      status: 'published',
      $or: [{ title: searchRegex }, { slug: searchRegex }],
    };
    if (subjectOfferingId) topicQuery.subjectOfferingId = subjectOfferingId;

    const topics = await Topic.find(topicQuery).lean();
    // Student curriculum applicability
    if (actorRole === 'student' && !subjectOfferingId) {
      const applicableIds = await getApplicableSubjectOfferingIdsForSearch(actorId);
      results.topics = topics.filter((t) => applicableIds.has(String(t.subjectOfferingId || '')));
    } else {
      results.topics = topics;
    }
  }

  // PYQs
  if (contentType === 'pyq' || contentType === 'all') {
    const pyqQuery = {
      verificationState: 'verified',
      status: 'published',
      $or: [{ questionText: searchRegex }],
    };
    const pyqs = await PYQ.find(pyqQuery).lean();

    // Student curriculum applicability: only PYQs mapped to applicable topics
    if (actorRole === 'student') {
      const applicableTopicIds = await getApplicableTopicIdsForSearch(actorId, subjectOfferingId);
      const mappedPyqs = await PYQTopicMapping.find({
        _modelType: 'pyqtopicmapping',
        topicId: { $in: [...applicableTopicIds] },
        status: { $ne: 'archived' },
      }).lean();
      const applicablePyqIds = new Set(mappedPyqs.map((m) => String(m.pyqId)));
      results.pyqs = pyqs.filter((p) => applicablePyqIds.has(String(p._id)));
    } else {
      results.pyqs = pyqs;
    }
  }

  const skip = (page - 1) * limit;
  const allItems = [...results.topics.map((t) => ({ ...t, _contentType: 'topic' })), ...results.pyqs.map((p) => ({ ...p, _contentType: 'pyq' }))];
  allItems.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  const paginated = allItems.slice(skip, skip + limit);

  return {
    items: paginated,
    total: allItems.length,
    page,
    limit,
    pages: Math.ceil(allItems.length / limit),
    query: q,
  };
}

async function getApplicableSubjectOfferingIdsForSearch(actorId) {
  const { StudentProfile } = await import('../auth/models.js');
  const profile = await StudentProfile.findOne({ userId: actorId }).lean();
  if (!profile) return new Set();
  const offerings = await SubjectOffering.find({
    applicabilityStatus: 'verified',
    semesterNumber: profile.semesterNumber,
    curriculumVersionId: profile.curriculumVersionId,
    academicBatchIds: { $in: [profile.academicBatchId] },
    collegeIds: { $in: [profile.collegeId] },
  }).lean();
  return new Set(offerings.map((o) => String(o._id)));
}

async function getApplicableTopicIdsForSearch(actorId, subjectOfferingId) {
  const topicQuery = { status: 'published' };
  if (subjectOfferingId) topicQuery.subjectOfferingId = subjectOfferingId;
  else {
    const offeringIds = await getApplicableSubjectOfferingIdsForSearch(actorId);
    topicQuery.subjectOfferingId = { $in: [...offeringIds] };
  }
  const topics = await Topic.find(topicQuery).lean();
  return new Set(topics.map((t) => String(t._id)));
}

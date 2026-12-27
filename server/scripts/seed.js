import { connectDB, disconnectDB } from '../src/config/db.js';
import {
  Institution,
  College,
  Programme,
  Discipline,
  AcademicBatch,
  CurriculumVersion,
  Subject,
  SubjectOffering,
} from '../src/modules/academic-catalogue/models.js';

const ENTITY_ORDER = [
  'institutions',
  'colleges',
  'programmes',
  'disciplines',
  'academicBatches',
  'curriculumVersions',
  'subjects',
  'subjectOfferings',
];

const MODEL_BY_ENTITY = {
  institutions: Institution,
  colleges: College,
  programmes: Programme,
  disciplines: Discipline,
  academicBatches: AcademicBatch,
  curriculumVersions: CurriculumVersion,
  subjects: Subject,
  subjectOfferings: SubjectOffering,
};

const UNIQUE_KEYS = {
  institutions: ['code'],
  colleges: ['institutionId', 'code'],
  programmes: ['institutionId', 'code'],
  disciplines: ['institutionId', 'code'],
  academicBatches: ['institutionId', 'name'],
  curriculumVersions: ['institutionId', 'version'],
  subjects: ['institutionId', 'subjectCode'],
  subjectOfferings: ['subjectId', 'curriculumVersionId', 'semesterNumber'],
};

const CODE_REF_ENTITY_MAP = {
  colleges: { field: 'institutionCode', model: Institution, codeField: 'code' },
  programmes: { field: 'institutionCode', model: Institution, codeField: 'code' },
  disciplines: { field: 'institutionCode', model: Institution, codeField: 'code' },
  academicBatches: { field: 'institutionCode', model: Institution, codeField: 'code' },
  curriculumVersions: { field: 'institutionCode', model: Institution, codeField: 'code' },
  subjects: { field: 'institutionCode', model: Institution, codeField: 'code' },
};

const SUBJECT_OFFERING_REF_MAP = {
  programmeId: { field: 'programmeCode', model: Programme, codeField: 'code' },
  disciplineId: { field: 'disciplineCode', model: Discipline, codeField: 'code' },
  curriculumVersionId: { field: 'curriculumVersion', model: CurriculumVersion, codeField: 'version' },
};

const COLLEGE_BATCH_REF_MAP = {
  collegeIds: { field: 'collegeCodes', model: College, codeField: 'code' },
  academicBatchIds: { field: 'academicBatchNames', model: AcademicBatch, codeField: 'name' },
};

let codeCache = {};

async function resolveCode(model, codeField, code) {
  const cacheKey = `${model.modelName}:${codeField}:${code}`;
  if (codeCache[cacheKey] !== undefined) return codeCache[cacheKey];

  const doc = await model.findOne({ [codeField]: code }).lean();
  codeCache[cacheKey] = doc ? doc._id : null;
  return codeCache[cacheKey];
}

async function resolveInstitutionId(item, entityType) {
  const ref = CODE_REF_ENTITY_MAP[entityType];
  if (!ref) return null;
  const instCode = item[ref.field];
  if (!instCode) return null;
  return resolveCode(ref.model, ref.codeField, instCode);
}

async function upsertEntity(entityType, item, index) {
  const Model = MODEL_BY_ENTITY[entityType];
  const uniqueKeys = UNIQUE_KEYS[entityType];

  const query = {};

  for (const key of uniqueKeys) {
    if (key === 'institutionId') {
      const instId = await resolveInstitutionId(item, entityType);
      if (!instId) {
        const ref = CODE_REF_ENTITY_MAP[entityType];
        return {
          entityType,
          index,
          status: 'error',
          error: `Institution code "${item[ref.field]}" not found`,
        };
      }
      query.institutionId = instId;
    } else if (key === 'subjectId') {
      const subject = await Subject.findOne({ subjectCode: item.subjectCode }).lean();
      if (!subject) {
        return {
          entityType,
          index,
          status: 'error',
          error: `Subject code "${item.subjectCode}" not found`,
        };
      }
      query.subjectId = subject._id;
    } else {
      if (!(key in item)) {
        return {
          entityType,
          index,
          status: 'error',
          error: `Missing required field "${key}"`,
        };
      }
      query[key] = item[key];
    }
  }

  const updateData = { ...item };

  if (entityType === 'subjectOfferings') {
    for (const [dbField, ref] of Object.entries(SUBJECT_OFFERING_REF_MAP)) {
      const codeVal = item[ref.field];
      if (codeVal) {
        const resolvedId = await resolveCode(ref.model, ref.codeField, codeVal);
        if (!resolvedId) {
          return {
            entityType,
            index,
            status: 'error',
            error: `${ref.field} "${codeVal}" not found`,
          };
        }
        updateData[dbField] = resolvedId;
      }
      delete updateData[ref.field];
    }

    for (const [dbField, ref] of Object.entries(COLLEGE_BATCH_REF_MAP)) {
      const codes = item[ref.field] || [];
      const resolvedIds = [];
      for (const code of codes) {
        const resolvedId = await resolveCode(ref.model, ref.codeField, code);
        if (!resolvedId) {
          return {
            entityType,
            index,
            status: 'error',
            error: `${ref.field} "${code}" not found`,
          };
        }
        resolvedIds.push(resolvedId);
      }
      updateData[dbField] = resolvedIds;
      delete updateData[ref.field];
    }

    delete updateData.subjectCode;
    delete updateData.institutionCode;
  } else {
    delete updateData.institutionCode;
  }

  const existing = await Model.findOne(query).lean();
  if (existing) {
    await Model.findByIdAndUpdate(existing._id, updateData, {
      new: true,
      runValidators: true,
    });
    return { entityType, index, status: 'updated', id: existing._id };
  }

  const created = new Model(updateData);
  await created.save();
  return { entityType, index, status: 'created', id: created._id };
}

async function runSeed(seedPath) {
  let seedData;
  try {
    seedData = JSON.parse(require('fs').readFileSync(seedPath, 'utf8'));
  } catch (err) {
    console.error(`[seed] Failed to read seed file "${seedPath}": ${err.message}`);
    process.exit(1);
  }

  await connectDB(process.env.MONGODB_URI);

  // Reset code cache for each seed run
  codeCache = {};

  const results = { created: 0, updated: 0, errors: [] };

  for (const entityType of ENTITY_ORDER) {
    const items = seedData[entityType] || [];
    if (!Array.isArray(items)) {
      results.errors.push(
        `${entityType}: expected array, got ${typeof items}`
      );
      continue;
    }

    codeCache = {};

    for (let i = 0; i < items.length; i++) {
      try {
        const result = await upsertEntity(entityType, items[i], i);
        if (result.status === 'error') {
          results.errors.push(`${entityType}[${i}]: ${result.error}`);
        } else if (result.status === 'created') {
          results.created++;
        } else if (result.status === 'updated') {
          results.updated++;
        }
      } catch (err) {
        results.errors.push(`${entityType}[${i}]: ${err.message}`);
      }
    }
  }

  await disconnectDB();

  console.log('[seed] Complete');
  console.log(`  created: ${results.created}`);
  console.log(`  updated: ${results.updated}`);
  console.log(`  errors: ${results.errors.length}`);
  for (const err of results.errors) {
    console.log(`  ! ${err}`);
  }

  process.exit(results.errors.length > 0 ? 1 : 0);
}

const seedPath = process.argv[2] || './seeds/seed.json';

// Only run when invoked directly as a script, not when imported for testing
const isMainModule = process.argv[1] && process.argv[1].includes('seed.js');
if (isMainModule) {
  runSeed(seedPath);
}

export function resetCodeCache() {
  codeCache = {};
}

export { runSeed, upsertEntity, UNIQUE_KEYS, ENTITY_ORDER };

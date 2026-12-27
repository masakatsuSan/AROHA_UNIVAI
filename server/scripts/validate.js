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

const COURSE_CODE_PATTERN = /^[A-Z0-9]+(-[A-Z0-9]+)*$/;

const ENTITY_CHECKS = {
  Institution: [
    { field: 'code', pattern: COURSE_CODE_PATTERN, label: 'Institution code' },
  ],
  College: [
    { field: 'code', pattern: COURSE_CODE_PATTERN, label: 'College code' },
    { ref: 'institutionId', model: Institution, label: 'Institution' },
  ],
  Programme: [
    { field: 'code', pattern: COURSE_CODE_PATTERN, label: 'Programme code' },
    { ref: 'institutionId', model: Institution, label: 'Institution' },
  ],
  Discipline: [
    { field: 'code', pattern: COURSE_CODE_PATTERN, label: 'Discipline code' },
    { ref: 'institutionId', model: Institution, label: 'Institution' },
  ],
  AcademicBatch: [
    { field: 'year', min: 1900, max: 2100, label: 'Academic batch year' },
    { ref: 'institutionId', model: Institution, label: 'Institution' },
  ],
  CurriculumVersion: [
    { field: 'version', required: true, label: 'Curriculum version' },
    { ref: 'institutionId', model: Institution, label: 'Institution' },
    { check: 'effectiveDates', label: 'Curriculum version dates' },
  ],
  Subject: [
    { field: 'subjectCode', pattern: COURSE_CODE_PATTERN, label: 'Subject code' },
    { ref: 'institutionId', model: Institution, label: 'Institution' },
  ],
  SubjectOffering: [
    { ref: 'subjectId', model: Subject, label: 'Subject' },
    { ref: 'institutionId', model: Institution, label: 'Institution' },
    { ref: 'programmeId', model: Programme, label: 'Programme', optional: true },
    { ref: 'disciplineId', model: Discipline, label: 'Discipline', optional: true },
    { ref: 'curriculumVersionId', model: CurriculumVersion, label: 'Curriculum version', optional: true },
    { check: 'duplicateOffering', label: 'Subject offering duplicate' },
    { check: 'referenceInstitution', label: 'Reference institution match' },
  ],
};

const MODEL_BY_NAME = {
  Institution,
  College,
  Programme,
  Discipline,
  AcademicBatch,
  CurriculumVersion,
  Subject,
  SubjectOffering,
};

const errors = [];

function addError(entityType, id, field, value, message, suggestion) {
  errors.push({
    entityType,
    id: id ? id.toString() : null,
    field,
    value: value == null ? null : String(value),
    message,
    suggestion,
  });
}

async function checkRefExistence(doc, field, model, label, optional = false) {
  const value = doc[field];
  if (!value) {
    if (!optional) {
      addError(doc.constructor.modelName, doc._id, field, value, `${label} reference is missing`, `Set ${field} to a valid ${label} ObjectId`);
    }
    return;
  }
  const exists = await model.exists({ _id: value });
  if (!exists) {
    addError(doc.constructor.modelName, doc._id, field, value, `${label} "${value}" does not exist`, `Create ${label} with id ${value} or correct the reference`);
  }
}

async function checkCodeFormat(doc, field, pattern, label) {
  const value = doc[field];
  if (!value) return;
  if (!pattern.test(value)) {
    addError(doc.constructor.modelName, doc._id, field, value, `${label} "${value}" does not match expected format`, `Use uppercase alphanumeric with optional hyphens, e.g. CS-101`);
  }
}

async function checkEffectiveDates(doc) {
  const { effectiveFrom, effectiveTo } = doc;
  if (!effectiveFrom && !effectiveTo) return;
  if (effectiveFrom && effectiveTo && new Date(effectiveFrom) > new Date(effectiveTo)) {
    addError(
      doc.constructor.modelName,
      doc._id,
      'effectiveDates',
      `${effectiveFrom} to ${effectiveTo}`,
      'effectiveFrom is after effectiveTo',
      'Set effectiveFrom on or before effectiveTo'
    );
  }
}

async function checkDuplicateOffering(doc) {
  const { subjectId, curriculumVersionId, semesterNumber } = doc;
  if (!subjectId || !curriculumVersionId || semesterNumber === undefined) return;

  const existing = await SubjectOffering.findOne({
    subjectId,
    curriculumVersionId,
    semesterNumber,
    _id: { $ne: doc._id },
  }).lean();

  if (existing) {
    addError(
      'SubjectOffering',
      doc._id,
      'subjectId + curriculumVersionId + semesterNumber',
      `${subjectId} + ${curriculumVersionId} + ${semesterNumber}`,
      'Duplicate subject offering already exists',
      'Remove the duplicate or update semesterNumber/curriculumVersionId'
    );
  }
}

async function checkReferenceInstitution(doc) {
  const { institutionId, programmeId, disciplineId, curriculumVersionId, collegeIds = [], academicBatchIds = [] } = doc;

  async function checkBelongsToInst(refModel, refId, label) {
    if (!refId) return;
    const refDoc = await refModel.findById(refId).lean();
    if (refDoc && refDoc.institutionId && String(refDoc.institutionId) !== String(institutionId)) {
      addError(
        'SubjectOffering',
        doc._id,
        label,
        refId,
        `${label} "${refId}" belongs to institution ${refDoc.institutionId}, not ${institutionId}`,
        `Correct ${label} to belong to institution ${institutionId}`
      );
    }
  }

  await checkBelongsToInst(Programme, programmeId, 'Programme');
  await checkBelongsToInst(Discipline, disciplineId, 'Discipline');
  await checkBelongsToInst(CurriculumVersion, curriculumVersionId, 'Curriculum version');

  for (const collegeId of collegeIds) {
    await checkBelongsToInst(College, collegeId, 'College');
  }
  for (const batchId of academicBatchIds) {
    await checkBelongsToInst(AcademicBatch, batchId, 'AcademicBatch');
  }
}

async function validateEntityType(entityName) {
  const Model = MODEL_BY_NAME[entityName];
  if (!Model) return;

  const docs = await Model.find().lean();
  const checks = ENTITY_CHECKS[entityName] || [];

  for (const doc of docs) {
    for (const check of checks) {
      if (check.ref) {
        await checkRefExistence(doc, check.ref, check.model, check.label, check.optional);
      }
      if (check.pattern) {
        await checkCodeFormat(doc, check.field, check.pattern, check.label);
      }
      if (check.check === 'effectiveDates') {
        await checkEffectiveDates(doc);
      }
      if (check.check === 'duplicateOffering') {
        await checkDuplicateOffering(doc);
      }
      if (check.check === 'referenceInstitution') {
        await checkReferenceInstitution(doc);
      }
      if (check.required && !doc[check.field]) {
        addError(
          entityName,
          doc._id,
          check.field,
          null,
          `${check.label} is required`,
          `Provide a value for ${check.field}`
        );
      }
    }
  }
}

async function runValidate() {
  await connectDB(process.env.MONGODB_URI);

  const entityNames = Object.keys(MODEL_BY_NAME);
  for (const entityName of entityNames) {
    await validateEntityType(entityName);
  }

  await disconnectDB();

  console.log('[validate] Complete');
  if (errors.length === 0) {
    console.log('  All records valid. No issues found.');
    process.exit(0);
  } else {
    console.log(`  ${errors.length} issue(s) found:`);
    for (const err of errors) {
      console.log(`  ! ${err.entityType}[${err.id}] ${err.field}: ${err.message}`);
      console.log(`     value: ${err.value}`);
      console.log(`     fix: ${err.suggestion}`);
    }
    process.exit(1);
  }
}

// Only run when invoked directly as a script, not when imported for testing
const isMainModule = process.argv[1] && process.argv[1].includes('validate.js');
if (isMainModule) {
  runValidate().catch((err) => {
    console.error('[validate] Fatal error:', err.message);
    process.exit(1);
  });
}

export { runValidate, addError, checkRefExistence, checkCodeFormat, checkDuplicateOffering, checkEffectiveDates, checkReferenceInstitution, errors };

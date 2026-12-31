/**
 * Idempotent structural seed for MAKAUT Engineering (3rd & 4th year, EE/ECE/CSE).
 *
 * IMPORTANT:
 * - Seeds STRUCTURAL hierarchy records only (University, Program, Departments,
 *   Academic Years, Semesters, and placeholder Curriculum Version draft).
 * - Does NOT invent official syllabus subjects, verified PYQs, passwords, or
 *   fabricated analytics.
 *
 * Usage:
 *   MONGODB_URI="mongodb://127.0.0.1:27017/aroha" node server/scripts/seedAcademicStructure.js
 */
import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import {
  Institution,
  Programme,
  Discipline,
  AcademicYear,
  Semester,
  CurriculumVersion,
} from '../src/modules/academic-catalogue/models.js';

async function upsertOne(Model, filter, doc) {
  const existing = await Model.findOne(filter);
  if (existing) return existing;
  return Model.create(doc);
}

async function main() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/aroha';
  await mongoose.connect(uri);

  const makaut = await upsertOne(
    Institution,
    { code: 'MAKAUT' },
    {
      name: 'MAKAUT',
      code: 'MAKAUT',
      slug: 'makaut',
      status: 'published',
    }
  );

  const engineering = await upsertOne(
    Programme,
    { institutionId: makaut._id, code: 'ENG' },
    {
      institutionId: makaut._id,
      name: 'Engineering',
      code: 'ENG',
      slug: 'engineering',
      status: 'published',
    }
  );

  const departments = [
    {
      code: 'EE',
      name: 'Electrical Engineering',
      slug: 'ee',
      description: 'Electrical Engineering department curriculum and verified PYQs.',
    },
    {
      code: 'ECE',
      name: 'Electronics and Communication Engineering',
      slug: 'ece',
      description: 'Electronics and Communication Engineering department curriculum and verified PYQs.',
    },
    {
      code: 'CSE',
      name: 'Computer Science and Engineering',
      slug: 'cse',
      description: 'Computer Science and Engineering department curriculum and verified PYQs.',
    },
  ];

  for (const dept of departments) {
    await upsertOne(
      Discipline,
      { institutionId: makaut._id, code: dept.code },
      {
        institutionId: makaut._id,
        name: dept.name,
        code: dept.code,
        slug: dept.slug,
        description: dept.description,
        scope: 'university_wide',
        status: 'published',
      }
    );
  }

  const years = [
    { yearNumber: 3, label: '3rd Year', semesterNumbers: [5, 6], displayOrder: 1 },
    { yearNumber: 4, label: '4th Year', semesterNumbers: [7, 8], displayOrder: 2 },
  ];

  const yearDocs = {};
  for (const yr of years) {
    yearDocs[yr.yearNumber] = await upsertOne(
      AcademicYear,
      { institutionId: makaut._id, yearNumber: yr.yearNumber },
      {
        institutionId: makaut._id,
        programmeId: engineering._id,
        yearNumber: yr.yearNumber,
        label: yr.label,
        semesterNumbers: yr.semesterNumbers,
        displayOrder: yr.displayOrder,
        status: 'published',
      }
    );
  }

  const semesters = [
    { semesterNumber: 5, label: 'Semester 5', yearNumber: 3 },
    { semesterNumber: 6, label: 'Semester 6', yearNumber: 3 },
    { semesterNumber: 7, label: 'Semester 7', yearNumber: 4 },
    { semesterNumber: 8, label: 'Semester 8', yearNumber: 4 },
  ];

  for (const sem of semesters) {
    await upsertOne(
      Semester,
      { institutionId: makaut._id, semesterNumber: sem.semesterNumber },
      {
        institutionId: makaut._id,
        programmeId: engineering._id,
        academicYearId: yearDocs[sem.yearNumber]._id,
        semesterNumber: sem.semesterNumber,
        label: sem.label,
        status: 'published',
      }
    );
  }

  await upsertOne(
    CurriculumVersion,
    { institutionId: makaut._id, version: 'MAKAUT-DRAFT-V1' },
    {
      institutionId: makaut._id,
      name: 'MAKAUT Engineering Curriculum (Pending Official Verification)',
      version: 'MAKAUT-DRAFT-V1',
      status: 'draft',
    }
  );

  console.log('[seedAcademicStructure] MAKAUT Engineering structural hierarchy ensured.');
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('[seedAcademicStructure] Error:', err);
  process.exit(1);
});

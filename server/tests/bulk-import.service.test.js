import { describe, it, expect, vi } from 'vitest';
import { parseCsv, runBulkImport, toSlug } from '../src/modules/academic-catalogue/bulkImportService.js';

function makeMockModels() {
  const inst = { _id: 'inst_1', code: 'MAKAUT', status: 'published' };
  const cse = { _id: 'disc_cse', institutionId: 'inst_1', code: 'CSE', name: 'Computer Science' };
  const ee = { _id: 'disc_ee', institutionId: 'inst_1', code: 'EE', name: 'Electrical Engineering' };
  const prog = { _id: 'prog_1', institutionId: 'inst_1', code: 'BTECH' };
  const curr = { _id: 'curr_1', institutionId: 'inst_1', version: 'MAKAUT-DRAFT-V1' };
  const ay3 = { _id: 'ay_3', institutionId: 'inst_1', yearNumber: 3 };

  const store = {
    subjects: [],
    offerings: [],
    units: [],
    chapters: [],
    topics: [],
    pyqs: [],
    mappings: [],
  };

  let seq = 1;
  const makeId = (prefix) => `${prefix}_${seq++}`;

  const matchQuery = (doc, query = {}) =>
    Object.entries(query).every(([k, v]) => {
      if (v && typeof v === 'object' && Array.isArray(v.$in)) {
        return v.$in.includes(doc[k]);
      }
      if (v && typeof v === 'object' && '$ne' in v) {
        return doc[k] !== v.$ne;
      }
      return String(doc[k]) === String(v);
    });

  return {
    store,
    models: {
      Institution: { findOne: async () => inst },
      Programme: { findOne: async () => prog },
      Discipline: {
        find: async () => [cse, ee],
      },
      CurriculumVersion: { findOne: async () => curr },
      AcademicYear: { find: async () => [ay3] },
      Subject: {
        find: async (q) => store.subjects.filter((d) => matchQuery(d, q)),
        create: async (data) => {
          const doc = { _id: makeId('subj'), ...data };
          store.subjects.push(doc);
          return doc;
        },
      },
      SubjectOffering: {
        findOne: async (q) => store.offerings.find((d) => matchQuery(d, q)) || null,
        create: async (data) => {
          const doc = { _id: makeId('off'), ...data };
          store.offerings.push(doc);
          return doc;
        },
      },
      Unit: {
        findOne: async (q) => store.units.find((d) => matchQuery(d, q)) || null,
        create: async (data) => {
          const doc = { _id: makeId('unit'), ...data };
          store.units.push(doc);
          return doc;
        },
      },
      Chapter: {
        findOne: async (q) => store.chapters.find((d) => matchQuery(d, q)) || null,
        create: async (data) => {
          const doc = { _id: makeId('ch'), ...data };
          store.chapters.push(doc);
          return doc;
        },
      },
      Topic: {
        findOne: async (q) => store.topics.find((d) => matchQuery(d, q)) || null,
        find: async (q) => store.topics.filter((d) => matchQuery(d, q)),
        create: async (data) => {
          const doc = { _id: makeId('top'), ...data };
          store.topics.push(doc);
          return doc;
        },
      },
      PYQ: {
        findOne: async (q) => store.pyqs.find((d) => matchQuery(d, q)) || null,
        create: async (data) => {
          const doc = { _id: makeId('pyq'), ...data };
          store.pyqs.push(doc);
          return doc;
        },
      },
      PYQTopicMapping: {
        findOne: async (q) => store.mappings.find((d) => matchQuery(d, q)) || null,
        create: async (data) => {
          const doc = { _id: makeId('map'), ...data };
          store.mappings.push(doc);
          return doc;
        },
      },
    },
  };
}

const superAdmin = { _id: 'admin_1', role: 'super_admin' };
const eeAdmin = { _id: 'op_ee', role: 'operator', departmentId: 'disc_ee' };

describe('bulkImportService', () => {
  it('parses quoted CSV fields with commas and escaped quotes', () => {
    const csv = [
      'title,notes',
      '"Compiler, Design","Uses ""quoted"" tokens"',
    ].join('\n');
    expect(parseCsv(csv)).toEqual([
      { title: 'Compiler, Design', notes: 'Uses "quoted" tokens' },
    ]);
  });

  it('normalizes topic slugs cleanly', () => {
    expect(toSlug('Role of Lexical Analyzer (Phase 1)')).toBe('role-of-lexical-analyzer-phase-1');
  });

  it('supports dry-run syllabus preview without writing to DB', async () => {
    const { models, store } = makeMockModels();
    const auditFn = vi.fn();
    const rawData = JSON.stringify([
      {
        disciplineCode: 'CSE',
        subjectCode: 'PCC-CS501',
        subjectTitle: 'Compiler Design',
        semesterNumber: 5,
        unitNumber: 1,
        unitTitle: 'Introduction',
        chapterTitle: 'Lexical Analysis',
        topicTitle: 'Role of Lexical Analyzer',
      },
    ]);

    const res = await runBulkImport(
      { mode: 'syllabus', format: 'json', rawData, dryRun: true },
      superAdmin,
      { models, auditFn }
    );

    expect(res.dryRun).toBe(true);
    expect(res.validCount).toBe(1);
    expect(res.errorCount).toBe(0);
    expect(store.subjects).toHaveLength(0);
    expect(auditFn).not.toHaveBeenCalled();
  });

  it('blocks EE operator from importing CSE syllabus even during dry run', async () => {
    const { models } = makeMockModels();
    const rawData = JSON.stringify([
      {
        disciplineCode: 'CSE',
        subjectCode: 'PCC-CS501',
        subjectTitle: 'Compiler Design',
        semesterNumber: 5,
        unitNumber: 1,
        unitTitle: 'Introduction',
        chapterTitle: 'Lexical Analysis',
        topicTitle: 'Role of Lexical Analyzer',
      },
    ]);

    await expect(
      runBulkImport(
        { mode: 'syllabus', format: 'json', rawData, dryRun: true },
        eeAdmin,
        { models }
      )
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('commits syllabus and PYQs strictly as drafts with deduplication and topic mapping', async () => {
    const { models, store } = makeMockModels();
    const auditFn = vi.fn();

    const syllabusCsv = [
      'disciplineCode,subjectCode,subjectTitle,semesterNumber,unitNumber,unitTitle,chapterTitle,topicTitle,topicSlug',
      'CSE,PCC-CS501,Compiler Design,5,1,Intro,Lexical Analysis,Role of Lexer,role-of-lexer',
      'CSE,PCC-CS501,Compiler Design,5,1,Intro,Lexical Analysis,Role of Lexer,role-of-lexer',
    ].join('\n');

    const sylRes = await runBulkImport(
      { mode: 'syllabus', format: 'csv', rawData: syllabusCsv, dryRun: false },
      superAdmin,
      { models, auditFn }
    );

    expect(sylRes.created.subjects).toBe(1);
    expect(sylRes.created.topics).toBe(1);
    expect(sylRes.duplicateCount).toBe(1);
    expect(store.subjects[0].status).toBe('draft');
    expect(store.topics[0].status).toBe('draft');
    expect(auditFn).toHaveBeenCalledTimes(1);

    const pyqJson = JSON.stringify([
      {
        subjectCode: 'PCC-CS501',
        marks: 5,
        year: 2023,
        session: 'Odd',
        topicSlugs: ['role-of-lexer'],
        questionText: 'Define lexeme and token with two clear examples.',
      },
      {
        subjectCode: 'PCC-CS501',
        marks: 5,
        year: 2023,
        session: 'Odd',
        topicSlugs: ['role-of-lexer'],
        questionText: 'Define lexeme and token with two clear examples.',
      },
    ]);

    const pyqRes = await runBulkImport(
      { mode: 'pyq', format: 'json', rawData: pyqJson, dryRun: false },
      superAdmin,
      { models, auditFn }
    );

    expect(pyqRes.created.pyqs).toBe(1);
    expect(pyqRes.created.mappings).toBe(1);
    expect(pyqRes.duplicateCount).toBe(1);
    expect(store.pyqs[0].status).toBe('draft');
    expect(store.pyqs[0].verificationState).toBe('pending');
  });

  it('rejects students from running bulk import', async () => {
    const { models } = makeMockModels();
    await expect(
      runBulkImport(
        { mode: 'syllabus', format: 'json', rawData: '[]', dryRun: true },
        { _id: 'stu_1', role: 'student' },
        { models }
      )
    ).rejects.toMatchObject({ statusCode: 403 });
  });
});

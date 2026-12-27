import { describe, it, expect } from 'vitest';
import {
  institutionCreateSchema,
  subjectCreateSchema,
  subjectOfferingCreateSchema,
  listQuerySchema,
  validate,
} from '../src/modules/academic-catalogue/validators.js';

const validObjectId = '0123456789abcdef01234567';

describe('validators', () => {
  describe('institutionCreateSchema', () => {
    it('accepts a valid institution', () => {
      const data = validate(institutionCreateSchema, {
        name: 'MAKAUT',
        code: 'MAKAUT',
        slug: 'makaut',
      });
      expect(data.code).toBe('MAKAUT');
      expect(data.slug).toBe('makaut');
      expect(data.status).toBe('draft');
    });

    it('rejects missing name', () => {
      expect(() =>
        validate(institutionCreateSchema, { code: 'X', slug: 'x' })
      ).toThrow();
    });
  });

  describe('subjectCreateSchema', () => {
    it('accepts a valid subject with COMMON scope', () => {
      const data = validate(subjectCreateSchema, {
        institutionId: validObjectId,
        subjectCode: 'CS-101',
        title: 'Programming',
        slug: 'programming',
      });
      expect(data.subjectCode).toBe('CS-101');
      expect(data.disciplineScopes).toEqual(['COMMON']);
    });

    it('rejects empty title', () => {
      expect(() =>
        validate(subjectCreateSchema, {
          institutionId: validObjectId,
          subjectCode: 'CS-101',
          title: '',
          slug: 'programming',
        })
      ).toThrow();
    });
  });

  describe('subjectOfferingCreateSchema', () => {
    it('accepts a valid subject offering', () => {
      const data = validate(subjectOfferingCreateSchema, {
        subjectId: validObjectId,
        institutionId: validObjectId,
        availabilityScope: 'university_wide',
        applicabilityStatus: 'pending',
      });
      expect(data.availabilityScope).toBe('university_wide');
      expect(data.collegeIds).toEqual([]);
      expect(data.academicBatchIds).toEqual([]);
    });

    it('rejects invalid availabilityScope', () => {
      expect(() =>
        validate(subjectOfferingCreateSchema, {
          subjectId: validObjectId,
          institutionId: validObjectId,
          availabilityScope: 'bogus',
          applicabilityStatus: 'pending',
        })
      ).toThrow();
    });

    it('rejects invalid ObjectId', () => {
      expect(() =>
        validate(subjectOfferingCreateSchema, {
          subjectId: 'not-an-id',
          institutionId: validObjectId,
          availabilityScope: 'university_wide',
          applicabilityStatus: 'pending',
        })
      ).toThrow();
    });
  });

  describe('listQuerySchema', () => {
    it('applies defaults', () => {
      const data = validate(listQuerySchema, {});
      expect(data.page).toBe(1);
      expect(data.limit).toBe(20);
    });

    it('parses page and limit as numbers', () => {
      const data = validate(listQuerySchema, { page: '3', limit: '10' });
      expect(data.page).toBe(3);
      expect(data.limit).toBe(10);
    });
  });

  describe('validate helper', () => {
    it('throws with details on failure', () => {
      try {
        validate(institutionCreateSchema, { code: 'X', slug: 'x' });
      } catch (err) {
        expect(err.statusCode).toBe(400);
        expect(Array.isArray(err.details)).toBe(true);
        expect(err.details.length).toBeGreaterThan(0);
      }
    });
  });
});

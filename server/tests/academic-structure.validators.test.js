import { describe, it, expect } from 'vitest';
import {
  unitCreateSchema,
  chapterCreateSchema,
  topicCreateSchema,
  validate,
} from '../src/modules/academic-catalogue/validators.js';

const validObjectId = '0123456789abcdef01234567';

describe('academic-catalogue unit/chapter/topic validators', () => {
  describe('unitCreateSchema', () => {
    it('accepts a valid unit', () => {
      const data = validate(unitCreateSchema, {
        subjectId: validObjectId,
        subjectOfferingId: validObjectId,
        unitNumber: 1,
        title: 'Unit 1',
        slug: 'unit-1',
        displayOrder: 0,
      });
      expect(data.unitNumber).toBe(1);
      expect(data.title).toBe('Unit 1');
      expect(data.slug).toBe('unit-1');
      expect(data.status).toBe('draft');
    });

    it('rejects missing title', () => {
      expect(() =>
        validate(unitCreateSchema, {
          subjectId: validObjectId,
          subjectOfferingId: validObjectId,
          unitNumber: 1,
          title: '',
          slug: 'unit-1',
        })
      ).toThrow();
    });

    it('rejects unitNumber out of range', () => {
      expect(() =>
        validate(unitCreateSchema, {
          subjectId: validObjectId,
          subjectOfferingId: validObjectId,
          unitNumber: 0,
          title: 'Unit 1',
          slug: 'unit-1',
        })
      ).toThrow();
    });
  });

  describe('chapterCreateSchema', () => {
    it('accepts a valid chapter', () => {
      const data = validate(chapterCreateSchema, {
        subjectId: validObjectId,
        unitId: validObjectId,
        title: 'Chapter 1',
        slug: 'chapter-1',
        displayOrder: 0,
      });
      expect(data.title).toBe('Chapter 1');
      expect(data.slug).toBe('chapter-1');
      expect(data.status).toBe('draft');
    });

    it('rejects missing title', () => {
      expect(() =>
        validate(chapterCreateSchema, {
          subjectId: validObjectId,
          unitId: validObjectId,
          title: '',
          slug: 'chapter-1',
        })
      ).toThrow();
    });
  });

  describe('topicCreateSchema', () => {
    it('accepts a valid topic', () => {
      const data = validate(topicCreateSchema, {
        subjectId: validObjectId,
        chapterId: validObjectId,
        title: 'Topic 1',
        slug: 'topic-1',
        displayOrder: 0,
      });
      expect(data.title).toBe('Topic 1');
      expect(data.slug).toBe('topic-1');
      expect(data.learningObjectives).toEqual([]);
      expect(data.prerequisiteTopicIds).toEqual([]);
      expect(data.status).toBe('draft');
    });

    it('rejects missing title', () => {
      expect(() =>
        validate(topicCreateSchema, {
          subjectId: validObjectId,
          chapterId: validObjectId,
          title: '',
          slug: 'topic-1',
        })
      ).toThrow();
    });

    it('rejects invalid prerequisite topic IDs', () => {
      expect(() =>
        validate(topicCreateSchema, {
          subjectId: validObjectId,
          chapterId: validObjectId,
          title: 'Topic 1',
          slug: 'topic-1',
          prerequisiteTopicIds: ['not-an-id'],
        })
      ).toThrow();
    });
  });

  describe('validate helper', () => {
    it('throws with details on failure', () => {
      try {
        validate(unitCreateSchema, {
          subjectId: 'bad-id',
          subjectOfferingId: validObjectId,
          unitNumber: 1,
          title: '',
          slug: 'unit-1',
        });
      } catch (err) {
        expect(err.statusCode).toBe(400);
        expect(Array.isArray(err.details)).toBe(true);
        expect(err.details.length).toBeGreaterThan(0);
      }
    });
  });
});

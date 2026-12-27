import { describe, it, expect } from 'vitest';
import {
  STATUS_ENUMS,
  baseSchemaFields,
  statusField,
  updatedAtMiddleware,
} from '../src/shared/modelConventions.js';

describe('STATUS_ENUMS', () => {
  it('defines academic status values', () => {
    expect(STATUS_ENUMS.academic).toEqual([
      'draft',
      'in_review',
      'published',
      'archived',
    ]);
  });

  it('defines content status values', () => {
    expect(STATUS_ENUMS.content).toEqual([
      'draft',
      'in_review',
      'changes_requested',
      'approved',
      'published',
      'archived',
    ]);
  });

  it('defines account status values', () => {
    expect(STATUS_ENUMS.account).toEqual([
      'pending_verification',
      'active',
      'suspended',
      'deletion_pending',
    ]);
  });

  it('defines marking status values', () => {
    expect(STATUS_ENUMS.marking).toEqual([
      'unmarked',
      'self_checked',
      'verified',
    ]);
  });
});

describe('baseSchemaFields', () => {
  it('returns createdAt, updatedAt, createdBy, updatedBy', () => {
    const fields = baseSchemaFields();
    expect(fields.createdAt).toEqual({ type: Date, default: Date.now, immutable: true });
    expect(fields.updatedAt).toEqual({ type: Date, default: Date.now });
    expect(fields.createdBy).toEqual({
      type: expect.any(Function),
      ref: 'User',
    });
    expect(fields.updatedBy).toEqual({
      type: expect.any(Function),
      ref: 'User',
    });
  });
});

describe('statusField', () => {
  it('returns enum validation for academic', () => {
    const field = statusField('academic');
    expect(field.type).toBe(String);
    expect(field.enum).toEqual(['draft', 'in_review', 'published', 'archived']);
    expect(field.required).toBe(true);
  });

  it('returns enum validation for content', () => {
    const field = statusField('content');
    expect(field.enum).toEqual([
      'draft',
      'in_review',
      'changes_requested',
      'approved',
      'published',
      'archived',
    ]);
  });

  it('throws for unknown enum key', () => {
    expect(() => statusField('nonexistent')).toThrow(
      'Unknown status enum key: nonexistent'
    );
  });
});

describe('updatedAtMiddleware', () => {
  it('sets updatedAt on save for modified existing documents', () => {
    const captured = {};
    const schema = {
      pre: (hook, fn) => {
        captured.fn = fn;
        captured.hook = hook;
      },
    };
    updatedAtMiddleware(schema);

    const doc = {
      isNew: false,
      isModified: () => true,
      updatedAt: new Date('2024-01-01'),
    };

    captured.fn.call(doc, () => {});
    expect(doc.updatedAt.getTime()).toBeGreaterThan(
      new Date('2024-01-01').getTime()
    );
  });

  it('does not update updatedAt for new documents', () => {
    const captured = {};
    const schema = {
      pre: (hook, fn) => {
        captured.fn = fn;
      },
    };
    updatedAtMiddleware(schema);

    const doc = {
      isNew: true,
      isModified: () => true,
      updatedAt: new Date('2024-01-01'),
    };

    captured.fn.call(doc, () => {});
    expect(doc.updatedAt.getTime()).toBe(new Date('2024-01-01').getTime());
  });

  it('does not update updatedAt for unmodified documents', () => {
    const captured = {};
    const schema = {
      pre: (hook, fn) => {
        captured.fn = fn;
      },
    };
    updatedAtMiddleware(schema);

    const doc = {
      isNew: false,
      isModified: () => false,
      updatedAt: new Date('2024-01-01'),
    };

    captured.fn.call(doc, () => {});
    expect(doc.updatedAt.getTime()).toBe(new Date('2024-01-01').getTime());
  });
});

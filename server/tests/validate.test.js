import { describe, it, expect, beforeEach } from 'vitest';

import { checkCodeFormat, addError, errors } from '../scripts/validate.js';

describe('validate checkCodeFormat', () => {
  beforeEach(() => {
    errors.length = 0;
  });

  it('passes valid uppercase course codes', () => {
    const doc = { _id: 'doc-1', code: 'CS-101', constructor: { modelName: 'Institution' } };
    checkCodeFormat(doc, 'code', /^[A-Z0-9]+(-[A-Z0-9]+)*$/, 'Code');
    expect(errors.length).toBe(0);
  });

  it('passes valid uppercase codes without hyphen', () => {
    const doc = { _id: 'doc-2', code: 'MAKAUT', constructor: { modelName: 'Institution' } };
    checkCodeFormat(doc, 'code', /^[A-Z0-9]+(-[A-Z0-9]+)*$/, 'Code');
    expect(errors.length).toBe(0);
  });

  it('detects lowercase course codes', () => {
    const doc = { _id: 'doc-3', code: 'cs-101', constructor: { modelName: 'Institution' } };
    checkCodeFormat(doc, 'code', /^[A-Z0-9]+(-[A-Z0-9]+)*$/, 'Code');
    expect(errors.length).toBe(1);
    expect(errors[0].message).toContain('does not match expected format');
    expect(errors[0].field).toBe('code');
    expect(errors[0].value).toBe('cs-101');
  });

  it('detects codes with spaces', () => {
    const doc = { _id: 'doc-4', code: 'CS 101', constructor: { modelName: 'Institution' } };
    checkCodeFormat(doc, 'code', /^[A-Z0-9]+(-[A-Z0-9]+)*$/, 'Code');
    expect(errors.length).toBe(1);
    expect(errors[0].message).toContain('does not match expected format');
  });

  it('skips empty code', () => {
    const doc = { _id: 'doc-5', code: '', constructor: { modelName: 'Institution' } };
    checkCodeFormat(doc, 'code', /^[A-Z0-9]+(-[A-Z0-9]+)*$/, 'Code');
    expect(errors.length).toBe(0);
  });
});

describe('validate addError', () => {
  beforeEach(() => {
    errors.length = 0;
  });

  it('adds error with all fields', () => {
    addError('Institution', 'inst-001', 'code', 'cs-101', 'Invalid format', 'Use uppercase');
    expect(errors.length).toBe(1);
    expect(errors[0]).toMatchObject({
      entityType: 'Institution',
      id: 'inst-001',
      field: 'code',
      value: 'cs-101',
      message: 'Invalid format',
      suggestion: 'Use uppercase',
    });
  });

  it('handles null value', () => {
    addError('College', null, 'institutionId', null, 'Missing reference', 'Set institutionId');
    expect(errors.length).toBe(1);
    expect(errors[0].id).toBeNull();
    expect(errors[0].value).toBeNull();
  });
});

describe('validate error accumulation', () => {
  beforeEach(() => {
    errors.length = 0;
  });

  it('accumulates multiple errors', () => {
    addError('Institution', 'i1', 'code', 'bad', 'Bad code', 'Fix it');
    addError('College', 'c1', 'code', 'bad2', 'Bad code 2', 'Fix it 2');
    expect(errors.length).toBe(2);
  });
});

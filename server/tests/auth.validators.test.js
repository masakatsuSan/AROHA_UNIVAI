import { describe, it, expect } from 'vitest';
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  validate,
} from '../src/modules/auth/validators.js';

describe('auth validators', () => {
  describe('registerSchema', () => {
    it('accepts valid registration without role', () => {
      const data = validate(registerSchema, {
        email: 'student@example.com',
        password: 'SecurePass123',
        role: 'student',
      });
      expect(data.email).toBe('student@example.com');
      expect(data.password).toBe('SecurePass123');
      expect(data.role).toBeUndefined();
    });

    it('strips client-supplied privileged role', () => {
      const data = validate(registerSchema, {
        email: 'ops@example.com',
        password: 'SecurePass123',
        role: 'operator',
      });
      expect(data.role).toBeUndefined();
    });

    it('rejects invalid email', () => {
      expect(() =>
        validate(registerSchema, { email: 'not-an-email', password: 'SecurePass123' })
      ).toThrow();
    });

    it('rejects short password', () => {
      expect(() =>
        validate(registerSchema, { email: 'a@b.com', password: 'short' })
      ).toThrow();
    });

    it('rejects missing password', () => {
      expect(() =>
        validate(registerSchema, { email: 'a@b.com' })
      ).toThrow();
    });
  });

  describe('loginSchema', () => {
    it('accepts valid login', () => {
      const data = validate(loginSchema, {
        email: 'student@example.com',
        password: 'SecurePass123',
      });
      expect(data.email).toBe('student@example.com');
      expect(data.password).toBe('SecurePass123');
    });

    it('rejects invalid email', () => {
      expect(() =>
        validate(loginSchema, { email: 'bad', password: 'SecurePass123' })
      ).toThrow();
    });
  });

  describe('verifyEmailSchema', () => {
    it('accepts valid token', () => {
      const data = validate(verifyEmailSchema, { token: 'abc123' });
      expect(data.token).toBe('abc123');
    });

    it('rejects missing token', () => {
      expect(() => validate(verifyEmailSchema, {})).toThrow();
    });
  });

  describe('resendVerificationSchema', () => {
    it('accepts valid email', () => {
      const data = validate(resendVerificationSchema, { email: 'a@b.com' });
      expect(data.email).toBe('a@b.com');
    });

    it('rejects invalid email', () => {
      expect(() => validate(resendVerificationSchema, { email: 'bad' })).toThrow();
    });
  });

  describe('forgotPasswordSchema', () => {
    it('accepts valid email', () => {
      const data = validate(forgotPasswordSchema, { email: 'a@b.com' });
      expect(data.email).toBe('a@b.com');
    });
  });

  describe('resetPasswordSchema', () => {
    it('accepts valid token and password', () => {
      const data = validate(resetPasswordSchema, {
        token: 'abc123',
        password: 'NewPass123',
      });
      expect(data.token).toBe('abc123');
      expect(data.password).toBe('NewPass123');
    });

    it('rejects short password', () => {
      expect(() =>
        validate(resetPasswordSchema, { token: 'abc123', password: 'short' })
      ).toThrow();
    });
  });

  describe('validate helper', () => {
    it('throws with details on failure', () => {
      try {
        validate(registerSchema, { email: 'bad', password: 'short' });
      } catch (err) {
        expect(err.statusCode).toBe(400);
        expect(Array.isArray(err.details)).toBe(true);
        expect(err.details.length).toBeGreaterThan(0);
      }
    });
  });
});

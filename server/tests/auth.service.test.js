import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const store = new Map();

vi.mock('../src/modules/auth/models.js', () => {
  function mockFindOne(query) {
    const found = Array.from(store.values()).find((d) => {
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) continue; // skip MongoDB operators
        if (d[k] !== v) return false;
      }
      return true;
    }) || null;
    const promise = Promise.resolve(found);
    promise.lean = () => promise;
    return promise;
  }

  function mockFindById(id) {
    const promise = Promise.resolve(store.get(id) || null);
    promise.lean = () => promise;
    return promise;
  }

  function mockSave() {
    if (!this._id) this._id = `user-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    store.set(this._id, this);
    return this;
  }

  function mockFindOneAndUpdate(query, update) {
    const found = Array.from(store.values()).find((d) => {
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) return false;
      }
      return true;
    }) || null;
    if (found) {
      Object.assign(found, update);
    }
    return Promise.resolve(found);
  }

  function mockUpdateMany(query, update) {
    let count = 0;
    for (const [, d] of store) {
      let match = true;
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) { match = false; break; }
      }
      if (match) {
        Object.assign(d, update);
        count++;
      }
    }
    return Promise.resolve({ modifiedCount: count });
  }

  function MockUser(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `user-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.emailVerified = false;
  }
  MockUser.prototype.comparePassword = async function (candidatePassword) {
    return candidatePassword === 'correct-password';
  };
  MockUser.prototype.toSafeObject = function () {
    const obj = { ...this };
    delete obj.passwordHash;
    delete obj.emailVerificationToken;
    delete obj.passwordResetToken;
    return obj;
  };
  MockUser.findOne = mockFindOne;
  MockUser.findById = mockFindById;
  MockUser.prototype.save = mockSave;

  function MockSession(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  MockSession.findOne = mockFindOne;
  MockSession.findOneAndUpdate = mockFindOneAndUpdate;
  MockSession.updateMany = mockUpdateMany;
  MockSession.prototype.save = mockSave;

  function MockAdminAssignment(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `assignment-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  MockAdminAssignment.findOne = mockFindOne;
  MockAdminAssignment.find = function(query) {
    const found = Array.from(store.values()).filter((d) => {
      for (const [k, v] of Object.entries(query)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) return false;
      }
      return true;
    });
    return {
      sort: () => ({
        lean: () => Promise.resolve(found),
      }),
      lean: () => Promise.resolve(found),
    };
  };
  MockAdminAssignment.findOneAndUpdate = mockFindOneAndUpdate;
  MockAdminAssignment.updateMany = mockUpdateMany;
  MockAdminAssignment.prototype.save = mockSave;
  MockAdminAssignment.prototype.toSafeObject = function () {
    return { ...this };
  };

  function MockAuditLog(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `audit-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  MockAuditLog.prototype.save = mockSave;
  MockAuditLog.prototype.toSafeObject = function () {
    return { ...this };
  };

  return { User: MockUser, Session: MockSession, AdminAssignment: MockAdminAssignment, AuditLog: MockAuditLog };
});

vi.mock('bcryptjs', () => ({
  hash: async () => 'hashed-password',
  compare: async () => true,
}));

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: (payload, secret, opts) => `token-${payload.sub}-${opts.expiresIn}`,
    verify: (token, secret) => {
      if (token.startsWith('token-')) {
        const parts = token.split('-');
        return { sub: parts[1], role: 'student', type: 'access' };
      }
      throw new Error('Invalid token');
    },
  },
  sign: (payload, secret, opts) => `token-${payload.sub}-${opts.expiresIn}`,
  verify: (token, secret) => {
    if (token.startsWith('token-')) {
      const parts = token.split('-');
      return { sub: parts[1], role: 'student', type: 'access' };
    }
    throw new Error('Invalid token');
  },
}));

import {
  register,
  login,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getCurrentUser,
  checkScope,
  createAssignment,
  listAssignments,
  revokeAssignment,
  listAssignmentsForSubject,
} from '../src/modules/auth/service.js';

const testEmail = 'student@example.com';
const testPassword = 'correct-password';

beforeEach(() => {
  store.clear();
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('register', () => {
  it('creates a new user', async () => {
    const result = await register({ email: testEmail, password: testPassword, role: 'student' });
    expect(result.user.email).toBe(testEmail);
    expect(result.user.role).toBe('student');
    expect(result.user.status).toBe('pending_verification');
    expect(result.user.emailVerified).toBe(false);
    expect(result.user.passwordHash).toBeUndefined();
    expect(result.verificationToken).toBeDefined();
  });

  it('rejects duplicate email', async () => {
    await register({ email: testEmail, password: testPassword, role: 'student' });
    await expect(
      register({ email: testEmail, password: testPassword, role: 'student' })
    ).rejects.toThrow(/already registered/);
  });
});

describe('login', () => {
  beforeEach(async () => {
    await register({ email: testEmail, password: testPassword, role: 'student' });
  });

  it('logs in with correct password', async () => {
    const result = await login({ email: testEmail, password: 'correct-password' });
    expect(result.user.email).toBe(testEmail);
    expect(result.accessToken).toBeDefined();
    expect(result.refreshToken).toBeDefined();
  });

  it('rejects wrong password', async () => {
    await expect(
      login({ email: testEmail, password: 'wrong-password' })
    ).rejects.toThrow(/invalid email or password/i);
  });

  it('rejects non-existent user', async () => {
    await expect(
      login({ email: 'nonexistent@example.com', password: testPassword })
    ).rejects.toThrow(/invalid email or password/i);
  });
});

describe('verifyEmail', () => {
  it('verifies email with valid token', async () => {
    const reg = await register({ email: testEmail, password: testPassword, role: 'student' });
    const result = await verifyEmail(reg.verificationToken);
    expect(result.user.emailVerified).toBe(true);
    expect(result.user.status).toBe('active');
  });

  it('rejects invalid token', async () => {
    await expect(verifyEmail('invalid-token')).rejects.toThrow(
      'Invalid or expired verification token'
    );
  });
});

describe('resendVerification', () => {
  it('resends verification for unverified user', async () => {
    await register({ email: testEmail, password: testPassword, role: 'student' });
    const result = await resendVerification(testEmail);
    expect(result.message).toContain('Verification email sent');
  });

  it('rejects verified user', async () => {
    const reg = await register({ email: testEmail, password: testPassword, role: 'student' });
    await verifyEmail(reg.verificationToken);
    await expect(resendVerification(testEmail)).rejects.toThrow(/already verified/);
  });

  it('does not reveal non-existent email', async () => {
    const result = await resendVerification('nonexistent@example.com');
    expect(result.message).toContain('If the email exists');
  });
});

describe('forgotPassword', () => {
  it('sends reset for existing user', async () => {
    await register({ email: testEmail, password: testPassword, role: 'student' });
    const result = await forgotPassword(testEmail);
    expect(result.message).toContain('Password reset email sent');
  });

  it('does not reveal non-existent email', async () => {
    const result = await forgotPassword('nonexistent@example.com');
    expect(result.message).toContain('If the email exists');
  });
});

describe('resetPassword', () => {
  it('resets password with valid token', async () => {
    await register({ email: testEmail, password: testPassword, role: 'student' });
    const forgot = await forgotPassword(testEmail);
    const result = await resetPassword(forgot.resetToken, 'NewPass123!');
    expect(result.user.email).toBe(testEmail);
    expect(result.user.passwordHash).toBeUndefined();
  });

  it('rejects invalid token', async () => {
    await expect(
      resetPassword('invalid-token', 'NewPass123!')
    ).rejects.toThrow('Invalid or expired reset token');
  });
});

describe('getCurrentUser', () => {
  it('returns user by id', async () => {
    const reg = await register({ email: testEmail, password: testPassword, role: 'student' });
    const user = await getCurrentUser(reg.user._id);
    expect(user.email).toBe(testEmail);
  });

  it('throws 404 for missing user', async () => {
    await expect(getCurrentUser('nonexistent-id')).rejects.toThrow(/not found/);
  });
});

describe('checkScope', () => {
  const operatorId = 'operator-001';
  const subjectId = 'subject-001';

  it('returns false when no assignment exists', async () => {
    const result = await checkScope(operatorId, subjectId);
    expect(result).toBe(false);
  });

  it('returns true when active assignment exists', async () => {
    await createAssignment(operatorId, subjectId, 'super-admin-001');
    const result = await checkScope(operatorId, subjectId);
    expect(result).toBe(true);
  });

  it('returns false for revoked assignment', async () => {
    await createAssignment(operatorId, subjectId, 'super-admin-001');
    await revokeAssignment(operatorId, subjectId, 'super-admin-001');
    const result = await checkScope(operatorId, subjectId);
    expect(result).toBe(false);
  });
});

describe('createAssignment', () => {
  const operatorId = 'operator-002';
  const subjectId = 'subject-002';

  it('creates a new active assignment', async () => {
    const result = await createAssignment(operatorId, subjectId, 'super-admin-001');
    expect(result.operatorId).toBe(operatorId);
    expect(result.subjectId).toBe(subjectId);
    expect(result.status).toBe('active');
  });

  it('rejects duplicate active assignment', async () => {
    await createAssignment(operatorId, subjectId, 'super-admin-001');
    await expect(
      createAssignment(operatorId, subjectId, 'super-admin-001')
    ).rejects.toThrow(/already active/);
  });

  it('reactivates a revoked assignment', async () => {
    await createAssignment(operatorId, subjectId, 'super-admin-001');
    await revokeAssignment(operatorId, subjectId, 'super-admin-001');
    const result = await createAssignment(operatorId, subjectId, 'super-admin-001');
    expect(result.status).toBe('active');
  });
});

describe('revokeAssignment', () => {
  const operatorId = 'operator-003';
  const subjectId = 'subject-003';

  it('revokes an active assignment', async () => {
    await createAssignment(operatorId, subjectId, 'super-admin-001');
    const result = await revokeAssignment(operatorId, subjectId, 'super-admin-001');
    expect(result.message).toBe('Assignment revoked');
  });

  it('throws 404 for non-existent assignment', async () => {
    await expect(
      revokeAssignment(operatorId, subjectId, 'super-admin-001')
    ).rejects.toThrow(/not found/);
  });
});

describe('listAssignments', () => {
  const operatorId = 'operator-004';

  it('returns empty list for operator with no assignments', async () => {
    const result = await listAssignments(operatorId);
    expect(result).toEqual([]);
  });

  it('returns assigned subjects', async () => {
    await createAssignment(operatorId, 'subject-a', 'super-admin-001');
    await createAssignment(operatorId, 'subject-b', 'super-admin-001');
    const result = await listAssignments(operatorId);
    expect(result.length).toBe(2);
    const subjectIds = result.map((a) => a.subjectId);
    expect(subjectIds).toContain('subject-a');
    expect(subjectIds).toContain('subject-b');
  });
});

describe('listAssignmentsForSubject', () => {
  const subjectId = 'subject-005';

  it('returns empty list when no operators assigned', async () => {
    const result = await listAssignmentsForSubject(subjectId);
    expect(result).toEqual([]);
  });

  it('returns operators assigned to subject', async () => {
    await createAssignment('operator-a', subjectId, 'super-admin-001');
    await createAssignment('operator-b', subjectId, 'super-admin-001');
    const result = await listAssignmentsForSubject(subjectId);
    expect(result.length).toBe(2);
  });
});

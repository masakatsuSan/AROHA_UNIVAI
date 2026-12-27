import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import crypto from 'crypto';

const store = new Map();

vi.mock('../src/modules/auth/models.js', () => {
  function mockSave() {
    if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    store.set(this._id, this);
    return this;
  }

  function mockFindOne(query) {
    const found = Array.from(store.values()).find((d) => {
      if (query._modelType && d._modelType !== query._modelType) return false;
      const q = { ...query };
      delete q._modelType;
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) continue;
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

  function mockFind(query) {
    const found = Array.from(store.values()).filter((d) => {
      if (query._modelType && d._modelType !== query._modelType) return false;
      const q = { ...query };
      delete q._modelType;
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) return false;
      }
      return true;
    });
    return {
      sort: () => ({
        skip: (n) => ({
          limit: (l) => ({
            lean: () => Promise.resolve(found.slice(n * l, (n + 1) * l)),
          }),
        }),
        limit: (l) => ({
          lean: () => Promise.resolve(found.slice(0, l)),
        }),
        lean: () => Promise.resolve(found),
      }),
      lean: () => Promise.resolve(found),
    };
  }

  function MockModel(data, modelName) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `${modelName}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this._modelType = modelName;
  }
  MockModel.prototype.save = mockSave;
  MockModel.prototype.toSafeObject = function () {
    return { ...this };
  };

  function MockUser(data) {
    MockModel.call(this, data, 'user');
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `user-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    if (this.emailVerified === undefined) this.emailVerified = false;
  }
  MockUser.prototype = Object.create(MockModel.prototype);
  MockUser.prototype.constructor = MockUser;
  MockUser.prototype.comparePassword = async function (candidatePassword) {
    return candidatePassword === 'correct-password';
  };
  MockUser.findOne = (query) => mockFindOne({ ...query, _modelType: 'user' });
  MockUser.findById = mockFindById;

  function MockOperatorInvitation(data) {
    MockModel.call(this, data, 'invitation');
  }
  MockOperatorInvitation.prototype = Object.create(MockModel.prototype);
  MockOperatorInvitation.prototype.constructor = MockOperatorInvitation;
  MockOperatorInvitation.findOne = (query) => mockFindOne({ ...query, _modelType: 'invitation' });
  MockOperatorInvitation.findById = mockFindById;
  MockOperatorInvitation.find = mockFind;

  function MockAuditLog(data) {
    MockModel.call(this, data, 'audit');
  }
  MockAuditLog.prototype = Object.create(MockModel.prototype);
  MockAuditLog.prototype.constructor = MockAuditLog;
  MockAuditLog.find = mockFind;
  MockAuditLog.countDocuments = async function(query) {
    let count = 0;
    for (const [, d] of store) {
      if (query._modelType && d._modelType !== query._modelType) continue;
      const q = { ...query };
      delete q._modelType;
      let match = true;
      for (const [k, v] of Object.entries(q)) {
        if (typeof v === 'object' && v !== null) continue;
        if (d[k] !== v) { match = false; break; }
      }
      if (match) count++;
    }
    return count;
  };

  return {
    User: MockUser,
    Session: {
      findOne: (query) => mockFindOne({ ...query, _modelType: 'session' }),
      findById: mockFindById,
      find: mockFind,
      findOneAndUpdate: async () => ({ modifiedCount: 0 }),
      updateMany: async () => ({ modifiedCount: 0 }),
      prototype: { save: mockSave },
    },
    AdminAssignment: {
      findOne: mockFindOne,
      find: mockFind,
      prototype: { save: mockSave },
    },
    OperatorInvitation: MockOperatorInvitation,
    AuditLog: MockAuditLog,
  };
});

vi.mock('bcrypt', () => ({
  hash: async () => 'hashed-password',
  compare: async () => true,
}));

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: (payload, secret, opts) => `token-${payload.sub}-${opts.expiresIn}`,
    verify: (token, secret) => {
      if (token.startsWith('token-')) {
        const parts = token.split('-');
        const role = parts[1] === 'admin' ? 'super_admin' : parts[1] === 'operator' ? 'operator' : 'student';
        return { sub: parts[2] || parts[1], role, type: 'access' };
      }
      throw new Error('Invalid token');
    },
  },
  sign: (payload, secret, opts) => `token-${payload.sub}-${opts.expiresIn}`,
  verify: (token, secret) => {
    if (token.startsWith('token-')) {
      const parts = token.split('-');
      const role = parts[1] === 'admin' ? 'super_admin' : parts[1] === 'operator' ? 'operator' : 'student';
      return { sub: parts[2] || parts[1], role, type: 'access' };
    }
    throw new Error('Invalid token');
  },
}));

import {
  createInvitation,
  listInvitations,
  revokeInvitation,
  acceptInvitation,
  suspendOperator,
  reactivateOperator,
  auditLog,
  listAuditLogs,
} from '../src/modules/auth/service.js';

const adminId = 'admin-001';
const operatorEmail = 'operator@example.com';

function MockUserHelper(data) {
  if (data) Object.assign(this, data);
  if (!this._id) this._id = `user-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  this._modelType = 'user';
  this.emailVerified = false;
  this.save = function () {
    store.set(this._id, this);
    return this;
  };
  this.toSafeObject = function () {
    const obj = { ...this };
    delete obj.passwordHash;
    delete obj.emailVerificationToken;
    delete obj.passwordResetToken;
    return obj;
  };
}

beforeEach(() => {
  store.clear();
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createInvitation', () => {
  it('creates a pending invitation', async () => {
    const result = await createInvitation({
      email: operatorEmail,
      invitedBy: adminId,
      ipAddress: '127.0.0.1',
    });
    expect(result.invitation.email).toBe(operatorEmail);
    expect(result.invitation.status).toBe('pending');
    expect(result.invitation.invitedBy).toBe(adminId);
    expect(result.token).toBeDefined();
  });

  it('rejects duplicate email already registered', async () => {
    const existing = new MockUserHelper({ _id: 'user-1', email: operatorEmail, role: 'student' });
    store.set(existing._id, existing);
    await expect(
      createInvitation({ email: operatorEmail, invitedBy: adminId, ipAddress: '127.0.0.1' })
    ).rejects.toThrow(/already registered/);
  });

  it('rejects existing pending invitation', async () => {
    await createInvitation({ email: operatorEmail, invitedBy: adminId, ipAddress: '127.0.0.1' });
    await expect(
      createInvitation({ email: operatorEmail, invitedBy: adminId, ipAddress: '127.0.0.1' })
    ).rejects.toThrow(/already pending/);
  });
});

describe('listInvitations', () => {
  it('returns empty list when no invitations', async () => {
    const result = await listInvitations(adminId);
    expect(result).toEqual([]);
  });

  it('returns invitations for inviter', async () => {
    await createInvitation({ email: operatorEmail, invitedBy: adminId, ipAddress: '127.0.0.1' });
    await createInvitation({ email: 'op2@example.com', invitedBy: adminId, ipAddress: '127.0.0.1' });
    const result = await listInvitations(adminId);
    expect(result.length).toBe(2);
  });
});

describe('revokeInvitation', () => {
  it('revokes a pending invitation', async () => {
    const result = await createInvitation({ email: operatorEmail, invitedBy: adminId, ipAddress: '127.0.0.1' });
    const invitationId = result.invitation._id;
    const res = await revokeInvitation(invitationId, adminId, '127.0.0.1');
    expect(res.message).toBe('Invitation revoked');
  });

  it('throws 404 for non-existent invitation', async () => {
    await expect(
      revokeInvitation('non-existent-id', adminId, '127.0.0.1')
    ).rejects.toThrow(/not found/);
  });

  it('rejects non-pending invitation', async () => {
    const result = await createInvitation({ email: operatorEmail, invitedBy: adminId, ipAddress: '127.0.0.1' });
    await revokeInvitation(result.invitation._id, adminId, '127.0.0.1');
    await expect(
      revokeInvitation(result.invitation._id, adminId, '127.0.0.1')
    ).rejects.toThrow(/not pending/);
  });
});

describe('acceptInvitation', () => {
  it('accepts a valid invitation', async () => {
    const result = await createInvitation({ email: operatorEmail, invitedBy: adminId, ipAddress: '127.0.0.1' });
    const res = await acceptInvitation(result.token, 'NewPass123!', '127.0.0.1');
    expect(res.user.email).toBe(operatorEmail);
    expect(res.user.role).toBe('operator');
    expect(res.user.status).toBe('active');
    expect(res.user.emailVerified).toBe(true);
  });

  it('rejects invalid token', async () => {
    await expect(
      acceptInvitation('invalid-token', 'NewPass123!', '127.0.0.1')
    ).rejects.toThrow(/Invalid or expired invitation token/);
  });

  it('rejects if email already registered', async () => {
    const existing = new MockUserHelper({ _id: 'user-1', email: operatorEmail, role: 'student' });
    store.set(existing._id, existing);
    // Directly create an invitation in the store (bypassing createInvitation's user check)
    const hashedToken = crypto.createHash('sha256').update('test-token-123').digest('hex');
    const invitation = {
      _id: 'inv-existing',
      _modelType: 'invitation',
      email: operatorEmail,
      invitedBy: adminId,
      token: hashedToken,
      status: 'pending',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      save: function () {
        store.set(this._id, this);
        return this;
      },
      toSafeObject: function () {
        return { ...this };
      },
    };
    await invitation.save();
    await expect(
      acceptInvitation('test-token-123', 'NewPass123!', '127.0.0.1')
    ).rejects.toThrow(/already registered/);
  });
});

describe('suspendOperator', () => {
  const operatorId = 'op-001';

  it('suspends an active operator', async () => {
    const op = new MockUserHelper({ _id: operatorId, email: operatorEmail, role: 'operator', status: 'active' });
    store.set(op._id, op);
    const result = await suspendOperator(operatorId, adminId, '127.0.0.1');
    expect(result.user.status).toBe('suspended');
  });

  it('throws 404 for non-existent operator', async () => {
    await expect(
      suspendOperator('non-existent', adminId, '127.0.0.1')
    ).rejects.toThrow(/not found/);
  });

  it('rejects non-operator user', async () => {
    const student = new MockUserHelper({ _id: 'user-1', email: 'student@example.com', role: 'student', status: 'active' });
    store.set(student._id, student);
    await expect(
      suspendOperator('user-1', adminId, '127.0.0.1')
    ).rejects.toThrow(/not an operator/);
  });

  it('rejects already suspended operator', async () => {
    const op = new MockUserHelper({ _id: operatorId, email: operatorEmail, role: 'operator', status: 'suspended' });
    store.set(op._id, op);
    await expect(
      suspendOperator(operatorId, adminId, '127.0.0.1')
    ).rejects.toThrow(/already suspended/);
  });
});

describe('reactivateOperator', () => {
  const operatorId = 'op-002';

  it('reactivates a suspended operator', async () => {
    const op = new MockUserHelper({ _id: operatorId, email: operatorEmail, role: 'operator', status: 'suspended' });
    store.set(op._id, op);
    const result = await reactivateOperator(operatorId, adminId, '127.0.0.1');
    expect(result.user.status).toBe('active');
  });

  it('throws 404 for non-existent operator', async () => {
    await expect(
      reactivateOperator('non-existent', adminId, '127.0.0.1')
    ).rejects.toThrow(/not found/);
  });

  it('rejects already active operator', async () => {
    const op = new MockUserHelper({ _id: operatorId, email: operatorEmail, role: 'operator', status: 'active' });
    store.set(op._id, op);
    await expect(
      reactivateOperator(operatorId, adminId, '127.0.0.1')
    ).rejects.toThrow(/already active/);
  });
});

describe('auditLog', () => {
  it('creates an audit log entry', async () => {
    const result = await auditLog({
      actorId: adminId,
      action: 'test_action',
      targetType: 'User',
      targetId: 'user-1',
      details: { test: true },
      ipAddress: '127.0.0.1',
    });
    expect(result.action).toBe('test_action');
    expect(result.targetType).toBe('User');
  });
});

describe('listAuditLogs', () => {
  it('returns empty list when no logs', async () => {
    const result = await listAuditLogs({});
    expect(result.logs).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('returns logs with filters', async () => {
    await auditLog({
      actorId: adminId,
      action: 'invite_operator',
      targetType: 'OperatorInvitation',
      targetId: 'inv-1',
      details: { email: operatorEmail },
      ipAddress: '127.0.0.1',
    });
    const result = await listAuditLogs({ actorId: adminId, action: 'invite_operator' });
    expect(result.logs.length).toBe(1);
    expect(result.total).toBe(1);
  });
});

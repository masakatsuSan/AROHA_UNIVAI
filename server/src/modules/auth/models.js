import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { baseSchemaFields, statusField } from '../../shared/modelConventions.js';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['student', 'operator', 'super_admin'],
      required: true,
      default: 'student',
    },
    status: statusField('account'),
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String },
    emailVerificationExpires: { type: Date },
    passwordResetToken: { type: String },
    passwordResetExpires: { type: Date },
    lastLoginAt: { type: Date },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ emailVerificationToken: 1 });
userSchema.index({ passwordResetToken: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
  next();
});

// Ensure methods object exists before adding methods
if (!userSchema.methods) {
  userSchema.methods = {};
}

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.emailVerificationToken;
  delete obj.passwordResetToken;
  return obj;
};

const sessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    revoked: { type: Boolean, default: false },
    revokedAt: { type: Date },
    deviceInfo: { type: String, trim: true },
    ipAddress: { type: String, trim: true },
    lastUsedAt: { type: Date },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

sessionSchema.index({ tokenHash: 1 }, { unique: true });
sessionSchema.index({ userId: 1 });
sessionSchema.index({ expiresAt: 1 });
sessionSchema.index({ userId: 1, revoked: 1 });

if (!sessionSchema.methods) {
  sessionSchema.methods = {};
}

sessionSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.tokenHash;
  return obj;
};

const assignmentSchema = new mongoose.Schema(
  {
    operatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    grantedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'revoked'],
      default: 'active',
    },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

assignmentSchema.index({ operatorId: 1, subjectId: 1 }, { unique: true });
assignmentSchema.index({ subjectId: 1 });
assignmentSchema.index({ operatorId: 1, status: 1 });

if (!assignmentSchema.methods) {
  assignmentSchema.methods = {};
}

assignmentSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  return obj;
};

const invitationSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    token: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'revoked', 'expired'],
      default: 'pending',
    },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

invitationSchema.index({ email: 1 }, { unique: true });
invitationSchema.index({ token: 1 }, { unique: true });
invitationSchema.index({ status: 1 });
invitationSchema.index({ expiresAt: 1 });

if (!invitationSchema.methods) {
  invitationSchema.methods = {};
}

invitationSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.token;
  return obj;
};

const auditLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: { type: String, required: true, trim: true },
    targetType: { type: String, required: true, trim: true },
    targetId: { type: mongoose.Schema.Types.Mixed },
    details: { type: mongoose.Schema.Types.Mixed },
    ipAddress: { type: String, trim: true },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

auditLogSchema.index({ actorId: 1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ targetType: 1, targetId: 1 });
auditLogSchema.index({ createdAt: -1 });

if (!auditLogSchema.methods) {
  auditLogSchema.methods = {};
}

auditLogSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  return obj;
};

const studentProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
    },
    programmeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Programme',
      required: true,
    },
    disciplineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discipline',
      required: true,
    },
    academicBatchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicBatch',
      required: true,
    },
    curriculumVersionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CurriculumVersion',
      required: true,
    },
    semesterNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    status: {
      type: String,
      enum: ['pending', 'completed'],
      required: true,
      default: 'pending',
    },
    completedAt: { type: Date },
    ...baseSchemaFields(),
  },
  { timestamps: false }
);

studentProfileSchema.index({ userId: 1 }, { unique: true });
studentProfileSchema.index({ collegeId: 1, status: 1 });
studentProfileSchema.index({ programmeId: 1, status: 1 });
studentProfileSchema.index({ academicBatchId: 1, status: 1 });

if (!studentProfileSchema.methods) {
  studentProfileSchema.methods = {};
}

studentProfileSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  return obj;
};

export const User = mongoose.model('User', userSchema);
export const Session = mongoose.model('Session', sessionSchema);
export const AdminAssignment = mongoose.model('AdminAssignment', assignmentSchema);
export const OperatorInvitation = mongoose.model(
  'OperatorInvitation',
  invitationSchema
);
export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export const StudentProfile = mongoose.model('StudentProfile', studentProfileSchema);
